import { HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/utils/domain.exception';
import { AuditService } from '../audit/audit.service';
import { toOwnMemberDto, toPublicMemberDto } from './mappers/members.mapper';

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getMe(memberId: string) {
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
    });
    if (!member) {
      throw new DomainException('MEMBER_NOT_FOUND', 'Account not found.', HttpStatus.NOT_FOUND);
    }
    return toOwnMemberDto(member);
  }

  async updateMe(
    memberId: string,
    input: {
      displayName?: string;
      avatarKey?: string | null;
      city?: string;
      area?: string;
      bio?: string | null;
      preferredContact?: string | null;
      notificationPreferences?: Record<string, boolean>;
    },
    requestId?: string,
  ) {
    const updated = await this.prisma.member.update({
      where: { id: memberId },
      data: {
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.avatarKey !== undefined ? { avatarKey: input.avatarKey } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.area !== undefined ? { area: input.area } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.preferredContact !== undefined
          ? { preferredContact: input.preferredContact }
          : {}),
        ...(input.notificationPreferences !== undefined
          ? { notificationPreferences: input.notificationPreferences }
          : {}),
      },
    });

    await this.auditService.record({
      actorId: memberId,
      action: 'MEMBER_PROFILE_UPDATED',
      targetType: 'MEMBER',
      targetId: memberId,
      requestId,
    });

    return toOwnMemberDto(updated);
  }

  async getPublicProfile(memberId: string) {
    const member = await this.prisma.member.findFirst({
      where: {
        id: memberId,
        status: 'ACTIVE',
      },
      include: {
        listings: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' },
          take: 24,
          include: {
            category: { select: { id: true, name: true, slug: true } },
            images: { orderBy: { position: 'asc' }, take: 1 },
          },
        },
      },
    });

    if (!member) {
      throw new DomainException(
        'MEMBER_NOT_FOUND',
        'Member profile not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    return {
      profile: toPublicMemberDto(member),
      activeListings: member.listings.map((l) => ({
        id: l.id,
        title: l.title,
        condition: l.condition,
        city: l.city,
        area: l.area,
        lookingFor: l.lookingFor,
        estimatedValueMinor: l.estimatedValueMinor,
        status: l.status,
        publishedAt: l.publishedAt,
        category: l.category,
        coverImage: l.images[0] ?? null,
      })),
    };
  }

  async requestDeactivation(memberId: string, requestId?: string) {
    const activeExchanges = await this.prisma.exchange.count({
      where: {
        status: 'ACTIVE',
        OR: [{ participantOneId: memberId }, { participantTwoId: memberId }],
      },
    });

    if (activeExchanges > 0) {
      throw new DomainException(
        'ACTIVE_EXCHANGES_EXIST',
        'Complete or cancel your active exchanges before requesting deactivation.',
        HttpStatus.CONFLICT,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.member.update({
        where: { id: memberId },
        data: {
          status: 'DEACTIVATED',
          deactivationRequestedAt: new Date(),
        },
      });
      await tx.listing.updateMany({
        where: { ownerId: memberId, status: { in: ['ACTIVE', 'DRAFT'] } },
        data: { status: 'ARCHIVED' },
      });
      await tx.session.updateMany({
        where: { memberId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.auditService.record(
        {
          actorId: memberId,
          action: 'MEMBER_DEACTIVATED',
          targetType: 'MEMBER',
          targetId: memberId,
          requestId,
        },
        tx,
      );
    });

    return { deactivated: true };
  }
}
