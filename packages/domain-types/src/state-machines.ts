import {
  ExchangeStatus,
  ListingStatus,
  ProposalStatus,
} from './enums';

export const ALLOWED_LISTING_TRANSITIONS: Record<
  ListingStatus,
  readonly ListingStatus[]
> = {
  DRAFT: ['ACTIVE', 'PENDING_REVIEW', 'ARCHIVED', 'REMOVED'],
  PENDING_REVIEW: ['ACTIVE', 'HIDDEN', 'REMOVED'],
  ACTIVE: ['RESERVED', 'ARCHIVED', 'HIDDEN', 'REMOVED', 'EXPIRED'],
  RESERVED: ['ACTIVE', 'EXCHANGED', 'HIDDEN'],
  EXCHANGED: [],
  ARCHIVED: ['ACTIVE', 'REMOVED'],
  HIDDEN: ['ACTIVE', 'REMOVED'],
  EXPIRED: ['ACTIVE', 'ARCHIVED', 'REMOVED'],
  REMOVED: [],
};

export const ALLOWED_PROPOSAL_TRANSITIONS: Record<
  ProposalStatus,
  readonly ProposalStatus[]
> = {
  PENDING: ['ACCEPTED', 'DECLINED', 'WITHDRAWN', 'SUPERSEDED', 'CANCELLED'],
  ACCEPTED: [],
  DECLINED: [],
  WITHDRAWN: [],
  SUPERSEDED: [],
  CANCELLED: [],
};

export const ALLOWED_EXCHANGE_TRANSITIONS: Record<
  ExchangeStatus,
  readonly ExchangeStatus[]
> = {
  ACTIVE: ['CANCELLED', 'COMPLETED'],
  CANCELLED: [],
  COMPLETED: [],
};

export function canTransitionListing(
  from: ListingStatus,
  to: ListingStatus,
): boolean {
  return ALLOWED_LISTING_TRANSITIONS[from].includes(to);
}

export function canTransitionProposal(
  from: ProposalStatus,
  to: ProposalStatus,
): boolean {
  return ALLOWED_PROPOSAL_TRANSITIONS[from].includes(to);
}

export function canTransitionExchange(
  from: ExchangeStatus,
  to: ExchangeStatus,
): boolean {
  return ALLOWED_EXCHANGE_TRANSITIONS[from].includes(to);
}
