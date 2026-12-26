import { ExchangesPolicy } from '../exchanges.policy';

describe('ExchangesPolicy', () => {
  const policy = new ExchangesPolicy();

  it('denies non-participants from accessing or confirming exchange', () => {
    expect(() =>
      policy.assertParticipant(
        { participantOneId: 'u1', participantTwoId: 'u2' },
        'u3',
      ),
    ).toThrow('Only exchange participants can access or act on this exchange.');
  });

  it('requires a reason of at least 5 characters to cancel', () => {
    expect(() => policy.assertCanCancel('ACTIVE', 'no')).toThrow(
      'A cancellation reason of at least 5 characters is required.',
    );
    expect(() =>
      policy.assertCanCancel('ACTIVE', 'Schedule conflict this week'),
    ).not.toThrow();
  });

  it('blocks cancelling a completed exchange', () => {
    expect(() =>
      policy.assertCanCancel('COMPLETED', 'Too late to cancel'),
    ).toThrow('Cannot cancel an exchange in status COMPLETED.');
  });
});
