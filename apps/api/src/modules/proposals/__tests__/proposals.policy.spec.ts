import { ProposalsPolicy } from '../proposals.policy';

describe('ProposalsPolicy', () => {
  const policy = new ProposalsPolicy();

  it('rejects self-proposal against own listing', () => {
    expect(() =>
      policy.assertCanCreate({
        proposerId: 'member-1',
        proposerStatus: 'ACTIVE',
        offeredListing: { id: 'l-1', ownerId: 'member-1', status: 'ACTIVE' },
        requestedListing: {
          id: 'l-2',
          ownerId: 'member-1',
          status: 'ACTIVE',
          ownerStatus: 'ACTIVE',
        },
        cashAmountMinor: 0,
        cashPayer: 'NONE',
      }),
    ).toThrow('You cannot propose an exchange against your own listing.');
  });

  it('rejects foreign-owned offered listing', () => {
    expect(() =>
      policy.assertCanCreate({
        proposerId: 'member-1',
        proposerStatus: 'ACTIVE',
        offeredListing: { id: 'l-1', ownerId: 'member-99', status: 'ACTIVE' },
        requestedListing: {
          id: 'l-2',
          ownerId: 'member-2',
          status: 'ACTIVE',
          ownerStatus: 'ACTIVE',
        },
        cashAmountMinor: 0,
        cashPayer: 'NONE',
      }),
    ).toThrow('You can only propose a listing that you own.');
  });

  it('requires explicit cashPayer when cashAmountMinor > 0', () => {
    expect(() =>
      policy.assertCanCreate({
        proposerId: 'member-1',
        proposerStatus: 'ACTIVE',
        offeredListing: { id: 'l-1', ownerId: 'member-1', status: 'ACTIVE' },
        requestedListing: {
          id: 'l-2',
          ownerId: 'member-2',
          status: 'ACTIVE',
          ownerStatus: 'ACTIVE',
        },
        cashAmountMinor: 50000,
        cashPayer: 'NONE',
      }),
    ).toThrow('Payer direction is required whenever cash amount is greater than zero.');
  });

  it('forbids proposer from accepting on recipient behalf', () => {
    expect(() =>
      policy.assertRecipientAction({
        actorId: 'proposer-1',
        actorStatus: 'ACTIVE',
        recipientId: 'recipient-2',
        currentStatus: 'PENDING',
        targetStatus: 'ACCEPTED',
      }),
    ).toThrow('Only the proposal recipient can perform this action.');
  });

  it('rejects suspended members from creating proposals', () => {
    expect(() =>
      policy.assertCanCreate({
        proposerId: 'member-1',
        proposerStatus: 'SUSPENDED',
        offeredListing: { id: 'l-1', ownerId: 'member-1', status: 'ACTIVE' },
        requestedListing: {
          id: 'l-2',
          ownerId: 'member-2',
          status: 'ACTIVE',
          ownerStatus: 'ACTIVE',
        },
        cashAmountMinor: 0,
        cashPayer: 'NONE',
      }),
    ).toThrow('Only active members can create proposals.');
  });
});
