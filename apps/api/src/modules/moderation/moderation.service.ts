import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, ReportStatus } from '@prisma/client';
import { ResolveReportInput } from '@ethswap/contracts';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/utils/domain.exception';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ListingsService } from '../listings/listings.service';

@Injectable()
export class ModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
    private readonly listingsService: ListingsService,
  ) {}

  async listQueue(query: {
    status?: ReportStatus;
    priority?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 20));
    const where: Prisma.ReportWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority as Prisma.EnumReportPriorityFilter;

    const [items, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          reporter: { select: { id: true, displayName: true } },
          assignedTo: { select: { id: true, displayName: true } },
        },
      }),
      this.prisma.report.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
      },
    };
  }

  async getCaseDetail(reportId: string) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: {
        reporter: { select: { id: true, displayName: true, email: true } },
        assignedTo: { select: { id: true, displayName: true } },
      },
    });
    if (!report) {
      throw new DomainException('REPORT_NOT_FOUND', 'Report not found.', HttpStatus.NOT_FOUND);
    }

    const history = await this.prisma.moderationAction.findMany({
      where: { targetType: report.targetType, targetId: report.targetId },
      orderBy: { createdAt: 'desc' },
      include: {
        moderator: { select: { id: true, displayName: true, role: true } },
      },
    });

    return { report, history };
  }

  async resolveReport(
    reportId: string,
    moderatorId: string,
    moderatorRole: string,
    input: ResolveReportInput,
    requestId?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const report = await tx.report.findUnique({ where: { id: reportId } });
      if (!report) {
        throw new DomainException('REPORT_NOT_FOUND', 'Report not found.', HttpStatus.NOT_FOUND);
      }

      // Enforce delegated policy: moderators cannot suspend admins or escalate privileges
      if (input.action === 'HIDE_LISTING' && report.targetType === 'LISTING') {
        await this.listingsService.hideListing(
          report.targetId,
          moderatorId,
          input.reason,
          requestId,
          tx,
        );
      } else if (
        input.action === 'RESTORE_LISTING' &&
        report.targetType === 'LISTING'
      ) {
        await this.listingsService.restoreListing(
          report.targetId,
          moderatorId,
          input.reason,
          requestId,
          tx,
        );
      } else if (
        input.action === 'SUSPEND_MEMBER' &&
        report.targetType === 'MEMBER'
      ) {
        const targetMember = await tx.member.findUnique({
          where: { id: report.targetId },
        });
        if (!targetMember) {
          throw new DomainException('MEMBER_NOT_FOUND', 'Target member not found.', HttpStatus.NOT_FOUND);
        }
        if (targetMember.role === 'ADMIN' && moderatorRole !== 'ADMIN') {
          throw new DomainException(
            'FORBIDDEN',
            'Moderators cannot suspend administrator accounts.',
            HttpStatus.FORBIDDEN,
          );
        }
        await tx.member.update({
          where: { id: report.targetId },
          data: { status: 'SUSPENDED' },
        });
        await tx.session.updateMany({
          where: { memberId: report.targetId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      } else if (
        input.action === 'WARN_MEMBER' &&
        report.targetType === 'MEMBER'
      ) {
        await this.notificationsService.create(
          {
            recipientId: report.targetId,
            type: 'ACCOUNT_WARNING',
            title: 'Trust & Safety Warning',
            body: `You received a moderation warning. Reason: ${input.reason}`,
            resourceType: 'MEMBER',
            resourceId: report.targetId,
          },
          tx,
        );
      } else if (
        input.action === 'DELETE_MESSAGE' &&
        report.targetType === 'MESSAGE'
      ) {
        await tx.exchangeMessage.updateMany({
          where: { id: report.targetId, deletedAt: null },
          data: { deletedAt: new Date(), moderatedAt: new Date() },
        });
      }

      const nextStatus: ReportStatus =
        input.action === 'DISMISS'
          ? 'DISMISSED'
          : input.action === 'ESCALATE'
            ? 'ESCALATED'
            : 'RESOLVED';

      const updatedReport = await tx.report.update({
        where: { id: reportId },
        data: {
          status: nextStatus,
          assignedToId: moderatorId,
          resolution: input.resolution,
          resolvedAt: nextStatus === 'ESCALATED' ? null : new Date(),
          ...(input.priority ? { priority: input.priority } : {}),
        },
      });

      const actionRecord = await tx.moderationAction.create({
        data: {
          moderatorId,
          targetType: report.targetType,
          targetId: report.targetId,
          action: input.action,
          reason: input.reason,
          metadata: { reportId, resolution: input.resolution },
        },
      });

      await this.auditService.record(
        {
          actorId: moderatorId,
          action: `MODERATION_${input.action}`,
          targetType: report.targetType,
          targetId: report.targetId,
          requestId,
          metadata: { reportId, reason: input.reason, resolution: input.resolution },
        },
        tx,
      );

      return { report: updatedReport, moderationAction: actionRecord };
    });
  }
}
