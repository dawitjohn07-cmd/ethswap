import { describe, expect, it } from 'vitest';
import {
  canTransitionExchange,
  canTransitionListing,
  formatEtbMinor,
  parseEtbToMinor,
  validateCashTerms,
} from '@ethswap/domain-types';

describe('ETB money and state machine helpers', () => {
  it('formats ETB integer minor units without floating point issues', () => {
    expect(formatEtbMinor(0)).toBe('ETB 0');
    expect(formatEtbMinor(150000)).toBe('ETB 1,500');
    expect(formatEtbMinor(150050)).toBe('ETB 1,500.50');
  });

  it('parses ETB strings to exact integer minor units', () => {
    expect(parseEtbToMinor('2500')).toBe(250000);
    expect(parseEtbToMinor('2500.75')).toBe(250075);
    expect(() => parseEtbToMinor('-10')).toThrow();
  });

  it('enforces payer direction rules for cash balancing', () => {
    expect(validateCashTerms(0, 'NONE').valid).toBe(true);
    expect(validateCashTerms(50000, 'NONE').valid).toBe(false);
    expect(validateCashTerms(50000, 'PROPOSER').valid).toBe(true);
    expect(validateCashTerms(0, 'PROPOSER').valid).toBe(false);
  });

  it('enforces listing and exchange state transitions', () => {
    expect(canTransitionListing('DRAFT', 'ACTIVE')).toBe(true);
    expect(canTransitionListing('EXCHANGED', 'ACTIVE')).toBe(false);
    expect(canTransitionExchange('ACTIVE', 'COMPLETED')).toBe(true);
    expect(canTransitionExchange('COMPLETED', 'CANCELLED')).toBe(false);
  });
});
