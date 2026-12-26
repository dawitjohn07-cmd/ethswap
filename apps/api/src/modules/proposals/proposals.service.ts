import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  CounterProposalInput,
  CreateProposalInput,
  ExchangeTermsSnapshot,
} from '@ethswap/contracts';
import { CashPayer, ProposalStatus } from '@ethswap/domain-types';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/utils/domain.exception';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ProposalsPolicy } from './proposals.policy';
import { toPublicMemberDto } from '../members/mappers/members.mapper';

const PROPOSAL_INCLUDE = {
  proposer: {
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
  recipient: {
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
  offeredListing: {
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { position: 'asc' as const }, take: 1 },
    },
  },
  requestedListing: {
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { position: 'asc' as const }, take: 1 },
    },
  },
  exchange: { select: { id: true, status: true } },
};

@Injectable()
export class ProposalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: ProposalsPolicy,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createProposal(
    proposerId: string,
    proposerStatus: string,
    input: CreateProposalInput,
    requestId?: string,
  ) {
    const [offered, requested] = await Promise.all([
      this.prisma.listing.findUnique({ where: { id: input.offeredListingId } }),
      this.prisma.listing.findUnique({
        where: { id: input.requestedListingId },
        include: { owner: { select: { id: true, status: true, email: true } } },
      }),
    ]);

    if (!offered || !requested) {
      throw new DomainException(
        'LISTING_NOT_FOUND',
        'One or both listings could not be found.',
        HttpStatus.NOT_FOUND,
      );
    }

    this.policy.assertCanCreate({
      proposerId,
      proposerStatus,
      offeredListing: offered,
      requestedListing: {
        id: requested.id,
        ownerId: requested.ownerId,
        status: requested.status,
        ownerStatus: requested.owner.status,
      },
      cashAmountMinor: input.cashAmountMinor,
      cashPayer: input.cashPayer as CashPayer,
    });

    const duplicate = await this.prisma.proposal.findFirst({
      where: {
        offeredListingId: offered.id,
        requestedListingId: requested.id,
        status: 'PENDING',
      },
    });
    if (duplicate) {
      throw new DomainException(
        'DUPLICATE_PENDING_PROPOSAL',
        'A pending proposal already exists for this listing pair.',
        HttpStatus.CONFLICT,
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const proposal = await tx.proposal.create({
        data: {
          proposerId,
          recipientId: requested.ownerId,
          offeredListingId: offered.id,
          requestedListingId: requested.id,
          cashAmountMinor: input.cashAmountMinor,
          cashPayer: input.cashPayer,
          currency: 'ETB',
          message: input.message ?? null,
          status: 'PENDING',
        },
        include: PROPOSAL_INCLUDE,
      });

      await this.notificationsService.create(
        {
          recipientId: requested.ownerId,
          type: 'PROPOSAL_RECEIVED',
          title: 'New exchange proposal',
          body: `You received a proposal offering "${offered.title}" for "${requested.title}".`,
          resourceType: 'PROPOSAL',
          resourceId: proposal.id,
          idempotencyKey: `proposal-created-${proposal.id}`,
        },
        tx,
      );

      await this.notificationsService.enqueueEmail(
        {
          eventType: 'PROPOSAL_RECEIVED',
          recipient: requested.owner.email,
          payload: {
            proposalId: proposal.id,
            offeredTitle: offered.title,
            requestedTitle: requested.title,
          },
        },
        tx,
      );

      await this.auditService.record(
        {
          actorId: proposerId,
          action: 'PROPOSAL_CREATED',
          targetType: 'PROPOSAL',
          targetId: proposal.id,
          requestId,
        },
        tx,
      );

      return proposal;
    });

    return this.mapProposal(created);
  }

  async listIncoming(memberId: string, status?: string) {
    const proposals = await this.prisma.proposal.findMany({
      where: {
        recipientId: memberId,
        ...(status ? { status: status as Prisma.EnumProposalStatusFilter } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: PROPOSAL_INCLUDE,
    });
    return proposals.map((p) => this.mapProposal(p));
  }

  async listOutgoing(memberId: string, status?: string) {
    const proposals = await this.prisma.proposal.findMany({
      where: {
        proposerId: memberId,
        ...(status ? { status: status as Prisma.EnumProposalStatusFilter } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: PROPOSAL_INCLUDE,
    });
    return proposals.map((p) => this.mapProposal(p));
  }

  async getDetail(proposalId: string, actorId: string, actorRole: string) {
    const proposal = await this.prisma.proposal.findUnique({
      where: { id: proposalId },
      include: PROPOSAL_INCLUDE,
    });

    if (!proposal) {
      throw new DomainException('PROPOSAL_NOT_FOUND', 'Proposal not found.', HttpStatus.NOT_FOUND);
    }

    const isParticipant =
      proposal.proposerId === actorId || proposal.recipientId === actorId;
    const isStaff = actorRole === 'MODERATOR' || actorRole === 'ADMIN';
    if (!isParticipant && !isStaff) {
      throw new DomainException('PROPOSAL_NOT_FOUND', 'Proposal not found.', HttpStatus.NOT_FOUND);
    }

    // Build immutable negotiation timeline
    const timeline: Array<{
      id: string;
      status: string;
      cashAmountMinor: number;
      cashPayer: string;
      message: string | null;
      proposerId: string;
      createdAt: Date;
      respondedAt: Date | null;
    }> = [];
    let cursorId: string | null = proposal.parentProposalId;
    const visited = new Set<string>([proposal.id]);
    while (cursorId && !visited.has(cursorId)) {
      visited.add(cursorId);
      const prev = await this.prisma.proposal.findUnique({
        where: { id: cursorId },
        select: {
          id: true,
          status: true,
          cashAmountMinor: true,
          cashPayer: true,
          message: true,
          proposerId: true,
          parentProposalId: true,
          createdAt: true,
          respondedAt: true,
        },
      });
      if (!prev) break;
      timeline.unshift({
        id: prev.id,
        status: prev.status,
        cashAmountMinor: prev.cashAmountMinor,
        cashPayer: prev.cashPayer,
        message: prev.message,
        proposerId: prev.proposerId,
        createdAt: prev.createdAt,
        respondedAt: prev.respondedAt,
      });
      cursorId = prev.parentProposalId;
    }
    timeline.push({
      id: proposal.id,
      status: proposal.status,
      cashAmountMinor: proposal.cashAmountMinor,
      cashPayer: proposal.cashPayer,
      message: proposal.message,
      proposerId: proposal.proposerId,
      createdAt: proposal.createdAt,
      respondedAt: proposal.respondedAt,
    });

    return {
      ...this.mapProposal(proposal),
      timeline,
    };
  }

  /**
   * Named domain operation (Section 4.4 & 5.4): acceptProposal()
   * Atomically reserves both listings using conditional updates inside a PostgreSQL transaction
   * so two concurrent accepts can NEVER reserve the same listing twice.
   */
  async acceptProposal(
    proposalId: string,
    actorId: string,
    actorStatus: string,
    requestId?: string,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const proposal = await tx.proposal.findUnique({
        where: { id: proposalId },
        include: {
          proposer: true,
          recipient: true,
          offeredListing: {
            include: {
              category: true,
              images: { orderBy: { position: 'asc' }, take: 1 },
            },
          },
          requestedListing: {
            include: {
              category: true,
              images: { orderBy: { position: 'asc' }, take: 1 },
            },
          },
        },
      });

      if (!proposal) {
        throw new DomainException('PROPOSAL_NOT_FOUND', 'Proposal not found.', HttpStatus.NOT_FOUND);
      }

      this.policy.assertRecipientAction({
        actorId,
        actorStatus,
        recipientId: proposal.recipientId,
        currentStatus: proposal.status as ProposalStatus,
        targetStatus: 'ACCEPTED',
      });

      if (proposal.proposer.status !== 'ACTIVE' || proposal.recipient.status !== 'ACTIVE') {
        throw new DomainException(
          'PARTICIPANT_NOT_ACTIVE',
          'Both participants must be active to complete acceptance.',
          HttpStatus.CONFLICT,
        );
      }

      // Conditional atomic transition of proposal: PENDING -> ACCEPTED
      const proposalLock = await tx.proposal.updateMany({
        where: { id: proposal.id, status: 'PENDING' },
        data: { status: 'ACCEPTED', respondedAt: new Date() },
      });
      if (proposalLock.count !== 1) {
        throw new DomainException(
          'PROPOSAL_STATE_CONFLICT',
          'This proposal is no longer pending.',
          HttpStatus.CONFLICT,
        );
      }

      // Conditional atomic reservation of BOTH listings (sorted ID order to prevent deadlocks)
      const [firstId, secondId] =
        proposal.offeredListingId < proposal.requestedListingId
          ? [proposal.offeredListingId, proposal.requestedListingId]
          : [proposal.requestedListingId, proposal.offeredListingId];

      const lockFirst = await tx.listing.updateMany({
        where: {
          id: firstId,
          status: 'ACTIVE',
          ownerId:
            firstId === proposal.offeredListingId
              ? proposal.proposerId
              : proposal.recipientId,
        },
        data: { status: 'RESERVED' },
      });

      const lockSecond = await tx.listing.updateMany({
        where: {
          id: secondId,
          status: 'ACTIVE',
          ownerId:
            secondId === proposal.offeredListingId
              ? proposal.proposerId
              : proposal.recipientId,
        },
        data: { status: 'RESERVED' },
      });

      if (lockFirst.count !== 1 || lockSecond.count !== 1) {
        throw new DomainException(
          'LISTING_NOT_AVAILABLE',
          'One or both listings are no longer available for reservation.',
          HttpStatus.CONFLICT,
        );
      }

      const acceptedAt = new Date();
      const termsSnapshot: ExchangeTermsSnapshot = {
        proposalId: proposal.id,
        acceptedAt: acceptedAt.toISOString(),
        currency: 'ETB',
        cashAmountMinor: proposal.cashAmountMinor,
        cashPayer: proposal.cashPayer as CashPayer,
        proposer: {
          id: proposal.proposer.id,
          displayName: proposal.proposer.displayName,
        },
        recipient: {
          id: proposal.recipient.id,
          displayName: proposal.recipient.displayName,
        },
        offeredListing: {
          id: proposal.offeredListing.id,
          title: proposal.offeredListing.title,
          condition: proposal.offeredListing.condition,
          categoryName: proposal.offeredListing.category.name,
          city: proposal.offeredListing.city,
          area: proposal.offeredListing.area,
          coverImageKey: proposal.offeredListing.images[0]?.objectKey ?? null,
        },
        requestedListing: {
          id: proposal.requestedListing.id,
          title: proposal.requestedListing.title,
          condition: proposal.requestedListing.condition,
          categoryName: proposal.requestedListing.category.name,
          city: proposal.requestedListing.city,
          area: proposal.requestedListing.area,
          coverImageKey: proposal.requestedListing.images[0]?.objectKey ?? null,
        },
        message: proposal.message,
      };

      const exchange = await tx.exchange.create({
        data: {
          acceptedProposalId: proposal.id,
          participantOneId: proposal.proposerId,
          participantTwoId: proposal.recipientId,
          offeredListingId: proposal.offeredListingId,
          requestedListingId: proposal.requestedListingId,
          termsSnapshot: termsSnapshot as unknown as Prisma.InputJsonValue,
          status: 'ACTIVE',
        },
      });

      // Cancel other pending proposals referencing either reserved listing
      await tx.proposal.updateMany({
        where: {
          id: { not: proposal.id },
          status: 'PENDING',
          OR: [
            { offeredListingId: { in: [proposal.offeredListingId, proposal.requestedListingId] } },
            { requestedListingId: { in: [proposal.offeredListingId, proposal.requestedListingId] } },
          ],
        },
        data: { status: 'CANCELLED', respondedAt: acceptedAt },
      });

      await this.notificationsService.create(
        {
          recipientId: proposal.proposerId,
          type: 'PROPOSAL_ACCEPTED',
          title: 'Proposal accepted!',
          body: `Your proposal for "${proposal.requestedListing.title}" was accepted. Both listings are now reserved.`,
          resourceType: 'EXCHANGE',
          resourceId: exchange.id,
          idempotencyKey: `exchange-created-proposer-${exchange.id}`,
        },
        tx,
      );

      await this.notificationsService.create(
        {
          recipientId: proposal.recipientId,
          type: 'PROPOSAL_ACCEPTED',
          title: 'Exchange agreement created',
          body: `You accepted the proposal for "${proposal.requestedListing.title}". Coordinate handover in the exchange workspace.`,
          resourceType: 'EXCHANGE',
          resourceId: exchange.id,
          idempotencyKey: `exchange-created-recipient-${exchange.id}`,
        },
        tx,
      );

      await this.notificationsService.enqueueEmail(
        {
          eventType: 'PROPOSAL_ACCEPTED',
          recipient: proposal.proposer.email,
          payload: { exchangeId: exchange.id, listingTitle: proposal.requestedListing.title },
        },
        tx,
      );

      await this.auditService.record(
        {
          actorId,
          action: 'PROPOSAL_ACCEPTED',
          targetType: 'EXCHANGE',
          targetId: exchange.id,
          requestId,
          metadata: {
            proposalId: proposal.id,
            offeredListingId: proposal.offeredListingId,
            requestedListingId: proposal.requestedListingId,
          },
        },
        tx,
      );

      return exchange;
    });

    return result;
  }

  async declineProposal(
    proposalId: string,
    actorId: string,
    actorStatus: string,
    requestId?: string,
  ) {
    const proposal = await this.prisma.proposal.findUnique({ where: { id: proposalId } });
    if (!proposal) {
      throw new DomainException('PROPOSAL_NOT_FOUND', 'Proposal not found.', HttpStatus.NOT_FOUND);
    }

    this.policy.assertRecipientAction({
      actorId,
      actorStatus,
      recipientId: proposal.recipientId,
      currentStatus: proposal.status as ProposalStatus,
      targetStatus: 'DECLINED',
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.proposal.update({
        where: { id: proposalId },
        data: { status: 'DECLINED', respondedAt: new Date() },
        include: PROPOSAL_INCLUDE,
      });

      await this.notificationsService.create(
        {
          recipientId: proposal.proposerId,
          type: 'PROPOSAL_DECLINED',
          title: 'Proposal declined',
          body: 'Your exchange proposal was declined by the recipient.',
          resourceType: 'PROPOSAL',
          resourceId: proposal.id,
          idempotencyKey: `proposal-declined-${proposal.id}`,
        },
        tx,
      );

      await this.auditService.record(
        {
          actorId,
          action: 'PROPOSAL_DECLINED',
          targetType: 'PROPOSAL',
          targetId: proposal.id,
          requestId,
        },
        tx,
      );

      return res;
    });

    return this.mapProposal(updated);
  }

  async withdrawProposal(
    proposalId: string,
    actorId: string,
    requestId?: string,
  ) {
    const proposal = await this.prisma.proposal.findUnique({ where: { id: proposalId } });
    if (!proposal) {
      throw new DomainException('PROPOSAL_NOT_FOUND', 'Proposal not found.', HttpStatus.NOT_FOUND);
    }

    this.policy.assertProposerWithdraw({
      actorId,
      proposerId: proposal.proposerId,
      currentStatus: proposal.status as ProposalStatus,
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.proposal.update({
        where: { id: proposalId },
        data: { status: 'WITHDRAWN', respondedAt: new Date() },
        include: PROPOSAL_INCLUDE,
      });

      await this.notificationsService.create(
        {
          recipientId: proposal.recipientId,
          type: 'PROPOSAL_WITHDRAWN',
          title: 'Proposal withdrawn',
          body: 'The proposer withdrew their exchange proposal.',
          resourceType: 'PROPOSAL',
          resourceId: proposal.id,
          idempotencyKey: `proposal-withdrawn-${proposal.id}`,
        },
        tx,
      );

      await this.auditService.record(
        {
          actorId,
          action: 'PROPOSAL_WITHDRAWN',
          targetType: 'PROPOSAL',
          targetId: proposal.id,
          requestId,
        },
        tx,
      );

      return res;
    });

    return this.mapProposal(updated);
  }

  async counterProposal(
    proposalId: string,
    actorId: string,
    actorStatus: string,
    input: CounterProposalInput,
    requestId?: string,
  ) {
    const previous = await this.prisma.proposal.findUnique({
      where: { id: proposalId },
      include: {
        proposer: { select: { id: true, status: true, email: true } },
      },
    });
    if (!previous) {
      throw new DomainException('PROPOSAL_NOT_FOUND', 'Proposal not found.', HttpStatus.NOT_FOUND);
    }

    this.policy.assertRecipientAction({
      actorId,
      actorStatus,
      recipientId: previous.recipientId,
      currentStatus: previous.status as ProposalStatus,
      targetStatus: 'SUPERSEDED',
    });

    // Recipient becomes proposer of the new counter-proposal, swapping offered/requested
    const newOfferedId = input.offeredListingId ?? previous.requestedListingId;
    const newRequestedId = input.requestedListingId ?? previous.offeredListingId;

    const [offered, requested] = await Promise.all([
      this.prisma.listing.findUnique({ where: { id: newOfferedId } }),
      this.prisma.listing.findUnique({
        where: { id: newRequestedId },
        include: { owner: { select: { id: true, status: true, email: true } } },
      }),
    ]);

    if (!offered || !requested) {
      throw new DomainException(
        'LISTING_NOT_FOUND',
        'One or both listings could not be found.',
        HttpStatus.NOT_FOUND,
      );
    }

    this.policy.assertCanCreate({
      proposerId: actorId,
      proposerStatus: actorStatus,
      offeredListing: offered,
      requestedListing: {
        id: requested.id,
        ownerId: requested.ownerId,
        status: requested.status,
        ownerStatus: requested.owner.status,
      },
      cashAmountMinor: input.cashAmountMinor,
      cashPayer: input.cashPayer as CashPayer,
    });

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.proposal.update({
        where: { id: previous.id },
        data: { status: 'SUPERSEDED', respondedAt: new Date() },
      });

      const counter = await tx.proposal.create({
        data: {
          proposerId: actorId,
          recipientId: requested.ownerId,
          offeredListingId: offered.id,
          requestedListingId: requested.id,
          cashAmountMinor: input.cashAmountMinor,
          cashPayer: input.cashPayer,
          currency: 'ETB',
          message: input.message ?? null,
          status: 'PENDING',
          parentProposalId: previous.id,
        },
        include: PROPOSAL_INCLUDE,
      });

      await this.notificationsService.create(
        {
          recipientId: requested.ownerId,
          type: 'PROPOSAL_COUNTERED',
          title: 'Counter-proposal received',
          body: `A counter-proposal was sent for "${requested.title}".`,
          resourceType: 'PROPOSAL',
          resourceId: counter.id,
          idempotencyKey: `proposal-countered-${counter.id}`,
        },
        tx,
      );

      await this.auditService.record(
        {
          actorId,
          action: 'PROPOSAL_COUNTERED',
          targetType: 'PROPOSAL',
          targetId: counter.id,
          requestId,
          metadata: { parentProposalId: previous.id },
        },
        tx,
      );

      return counter;
    });

    return this.mapProposal(created);
  }

  private mapProposal(
    p: Prisma.ProposalGetPayload<{ include: typeof PROPOSAL_INCLUDE }>,
  ) {
    return {
      id: p.id,
      proposerId: p.proposerId,
      recipientId: p.recipientId,
      offeredListingId: p.offeredListingId,
      requestedListingId: p.requestedListingId,
      cashAmountMinor: p.cashAmountMinor,
      cashPayer: p.cashPayer,
      currency: p.currency,
      message: p.message,
      status: p.status,
      parentProposalId: p.parentProposalId,
      createdAt: p.createdAt,
      respondedAt: p.respondedAt,
      proposer: toPublicMemberDto(p.proposer),
      recipient: toPublicMemberDto(p.recipient),
      offeredListing: {
        id: p.offeredListing.id,
        title: p.offeredListing.title,
        condition: p.offeredListing.condition,
        status: p.offeredListing.status,
        city: p.offeredListing.city,
        area: p.offeredListing.area,
        category: p.offeredListing.category,
        coverImage: p.offeredListing.images[0] ?? null,
      },
      requestedListing: {
        id: p.requestedListing.id,
        title: p.requestedListing.title,
        condition: p.requestedListing.condition,
        status: p.requestedListing.status,
        city: p.requestedListing.city,
        area: p.requestedListing.area,
        category: p.requestedListing.category,
        coverImage: p.requestedListing.images[0] ?? null,
      },
      exchange: p.exchange,
    };
  }
}
