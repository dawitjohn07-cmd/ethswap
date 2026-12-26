import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ExchangeStatus } from '@ethswap/domain-types';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/utils/domain.exception';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ExchangesPolicy } from './exchanges.policy';
import { toPublicMemberDto } from '../members/mappers/members.mapper';

const EXCHANGE_INCLUDE = {
  participantOne: {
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
  participantTwo: {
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
  confirmations: {
    select: { id: true, memberId: true, confirmedAt: true },
  },
};

@Injectable()
export class ExchangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: ExchangesPolicy,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async listForMember(memberId: string, status?: string) {
    const exchanges = await this.prisma.exchange.findMany({
      where: {
        OR: [{ participantOneId: memberId }, { participantTwoId: memberId }],
        ...(status ? { status: status as Prisma.EnumExchangeStatusFilter } : {}),
      },
      orderBy: { updatedAt: 'desc' },
      include: EXCHANGE_INCLUDE,
    });
    return exchanges.map((e) => this.mapExchange(e));
  }

  async getById(exchangeId: string, actorId: string, actorRole: string) {
    const exchange = await this.prisma.exchange.findUnique({
      where: { id: exchangeId },
      include: EXCHANGE_INCLUDE,
    });

    if (!exchange) {
      throw new DomainException('EXCHANGE_NOT_FOUND', 'Exchange not found.', HttpStatus.NOT_FOUND);
    }

    const isParticipant =
      exchange.participantOneId === actorId ||
      exchange.participantTwoId === actorId;
    const isAdminOrMod = actorRole === 'ADMIN' || actorRole === 'MODERATOR';

    if (!isParticipant && !isAdminOrMod) {
      throw new DomainException('EXCHANGE_NOT_FOUND', 'Exchange not found.', HttpStatus.NOT_FOUND);
    }

    return this.mapExchange(exchange);
  }

  /**
   * Named domain operation (Section 4.5 & 5.4): cancelExchange()
   * Releases reserved listings back to ACTIVE only if they remain eligible (not hidden/removed/expired).
   */
  async cancelExchange(
    exchangeId: string,
    actorId: string,
    reason: string,
    requestId?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const exchange = await tx.exchange.findUnique({
        where: { id: exchangeId },
        include: {
          offeredListing: true,
          requestedListing: true,
        },
      });

      if (!exchange) {
        throw new DomainException('EXCHANGE_NOT_FOUND', 'Exchange not found.', HttpStatus.NOT_FOUND);
      }

      this.policy.assertParticipant(exchange, actorId);
      this.policy.assertCanCancel(exchange.status as ExchangeStatus, reason);

      const lock = await tx.exchange.updateMany({
        where: { id: exchangeId, status: 'ACTIVE' },
        data: {
          status: 'CANCELLED',
          cancellationReason: reason.trim(),
          cancelledById: actorId,
          cancelledAt: new Date(),
        },
      });

      if (lock.count !== 1) {
        throw new DomainException(
          'EXCHANGE_STATE_CONFLICT',
          'This exchange can no longer be cancelled.',
          HttpStatus.CONFLICT,
        );
      }

      const now = new Date();
      for (const listing of [exchange.offeredListing, exchange.requestedListing]) {
        const isNotExpired = !listing.expiresAt || listing.expiresAt > now;
        if (listing.status === 'RESERVED' && isNotExpired) {
          await tx.listing.updateMany({
            where: { id: listing.id, status: 'RESERVED' },
            data: { status: 'ACTIVE' },
          });
        } else if (listing.status === 'RESERVED' && !isNotExpired) {
          await tx.listing.updateMany({
            where: { id: listing.id, status: 'RESERVED' },
            data: { status: 'EXPIRED' },
          });
        }
      }

      const otherPartyId =
        exchange.participantOneId === actorId
          ? exchange.participantTwoId
          : exchange.participantOneId;

      await this.notificationsService.create(
        {
          recipientId: otherPartyId,
          type: 'EXCHANGE_CANCELLED',
          title: 'Exchange cancelled',
          body: `The active exchange was cancelled. Reason: ${reason.trim()}`,
          resourceType: 'EXCHANGE',
          resourceId: exchangeId,
          idempotencyKey: `exchange-cancelled-${exchangeId}-${otherPartyId}`,
        },
        tx,
      );

      await this.auditService.record(
        {
          actorId,
          action: 'EXCHANGE_CANCELLED',
          targetType: 'EXCHANGE',
          targetId: exchangeId,
          requestId,
          metadata: { reason: reason.trim() },
        },
        tx,
      );

      const updated = await tx.exchange.findUniqueOrThrow({
        where: { id: exchangeId },
        include: EXCHANGE_INCLUDE,
      });
      return this.mapExchange(updated);
    });
  }

  /**
   * Named domain operation (Section 4.5 & 5.4): confirmCompletion()
   * Each participant confirms independently; exchange becomes COMPLETED and both listings
   * become EXCHANGED ONLY when both confirmations exist.
   * Admins CANNOT complete an exchange on behalf of a participant.
   */
  async confirmCompletion(
    exchangeId: string,
    actorId: string,
    actorStatus: string,
    requestId?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const exchange = await tx.exchange.findUnique({
        where: { id: exchangeId },
        include: { confirmations: true },
      });

      if (!exchange) {
        throw new DomainException('EXCHANGE_NOT_FOUND', 'Exchange not found.', HttpStatus.NOT_FOUND);
      }

      this.policy.assertParticipant(exchange, actorId);
      this.policy.assertCanConfirmCompletion(
        exchange.status as ExchangeStatus,
        actorStatus,
      );

      const alreadyConfirmed = exchange.confirmations.some(
        (c) => c.memberId === actorId,
      );
      if (!alreadyConfirmed) {
        await tx.exchangeConfirmation.create({
          data: {
            exchangeId,
            memberId: actorId,
          },
        });
      }

      const allConfirmations = await tx.exchangeConfirmation.findMany({
        where: { exchangeId },
      });

      const confirmedMemberIds = new Set(allConfirmations.map((c) => c.memberId));
      const bothConfirmed =
        confirmedMemberIds.has(exchange.participantOneId) &&
        confirmedMemberIds.has(exchange.participantTwoId);

      const otherPartyId =
        exchange.participantOneId === actorId
          ? exchange.participantTwoId
          : exchange.participantOneId;

      if (bothConfirmed) {
        const completedAt = new Date();
        await tx.exchange.update({
          where: { id: exchangeId },
          data: { status: 'COMPLETED', completedAt },
        });

        await tx.listing.updateMany({
          where: {
            id: { in: [exchange.offeredListingId, exchange.requestedListingId] },
          },
          data: { status: 'EXCHANGED' },
        });

        for (const pid of [exchange.participantOneId, exchange.participantTwoId]) {
          await this.notificationsService.create(
            {
              recipientId: pid,
              type: 'EXCHANGE_COMPLETED',
              title: 'Exchange completed!',
              body: 'Both participants confirmed completion. Both listings are now marked Exchanged.',
              resourceType: 'EXCHANGE',
              resourceId: exchangeId,
              idempotencyKey: `exchange-completed-${exchangeId}-${pid}`,
            },
            tx,
          );
        }

        await this.auditService.record(
          {
            actorId,
            action: 'EXCHANGE_COMPLETED',
            targetType: 'EXCHANGE',
            targetId: exchangeId,
            requestId,
          },
          tx,
        );
      } else {
        await this.notificationsService.create(
          {
            recipientId: otherPartyId,
            type: 'EXCHANGE_COMPLETION_CONFIRMED',
            title: 'Participant confirmed completion',
            body: 'The other participant confirmed exchange completion. Confirm when handover is complete.',
            resourceType: 'EXCHANGE',
            resourceId: exchangeId,
            idempotencyKey: `exchange-confirm-${exchangeId}-${actorId}`,
          },
          tx,
        );

        await this.auditService.record(
          {
            actorId,
            action: 'EXCHANGE_COMPLETION_CONFIRMED',
            targetType: 'EXCHANGE',
            targetId: exchangeId,
            requestId,
          },
          tx,
        );
      }

      const updated = await tx.exchange.findUniqueOrThrow({
        where: { id: exchangeId },
        include: EXCHANGE_INCLUDE,
      });
      return this.mapExchange(updated);
    });
  }

  private mapExchange(
    e: Prisma.ExchangeGetPayload<{ include: typeof EXCHANGE_INCLUDE }>,
  ) {
    return {
      id: e.id,
      acceptedProposalId: e.acceptedProposalId,
      participantOneId: e.participantOneId,
      participantTwoId: e.participantTwoId,
      offeredListingId: e.offeredListingId,
      requestedListingId: e.requestedListingId,
      termsSnapshot: e.termsSnapshot,
      status: e.status,
      cancellationReason: e.cancellationReason,
      cancelledById: e.cancelledById,
      completedAt: e.completedAt,
      cancelledAt: e.cancelledAt,
      createdAt: e.createdAt,
      updatedAt: e.updatedAt,
      participantOne: toPublicMemberDto(e.participantOne),
      participantTwo: toPublicMemberDto(e.participantTwo),
      confirmations: e.confirmations,
    };
  }
}
