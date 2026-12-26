import { HttpStatus, Injectable } from '@nestjs/common';
import { canTransitionExchange, ExchangeStatus } from '@ethswap/domain-types';
import { DomainException } from '../../common/utils/domain.exception';

@Injectable()
export class ExchangesPolicy {
  assertParticipant(
    exchange: { participantOneId: string; participantTwoId: string },
    actorId: string,
  ): void {
    if (
      exchange.participantOneId !== actorId &&
      exchange.participantTwoId !== actorId
    ) {
      throw new DomainException(
        'EXCHANGE_ACCESS_DENIED',
        'Only exchange participants can access or act on this exchange.',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  assertCanCancel(status: ExchangeStatus, reason: string): void {
    if (!canTransitionExchange(status, 'CANCELLED')) {
      throw new DomainException(
        'EXCHANGE_NOT_ACTIVE',
        `Cannot cancel an exchange in status ${status}.`,
        HttpStatus.CONFLICT,
      );
    }
    if (!reason || reason.trim().length < 5) {
      throw new DomainException(
        'CANCELLATION_REASON_REQUIRED',
        'A cancellation reason of at least 5 characters is required.',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  assertCanConfirmCompletion(status: ExchangeStatus, actorStatus: string): void {
    if (actorStatus !== 'ACTIVE') {
      throw new DomainException(
        'MEMBER_NOT_ELIGIBLE',
        'Only active participants can confirm exchange completion.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (!canTransitionExchange(status, 'COMPLETED')) {
      throw new DomainException(
        'EXCHANGE_NOT_ACTIVE',
        `Cannot confirm completion for an exchange in status ${status}.`,
        HttpStatus.CONFLICT,
      );
    }
  }
}
