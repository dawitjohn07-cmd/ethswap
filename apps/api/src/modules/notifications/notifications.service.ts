import { HttpStatus, Injectable } from '@nestjs/common';
import { NotificationType, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/utils/domain.exception';

export interface CreateNotificationParams {
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  resourceType?: string;
  resourceId?: string;
  idempotencyKey?: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    params: CreateNotificationParams,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx ?? this.prisma;
    if (params.idempotencyKey) {
      const existing = await client.notification.findUnique({
        where: { idempotencyKey: params.idempotencyKey },
        select: { id: true },
      });
      if (existing) return;
    }
    await client.notification.create({
      data: {
        recipientId: params.recipientId,
        type: params.type,
        title: params.title,
        body: params.body,
        resourceType: params.resourceType ?? null,
        resourceId: params.resourceId ?? null,
        idempotencyKey: params.idempotencyKey ?? null,
      },
    });
  }

  async enqueueEmail(
    params: {
      eventType: string;
      recipient: string;
      payload: Prisma.InputJsonValue;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx ?? this.prisma;
    await client.emailOutbox.create({
      data: {
        eventType: params.eventType,
        recipient: params.recipient,
        payload: params.payload,
      },
    });
  }

  async listForMember(
    memberId: string,
    query: { unreadOnly?: boolean; page?: number; limit?: number },
  ) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 20));
    const where: Prisma.NotificationWhereInput = {
      recipientId: memberId,
      ...(query.unreadOnly ? { readAt: null } : {}),
    };

    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({
        where: { recipientId: memberId, readAt: null },
      }),
    ]);

    return {
      items: { notifications: items, unreadCount },
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
      },
    };
  }

  async markRead(memberId: string, notificationId: string) {
    const existing = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!existing || existing.recipientId !== memberId) {
      throw new DomainException(
        'NOTIFICATION_NOT_FOUND',
        'Notification not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: existing.readAt ?? new Date() },
    });
  }

  async markAllRead(memberId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { recipientId: memberId, readAt: null },
      data: { readAt: new Date() },
    });
    return { markedCount: result.count };
  }
}
