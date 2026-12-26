import { Injectable } from '@nestjs/common';
import { ListingCondition, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageService } from '../../infrastructure/storage/storage.service';
import { toPublicMemberDto } from '../members/mappers/members.mapper';

@Injectable()
export class DiscoveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async listPublicCategories() {
    return this.prisma.category.findMany({
      where: { isActive: true, isProhibited: false },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        parentId: true,
        sortOrder: true,
        _count: {
          select: { listings: { where: { status: 'ACTIVE' } } },
        },
      },
    });
  }

  async searchListings(query: {
    q?: string;
    category?: string;
    condition?: ListingCondition;
    city?: string;
    area?: string;
    sort?: 'newest' | 'updated' | 'relevance';
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(48, Math.max(1, query.limit ?? 16));

    const where: Prisma.ListingWhereInput = {
      status: 'ACTIVE',
      owner: { status: 'ACTIVE' },
    };

    if (query.category) {
      where.category = {
        OR: [{ id: query.category }, { slug: query.category }],
      };
    }

    if (query.condition) {
      where.condition = query.condition;
    }

    if (query.city) {
      where.city = { contains: query.city.trim(), mode: 'insensitive' };
    }

    if (query.area) {
      where.area = { contains: query.area.trim(), mode: 'insensitive' };
    }

    if (query.q && query.q.trim().length > 0) {
      const term = query.q.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { lookingFor: { contains: term, mode: 'insensitive' } },
        { brand: { contains: term, mode: 'insensitive' } },
        { model: { contains: term, mode: 'insensitive' } },
        { category: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const orderBy: Prisma.ListingOrderByWithRelationInput =
      query.sort === 'updated'
        ? { updatedAt: 'desc' }
        : { publishedAt: 'desc' };

    const [rows, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { position: 'asc' }, take: 1 },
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
        },
      }),
      this.prisma.listing.count({ where }),
    ]);

    const items = rows.map((l) => ({
      id: l.id,
      title: l.title,
      condition: l.condition,
      city: l.city,
      area: l.area,
      lookingFor: l.lookingFor,
      estimatedValueMinor: l.estimatedValueMinor,
      status: l.status,
      publishedAt: l.publishedAt,
      createdAt: l.createdAt,
      category: l.category,
      owner: toPublicMemberDto(l.owner),
      coverImage: l.images[0]
        ? {
            ...l.images[0],
            url: this.storage.getPublicUrl(l.images[0].objectKey),
          }
        : null,
    }));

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

  /**
   * Rule-based advisory suggestions (Section 3.4):
   * Never creates or accepts proposals automatically; excludes inactive/reserved/hidden/suspended.
   */
  async getAdvisorySuggestions(listingId: string) {
    const source = await this.prisma.listing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        ownerId: true,
        categoryId: true,
        city: true,
        lookingFor: true,
      },
    });
    if (!source) return { advisory: true, suggestions: [] };

    const keywords = source.lookingFor
      .split(/\s+/)
      .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
      .filter((w) => w.length >= 3)
      .slice(0, 5);

    const candidates = await this.prisma.listing.findMany({
      where: {
        id: { not: source.id },
        ownerId: { not: source.ownerId },
        status: 'ACTIVE',
        owner: { status: 'ACTIVE' },
        OR: [
          { categoryId: source.categoryId },
          { city: { equals: source.city, mode: 'insensitive' } },
          ...keywords.map((kw) => ({
            title: { contains: kw, mode: 'insensitive' as const },
          })),
        ],
      },
      orderBy: { publishedAt: 'desc' },
      take: 6,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { position: 'asc' }, take: 1 },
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
      },
    });

    return {
      advisory: true,
      disclaimer:
        'Suggestions are advisory based on category, city, and keyword overlap—not a verified match.',
      suggestions: candidates.map((l) => ({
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
        owner: toPublicMemberDto(l.owner),
        coverImage: l.images[0]
          ? {
              ...l.images[0],
              url: this.storage.getPublicUrl(l.images[0].objectKey),
            }
          : null,
      })),
    };
  }
}
