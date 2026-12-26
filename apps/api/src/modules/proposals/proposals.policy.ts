import { HttpStatus, Injectable } from '@nestjs/common';
import {
  CashPayer,
  ProposalStatus,
  canTransitionProposal,
  validateCashTerms,
} from '@ethswap/domain-types';
import { DomainException } from '../../common/utils/domain.exception';

@Injectable()
export class ProposalsPolicy {
  assertCanCreate(params: {
    proposerId: string;
    proposerStatus: string;
    offeredListing: { id: string; ownerId: string; status: string };
    requestedListing: {
      id: string;
      ownerId: string;
      status: string;
      ownerStatus: string;
    };
    cashAmountMinor: number;
    cashPayer: CashPayer;
  }): void {
    if (params.proposerStatus !== 'ACTIVE') {
      throw new DomainException(
        'MEMBER_NOT_ELIGIBLE',
        'Only active members can create proposals.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (params.offeredListing.ownerId !== params.proposerId) {
      throw new DomainException(
        'NOT_OFFERED_LISTING_OWNER',
        'You can only propose a listing that you own.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (params.requestedListing.ownerId === params.proposerId) {
      throw new DomainException(
        'SELF_PROPOSAL_FORBIDDEN',
        'You cannot propose an exchange against your own listing.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    if (params.offeredListing.status !== 'ACTIVE') {
      throw new DomainException(
        'OFFERED_LISTING_NOT_AVAILABLE',
        'Your offered listing is not currently active.',
        HttpStatus.CONFLICT,
      );
    }

    if (
      params.requestedListing.status !== 'ACTIVE' ||
      params.requestedListing.ownerStatus !== 'ACTIVE'
    ) {
      throw new DomainException(
        'REQUESTED_LISTING_NOT_AVAILABLE',
        'The requested listing is no longer available.',
        HttpStatus.CONFLICT,
      );
    }

    const cashCheck = validateCashTerms(params.cashAmountMinor, params.cashPayer);
    if (!cashCheck.valid) {
      throw new DomainException(
        'INVALID_CASH_TERMS',
        cashCheck.reason ?? 'Invalid cash balancing terms.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  assertRecipientAction(params: {
    actorId: string;
    actorStatus: string;
    recipientId: string;
    currentStatus: ProposalStatus;
    targetStatus: ProposalStatus;
  }): void {
    if (params.actorStatus !== 'ACTIVE') {
      throw new DomainException(
        'MEMBER_NOT_ELIGIBLE',
        'Only active members can respond to proposals.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (params.actorId !== params.recipientId) {
      throw new DomainException(
        'NOT_PROPOSAL_RECIPIENT',
        'Only the proposal recipient can perform this action.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (!canTransitionProposal(params.currentStatus, params.targetStatus)) {
      throw new DomainException(
        'INVALID_PROPOSAL_STATE',
        `Cannot transition proposal from ${params.currentStatus} to ${params.targetStatus}.`,
        HttpStatus.CONFLICT,
      );
    }
  }

  assertProposerWithdraw(params: {
    actorId: string;
    proposerId: string;
    currentStatus: ProposalStatus;
  }): void {
    if (params.actorId !== params.proposerId) {
      throw new DomainException(
        'NOT_PROPOSAL_PROPOSER',
        'Only the proposer can withdraw this proposal.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (!canTransitionProposal(params.currentStatus, 'WITHDRAWN')) {
      throw new DomainException(
        'INVALID_PROPOSAL_STATE',
        `Cannot withdraw a proposal in status ${params.currentStatus}.`,
        HttpStatus.CONFLICT,
      );
    }
  }
}
