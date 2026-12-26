import { HttpStatus, Injectable } from '@nestjs/common';
import { ListingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageService } from '../../infrastructure/storage/storage.service';
import { DomainException } from '../../common/utils/domain.exception';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ListingsPolicy } from './listings.policy';
import { toPublicMemberDto } from '../members/mappers/members.mapper';
import {
  CreateListingInput,
  UpdateListingInput,
} from '@ethswap/contracts';
import { ListingStatus as DomainListingStatus } from '@ethswap/domain-types';

const LISTING_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { position: 'asc' as const } },
  owner: {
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
};

@Injectable()
export class ListingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: ListingsPolicy,
    private readonly storage: StorageService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createDraft(
    ownerId: string,
    ownerStatus: string,
    input: CreateListingInput,
    requestId?: string,
  ) {
    this.policy.assertActiveMember(ownerStatus);

    const category = await this.prisma.category.findFirst({
      where: { id: input.categoryId, isActive: true, isProhibited: false },
    });
    if (!category) {
      throw new DomainException(
        'INVALID_CATEGORY',
        'Selected category is unavailable or prohibited.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const created = await this.prisma.listing.create({
      data: {
        ownerId,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        condition: input.condition,
        city: input.city,
        area: input.area,
        lookingFor: input.lookingFor,
        brand: input.brand ?? null,
        model: input.model ?? null,
        approximateAge: input.approximateAge ?? null,
        accessories: input.accessories ?? null,
        defects: input.defects ?? null,
        estimatedValueMinor: input.estimatedValueMinor ?? null,
        exchangePreferences: input.exchangePreferences ?? null,
        status: 'DRAFT',
      },
      include: LISTING_INCLUDE,
    });

    await this.auditService.record({
      actorId: ownerId,
      action: 'LISTING_DRAFT_CREATED',
      targetType: 'LISTING',
      targetId: created.id,
      requestId,
    });

    return this.mapListing(created);
  }

  /**
   * Named domain operation (Section 5.4): publishListing()
   */
  async publishListing(
    listingId: string,
    actorId: string,
    actorStatus: string,
    requestId?: string,
  ) {
    this.policy.assertActiveMember(actorStatus);

    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      include: { images: true },
    });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }

    this.policy.assertOwner(listing.ownerId, actorId);
    this.policy.assertCanPublish({
      status: listing.status as DomainListingStatus,
      imageCount: listing.images.length,
      title: listing.title,
      description: listing.description,
      lookingFor: listing.lookingFor,
      city: listing.city,
      area: listing.area,
    });

    const expirySetting = await this.prisma.systemSetting.findUnique({
      where: { key: 'listing.expiryDays' },
    });
    const expiryDays =
      typeof expirySetting?.value === 'number' ? expirySetting.value : 60;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + expiryDays * 24 * 60 * 60 * 1000);

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.listing.update({
        where: { id: listingId },
        data: {
          status: 'ACTIVE',
          publishedAt: listing.publishedAt ?? now,
          expiresAt,
        },
        include: LISTING_INCLUDE,
      });

      await this.auditService.record(
        {
          actorId,
          action: 'LISTING_PUBLISHED',
          targetType: 'LISTING',
          targetId: listingId,
          requestId,
        },
        tx,
      );

      return res;
    });

    return this.mapListing(updated);
  }

  async updateListing(
    listingId: string,
    actorId: string,
    actorStatus: string,
    input: UpdateListingInput,
    requestId?: string,
  ) {
    this.policy.assertActiveMember(actorStatus);
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
    });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }
    this.policy.assertOwner(listing.ownerId, actorId);
    this.policy.assertCanEdit(
      listing.status as DomainListingStatus,
      input as Record<string, unknown>,
    );

    const updated = await this.prisma.listing.update({
      where: { id: listingId },
      data: {
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.condition !== undefined ? { condition: input.condition } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.area !== undefined ? { area: input.area } : {}),
        ...(input.lookingFor !== undefined ? { lookingFor: input.lookingFor } : {}),
        ...(input.brand !== undefined ? { brand: input.brand } : {}),
        ...(input.model !== undefined ? { model: input.model } : {}),
        ...(input.approximateAge !== undefined ? { approximateAge: input.approximateAge } : {}),
        ...(input.accessories !== undefined ? { accessories: input.accessories } : {}),
        ...(input.defects !== undefined ? { defects: input.defects } : {}),
        ...(input.estimatedValueMinor !== undefined
          ? { estimatedValueMinor: input.estimatedValueMinor }
          : {}),
        ...(input.exchangePreferences !== undefined
          ? { exchangePreferences: input.exchangePreferences }
          : {}),
      },
      include: LISTING_INCLUDE,
    });

    await this.auditService.record({
      actorId,
      action: 'LISTING_UPDATED',
      targetType: 'LISTING',
      targetId: listingId,
      requestId,
    });

    return this.mapListing(updated);
  }

  async archiveListing(listingId: string, actorId: string, requestId?: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }
    this.policy.assertOwner(listing.ownerId, actorId);
    this.policy.assertTransition(listing.status as DomainListingStatus, 'ARCHIVED');

    const updated = await this.prisma.$transaction(async (tx) => {
      // Invalidate any pending proposals referencing this listing
      const pendingProposals = await tx.proposal.findMany({
        where: {
          status: 'PENDING',
          OR: [{ offeredListingId: listingId }, { requestedListingId: listingId }],
        },
      });

      if (pendingProposals.length > 0) {
        await tx.proposal.updateMany({
          where: { id: { in: pendingProposals.map((p) => p.id) } },
          data: { status: 'CANCELLED', respondedAt: new Date() },
        });

        for (const p of pendingProposals) {
          const otherPartyId = p.proposerId === actorId ? p.recipientId : p.proposerId;
          await this.notificationsService.create(
            {
              recipientId: otherPartyId,
              type: 'PROPOSAL_WITHDRAWN',
              title: 'Proposal closed',
              body: `A listing in proposal was archived by its owner.`,
              resourceType: 'PROPOSAL',
              resourceId: p.id,
              idempotencyKey: `archive-proposal-${p.id}`,
            },
            tx,
          );
        }
      }

      const res = await tx.listing.update({
        where: { id: listingId },
        data: { status: 'ARCHIVED' },
        include: LISTING_INCLUDE,
      });

      await this.auditService.record(
        {
          actorId,
          action: 'LISTING_ARCHIVED',
          targetType: 'LISTING',
          targetId: listingId,
          requestId,
        },
        tx,
      );

      return res;
    });

    return this.mapListing(updated);
  }

  async removeListing(listingId: string, actorId: string, requestId?: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }
    this.policy.assertOwner(listing.ownerId, actorId);
    this.policy.assertTransition(listing.status as DomainListingStatus, 'REMOVED');

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.proposal.updateMany({
        where: {
          status: 'PENDING',
          OR: [{ offeredListingId: listingId }, { requestedListingId: listingId }],
        },
        data: { status: 'CANCELLED', respondedAt: new Date() },
      });

      const res = await tx.listing.update({
        where: { id: listingId },
        data: { status: 'REMOVED' },
        include: LISTING_INCLUDE,
      });

      await this.auditService.record(
        {
          actorId,
          action: 'LISTING_REMOVED',
          targetType: 'LISTING',
          targetId: listingId,
          requestId,
        },
        tx,
      );

      return res;
    });

    return this.mapListing(updated);
  }

  /**
   * Named domain operations (Section 5.4): hideListing() / restoreListing()
   */
  async hideListing(
    listingId: string,
    moderatorId: string,
    reason: string,
    requestId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx ?? this.prisma;
    const listing = await client.listing.findUnique({ where: { id: listingId } });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }
    this.policy.assertTransition(listing.status as DomainListingStatus, 'HIDDEN');

    const updated = await client.listing.update({
      where: { id: listingId },
      data: { status: 'HIDDEN' },
      include: LISTING_INCLUDE,
    });

    await this.notificationsService.create(
      {
        recipientId: listing.ownerId,
        type: 'LISTING_HIDDEN',
        title: 'Listing hidden by moderation',
        body: `Your listing "${listing.title}" was temporarily hidden. Reason: ${reason}`,
        resourceType: 'LISTING',
        resourceId: listingId,
      },
      tx,
    );

    await this.auditService.record(
      {
        actorId: moderatorId,
        action: 'LISTING_HIDDEN',
        targetType: 'LISTING',
        targetId: listingId,
        requestId,
        metadata: { reason },
      },
      tx,
    );

    return this.mapListing(updated);
  }

  async restoreListing(
    listingId: string,
    moderatorId: string,
    reason: string,
    requestId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx ?? this.prisma;
    const listing = await client.listing.findUnique({ where: { id: listingId } });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }
    this.policy.assertTransition(listing.status as DomainListingStatus, 'ACTIVE');

    const updated = await client.listing.update({
      where: { id: listingId },
      data: { status: 'ACTIVE' },
      include: LISTING_INCLUDE,
    });

    await this.notificationsService.create(
      {
        recipientId: listing.ownerId,
        type: 'LISTING_RESTORED',
        title: 'Listing restored',
        body: `Your listing "${listing.title}" has been restored to Active status.`,
        resourceType: 'LISTING',
        resourceId: listingId,
      },
      tx,
    );

    await this.auditService.record(
      {
        actorId: moderatorId,
        action: 'LISTING_RESTORED',
        targetType: 'LISTING',
        targetId: listingId,
        requestId,
        metadata: { reason },
      },
      tx,
    );

    return this.mapListing(updated);
  }

  async getById(listingId: string, viewerId?: string, viewerRole?: string) {
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      include: LISTING_INCLUDE,
    });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }

    const isOwner = viewerId === listing.ownerId;
    const isStaff = viewerRole === 'MODERATOR' || viewerRole === 'ADMIN';
    const isPubliclyVisible =
      listing.status === 'ACTIVE' ||
      listing.status === 'RESERVED' ||
      listing.status === 'EXCHANGED';

    if (!isPubliclyVisible && !isOwner && !isStaff) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }

    if (!isOwner && listing.status === 'ACTIVE') {
      await this.prisma.listing
        .update({
          where: { id: listingId },
          data: { viewCount: { increment: 1 } },
        })
        .catch(() => undefined);
    }

    let isSaved = false;
    if (viewerId) {
      const saved = await this.prisma.savedListing.findUnique({
        where: { memberId_listingId: { memberId: viewerId, listingId } },
      });
      isSaved = Boolean(saved);
    }

    return { ...this.mapListing(listing), isSaved };
  }

  async listMine(ownerId: string, status?: ListingStatus) {
    const listings = await this.prisma.listing.findMany({
      where: {
        ownerId,
        ...(status ? { status } : { status: { not: 'REMOVED' } }),
      },
      orderBy: { updatedAt: 'desc' },
      include: LISTING_INCLUDE,
    });
    return listings.map((l) => this.mapListing(l));
  }

  async createUploadUrl(
    listingId: string,
    actorId: string,
    body: { mimeType: string; sizeBytes: number; altText?: string },
  ) {
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      include: { images: true },
    });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }
    this.policy.assertOwner(listing.ownerId, actorId);
    if (listing.images.length >= 8) {
      throw new DomainException(
        'MAX_IMAGES_REACHED',
        'A listing can have at most 8 images.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const signed = await this.storage.createSignedUploadUrl({
      listingId,
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
    });

    const image = await this.prisma.listingImage.create({
      data: {
        listingId,
        objectKey: signed.objectKey,
        altText: body.altText?.trim() || listing.title,
        position: listing.images.length,
        isCover: listing.images.length === 0,
        mimeType: body.mimeType,
        sizeBytes: body.sizeBytes,
      },
    });

    return {
      image: { ...image, url: signed.publicUrl },
      uploadUrl: signed.uploadUrl,
      expiresInSeconds: signed.expiresInSeconds,
    };
  }

  async deleteImage(listingId: string, imageId: string, actorId: string) {
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      include: { images: { orderBy: { position: 'asc' } } },
    });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }
    this.policy.assertOwner(listing.ownerId, actorId);

    if (listing.status === 'ACTIVE' && listing.images.length <= 1) {
      throw new DomainException(
        'LAST_IMAGE_REQUIRED',
        'An active listing must retain at least one photo.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    await this.prisma.listingImage.deleteMany({
      where: { id: imageId, listingId },
    });

    return { deleted: true };
  }

  async saveListing(memberId: string, listingId: string) {
    const listing = await this.prisma.listing.findFirst({
      where: { id: listingId, status: { in: ['ACTIVE', 'RESERVED'] } },
    });
    if (!listing) {
      throw new DomainException('LISTING_NOT_FOUND', 'Listing not found.', HttpStatus.NOT_FOUND);
    }

    await this.prisma.savedListing.upsert({
      where: { memberId_listingId: { memberId, listingId } },
      update: {},
      create: { memberId, listingId },
    });
    return { saved: true };
  }

  async unsaveListing(memberId: string, listingId: string) {
    await this.prisma.savedListing.deleteMany({
      where: { memberId, listingId },
    });
    return { saved: false };
  }

  async listSaved(memberId: string) {
    const saved = await this.prisma.savedListing.findMany({
      where: { memberId, listing: { status: { in: ['ACTIVE', 'RESERVED'] } } },
      orderBy: { createdAt: 'desc' },
      include: { listing: { include: LISTING_INCLUDE } },
    });
    return saved.map((s) => ({
      savedAt: s.createdAt,
      listing: this.mapListing(s.listing),
    }));
  }

  mapListing(
    listing: Prisma.ListingGetPayload<{ include: typeof LISTING_INCLUDE }>,
  ) {
    return {
      id: listing.id,
      ownerId: listing.ownerId,
      categoryId: listing.categoryId,
      title: listing.title,
      description: listing.description,
      condition: listing.condition,
      city: listing.city,
      area: listing.area,
      lookingFor: listing.lookingFor,
      brand: listing.brand,
      model: listing.model,
      approximateAge: listing.approximateAge,
      accessories: listing.accessories,
      defects: listing.defects,
      estimatedValueMinor: listing.estimatedValueMinor,
      exchangePreferences: listing.exchangePreferences,
      status: listing.status,
      viewCount: listing.viewCount,
      publishedAt: listing.publishedAt,
      expiresAt: listing.expiresAt,
      createdAt: listing.createdAt,
      updatedAt: listing.updatedAt,
      category: listing.category,
      owner: toPublicMemberDto(listing.owner),
      images: listing.images.map((img) => ({
        id: img.id,
        objectKey: img.objectKey,
        url: this.storage.getPublicUrl(img.objectKey),
        altText: img.altText,
        position: img.position,
        isCover: img.isCover,
      })),
    };
  }
}
