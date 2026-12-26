import { ListingsPolicy } from '../listings.policy';

describe('ListingsPolicy', () => {
  const policy = new ListingsPolicy();

  it('rejects publishing a draft without at least one image', () => {
    expect(() =>
      policy.assertCanPublish({
        status: 'DRAFT',
        imageCount: 0,
        title: 'ThinkPad X1',
        description: 'Great laptop in excellent condition',
        lookingFor: 'Mirrorless camera',
        city: 'Addis Ababa',
        area: 'Bole',
      }),
    ).toThrow('At least one photo is required before publishing a listing.');
  });

  it('allows publishing a valid draft with >= 1 image', () => {
    expect(() =>
      policy.assertCanPublish({
        status: 'DRAFT',
        imageCount: 1,
        title: 'ThinkPad X1',
        description: 'Great laptop in excellent condition',
        lookingFor: 'Mirrorless camera',
        city: 'Addis Ababa',
        area: 'Bole',
      }),
    ).not.toThrow();
  });

  it('blocks editing exchange-critical fields while listing is Reserved', () => {
    expect(() => policy.assertCanEdit('RESERVED', { title: 'Changed Title' })).toThrow(
      'Exchange-critical fields cannot be edited while a listing is Reserved.',
    );
    expect(() =>
      policy.assertCanEdit('RESERVED', { exchangePreferences: 'Weekends only' }),
    ).not.toThrow();
  });

  it('forbids non-owner from modifying listing', () => {
    expect(() => policy.assertOwner('owner-1', 'other-member')).toThrow(
      'Only the listing owner can modify this listing.',
    );
  });
});
