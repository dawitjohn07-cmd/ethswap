import { Injectable } from '@nestjs/common';
import { CreateReportInput } from '@ethswap/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async submitReport(
    reporterId: string,
    input: CreateReportInput,
    requestId?: string,
  ) {
    const priority =
      input.reason === 'SUSPECTED_SCAM' ||
      input.reason === 'UNSAFE_CONDUCT' ||
      input.reason === 'PROHIBITED_ITEM'
        ? 'HIGH'
        : 'MEDIUM';

    const report = await this.prisma.report.create({
      data: {
        reporterId,
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
        details: input.details,
        priority,
        status: 'OPEN',
      },
    });

    await this.auditService.record({
      actorId: reporterId,
      action: 'REPORT_SUBMITTED',
      targetType: input.targetType,
      targetId: input.targetId,
      requestId,
      metadata: { reportId: report.id, reason: input.reason, priority },
    });

    return {
      id: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt,
    };
  }
}
