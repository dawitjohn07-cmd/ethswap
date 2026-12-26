import { HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/utils/domain.exception';
import { NotificationsService } from '../notifications/notifications.service';
import { toPublicMemberDto } from '../members/mappers/members.mapper';

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async listMessages(exchangeId: string, actorId: string, actorRole: string) {
    const exchange = await this.prisma.exchange.findUnique({
      where: { id: exchangeId },
      select: { id: true, participantOneId: true, participantTwoId: true },
    });

    if (!exchange) {
      throw new DomainException('EXCHANGE_NOT_FOUND', 'Exchange not found.', HttpStatus.NOT_FOUND);
    }

    const isParticipant =
      exchange.participantOneId === actorId ||
      exchange.participantTwoId === actorId;
    const isStaff = actorRole === 'MODERATOR' || actorRole === 'ADMIN';

    if (!isParticipant && !isStaff) {
      throw new DomainException(
        'EXCHANGE_ACCESS_DENIED',
        'Only exchange participants can view messages.',
        HttpStatus.FORBIDDEN,
      );
    }

    const messages = await this.prisma.exchangeMessage.findMany({
      where: { exchangeId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
            avatarKey: true,
            city: true,
            area: true,
            bio: true,
            createdAt: true,
          },
        },
      },
    });

    return messages.map((m) => ({
      id: m.id,
      exchangeId: m.exchangeId,
      senderId: m.senderId,
      body: m.deletedAt ? '[Message removed by moderation]' : m.body,
      createdAt: m.createdAt,
      isDeleted: Boolean(m.deletedAt),
      sender: toPublicMemberDto(m.sender),
    }));
  }

  async sendMessage(
    exchangeId: string,
    actorId: string,
    actorStatus: string,
    body: string,
  ) {
    if (actorStatus !== 'ACTIVE') {
      throw new DomainException(
        'MEMBER_NOT_ELIGIBLE',
        'Suspended or inactive members cannot send messages.',
        HttpStatus.FORBIDDEN,
      );
    }

    const exchange = await this.prisma.exchange.findUnique({
      where: { id: exchangeId },
      select: {
        id: true,
        status: true,
        participantOneId: true,
        participantTwoId: true,
      },
    });

    if (!exchange) {
      throw new DomainException('EXCHANGE_NOT_FOUND', 'Exchange not found.', HttpStatus.NOT_FOUND);
    }

    if (
      exchange.participantOneId !== actorId &&
      exchange.participantTwoId !== actorId
    ) {
      throw new DomainException(
        'EXCHANGE_ACCESS_DENIED',
        'Only exchange participants can send messages.',
        HttpStatus.FORBIDDEN,
      );
    }

    const sanitizedText = body.trim();
    const message = await this.prisma.exchangeMessage.create({
      data: {
        exchangeId,
        senderId: actorId,
        body: sanitizedText,
      },
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
            avatarKey: true,
            city: true,
            area: true,
            bio: true,
            createdAt: true,
          },
        },
      },
    });

    const recipientId =
      exchange.participantOneId === actorId
        ? exchange.participantTwoId
        : exchange.participantOneId;

    await this.notificationsService.create({
      recipientId,
      type: 'EXCHANGE_MESSAGE_RECEIVED',
      title: 'New exchange message',
      body: `${message.sender.displayName}: ${sanitizedText.slice(0, 120)}`,
      resourceType: 'EXCHANGE',
      resourceId: exchangeId,
      idempotencyKey: `exchange-msg-${message.id}`,
    });

    return {
      id: message.id,
      exchangeId: message.exchangeId,
      senderId: message.senderId,
      body: message.body,
      createdAt: message.createdAt,
      isDeleted: false,
      sender: toPublicMemberDto(message.sender),
    };
  }
}
