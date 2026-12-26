import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  AdminUpdateMemberInput,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '@ethswap/contracts';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/utils/domain.exception';
import { AuditService } from '../audit/audit.service';
import { StorageService } from '../../infrastructure/storage/storage.service';
import { EmailService } from '../../infrastructure/email/email.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly storage: StorageService,
    private readonly email: EmailService,
  ) {}

  async getDashboardMetrics() {
    const [
      activeMembers,
      activeListings,
      pendingReports,
      pendingProposals,
      activeExchanges,
      completedExchanges,
      pendingEmails,
    ] = await Promise.all([
      this.prisma.member.count({ where: { status: 'ACTIVE' } }),
      this.prisma.listing.count({ where: { status: 'ACTIVE' } }),
      this.prisma.report.count({ where: { status: { in: ['OPEN', 'IN_REVIEW', 'ESCALATED'] } } }),
      this.prisma.proposal.count({ where: { status: 'PENDING' } }),
      this.prisma.exchange.count({ where: { status: 'ACTIVE' } }),
      this.prisma.exchange.count({ where: { status: 'COMPLETED' } }),
      this.prisma.emailOutbox.count({ where: { status: { in: ['PENDING', 'FAILED'] } } }),
    ]);

    return {
      metrics: {
        activeMembers,
        activeListings,
        pendingReports,
        pendingProposals,
        activeExchanges,
        completedExchanges,
      },
      health: {
        database: 'ok',
        storageConfigured: this.storage.isConfigured(),
        emailConfigured: this.email.isConfigured(),
        redisConfigured: Boolean(process.env.REDIS_URL),
        pendingEmailOutbox: pendingEmails,
      },
    };
  }

  async searchMembers(query: { q?: string; status?: string; role?: string; page?: number; limit?: number }) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 20));
    const where: Prisma.MemberWhereInput = {};

    if (query.status) where.status = query.status as Prisma.EnumMemberStatusFilter;
    if (query.role) where.role = query.role as Prisma.EnumRoleFilter;
    if (query.q && query.q.trim()) {
      where.OR = [
        { email: { contains: query.q.trim(), mode: 'insensitive' } },
        { displayName: { contains: query.q.trim(), mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.member.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          email: true,
          displayName: true,
          city: true,
          area: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          createdAt: true,
          _count: { select: { listings: true } },
        },
      }),
      this.prisma.member.count({ where }),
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

  async getMemberById(memberId: string) {
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: {
        id: true,
        email: true,
        displayName: true,
        city: true,
        area: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        createdAt: true,
        _count: { select: { listings: true, sentProposals: true, receivedProposals: true } },
      },
    });
    if (!member) {
      throw new DomainException('MEMBER_NOT_FOUND', 'Member not found.', HttpStatus.NOT_FOUND);
    }
    return member;
  }

  async updateMember(
    memberId: string,
    adminId: string,
    input: AdminUpdateMemberInput,
    requestId?: string,
  ) {
    if (memberId === adminId && input.role) {
      throw new DomainException(
        'SELF_ROLE_CHANGE_FORBIDDEN',
        'Administrators cannot change their own role.',
        HttpStatus.FORBIDDEN,
      );
    }

    const existing = await this.prisma.member.findUnique({ where: { id: memberId } });
    if (!existing) {
      throw new DomainException('MEMBER_NOT_FOUND', 'Member not found.', HttpStatus.NOT_FOUND);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.member.update({
        where: { id: memberId },
        data: {
          ...(input.role ? { role: input.role } : {}),
          ...(input.status ? { status: input.status } : {}),
        },
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          status: true,
          updatedAt: true,
        },
      });

      if (input.status === 'SUSPENDED' || input.status === 'DEACTIVATED') {
        await tx.session.updateMany({
          where: { memberId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await this.auditService.record(
        {
          actorId: adminId,
          action: 'ADMIN_MEMBER_UPDATED',
          targetType: 'MEMBER',
          targetId: memberId,
          requestId,
          metadata: {
            previousRole: existing.role,
            newRole: input.role ?? existing.role,
            previousStatus: existing.status,
            newStatus: input.status ?? existing.status,
            reason: input.reason,
          },
        },
        tx,
      );

      return res;
    });

    return updated;
  }

  async listAllCategories() {
    return this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { listings: true } } },
    });
  }

  async createCategory(
    adminId: string,
    input: CreateCategoryInput,
    requestId?: string,
  ) {
    const existing = await this.prisma.category.findUnique({
      where: { slug: input.slug },
    });
    if (existing) {
      throw new DomainException(
        'CATEGORY_SLUG_EXISTS',
        'A category with this slug already exists.',
        HttpStatus.CONFLICT,
      );
    }

    const category = await this.prisma.category.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description ?? null,
        parentId: input.parentId ?? null,
        isActive: input.isActive ?? true,
        isProhibited: input.isProhibited ?? false,
        sortOrder: input.sortOrder ?? 0,
      },
    });

    await this.auditService.record({
      actorId: adminId,
      action: 'CATEGORY_CREATED',
      targetType: 'CATEGORY',
      targetId: category.id,
      requestId,
      metadata: { name: category.name, slug: category.slug },
    });

    return category;
  }

  async updateCategory(
    categoryId: string,
    adminId: string,
    input: UpdateCategoryInput,
    requestId?: string,
  ) {
    const updated = await this.prisma.category.update({
      where: { id: categoryId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.isProhibited !== undefined ? { isProhibited: input.isProhibited } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });

    await this.auditService.record({
      actorId: adminId,
      action: 'CATEGORY_UPDATED',
      targetType: 'CATEGORY',
      targetId: categoryId,
      requestId,
    });

    return updated;
  }

  async listSettings() {
    return this.prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  }

  async upsertSetting(
    adminId: string,
    key: string,
    value: Prisma.InputJsonValue,
    description?: string,
    requestId?: string,
  ) {
    const setting = await this.prisma.systemSetting.upsert({
      where: { key },
      update: { value, ...(description !== undefined ? { description } : {}) },
      create: { key, value, description: description ?? null },
    });

    await this.auditService.record({
      actorId: adminId,
      action: 'SYSTEM_SETTING_UPDATED',
      targetType: 'SYSTEM_SETTING',
      targetId: key,
      requestId,
      metadata: { value },
    });

    return setting;
  }
}
