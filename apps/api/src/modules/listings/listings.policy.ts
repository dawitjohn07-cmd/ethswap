import { HttpStatus, Injectable } from '@nestjs/common';
import { canTransitionListing, ListingStatus } from '@ethswap/domain-types';
import { DomainException } from '../../common/utils/domain.exception';

@Injectable()
export class ListingsPolicy {
  assertActiveMember(memberStatus: string): void {
    if (memberStatus !== 'ACTIVE') {
      throw new DomainException(
        'MEMBER_NOT_ELIGIBLE',
        'Only active, verified members can manage or publish listings.',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  assertOwner(listingOwnerId: string, actorId: string): void {
    if (listingOwnerId !== actorId) {
      throw new DomainException(
        'NOT_LISTING_OWNER',
        'Only the listing owner can modify this listing.',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  assertCanPublish(params: {
    status: ListingStatus;
    imageCount: number;
    title: string;
    description: string;
    lookingFor: string;
    city: string;
    area: string;
  }): void {
    if (!canTransitionListing(params.status, 'ACTIVE')) {
      throw new DomainException(
        'INVALID_LISTING_TRANSITION',
        `Cannot publish a listing from status ${params.status}.`,
        HttpStatus.CONFLICT,
      );
    }
    if (params.imageCount < 1) {
      throw new DomainException(
        'IMAGE_REQUIRED',
        'At least one photo is required before publishing a listing.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    if (
      !params.title.trim() ||
      !params.description.trim() ||
      !params.lookingFor.trim() ||
      !params.city.trim() ||
      !params.area.trim()
    ) {
      throw new DomainException(
        'INCOMPLETE_LISTING',
        'Title, description, looking-for text, city, and area are required before publishing.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  assertCanEdit(
    status: ListingStatus,
    patch: Record<string, unknown>,
  ): void {
    if (status === 'EXCHANGED' || status === 'REMOVED') {
      throw new DomainException(
        'LISTING_IMMUTABLE',
        `Listings in status ${status} cannot be edited.`,
        HttpStatus.CONFLICT,
      );
    }

    if (status === 'RESERVED') {
      const criticalFields = [
        'title',
        'categoryId',
        'condition',
        'description',
        'estimatedValueMinor',
      ];
      const touchesCritical = criticalFields.some(
        (f) => patch[f] !== undefined,
      );
      if (touchesCritical) {
        throw new DomainException(
          'RESERVED_LISTING_LOCKED',
          'Exchange-critical fields cannot be edited while a listing is Reserved.',
          HttpStatus.CONFLICT,
        );
      }
    }
  }

  assertTransition(from: ListingStatus, to: ListingStatus): void {
    if (!canTransitionListing(from, to)) {
      throw new DomainException(
        'INVALID_LISTING_TRANSITION',
        `Cannot transition listing from ${from} to ${to}.`,
        HttpStatus.CONFLICT,
      );
    }
  }
}
