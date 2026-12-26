import { CashPayer } from './enums';

export const ETB_CURRENCY = 'ETB' as const;
export const MINOR_UNITS_PER_ETB = 100;

/**
 * Formats an integer minor-unit ETB amount (santim) into a consistent human-readable string.
 * Never uses floating-point arithmetic for financial logic.
 */
export function formatEtbMinor(amountMinor: number): string {
  if (!Number.isInteger(amountMinor) || amountMinor < 0) {
    throw new RangeError('ETB minor amount must be a non-negative integer');
  }
  const major = Math.floor(amountMinor / MINOR_UNITS_PER_ETB);
  const minor = amountMinor % MINOR_UNITS_PER_ETB;
  const formattedMajor = major.toLocaleString('en-US');
  if (minor === 0) {
    return `ETB ${formattedMajor}`;
  }
  return `ETB ${formattedMajor}.${String(minor).padStart(2, '0')}`;
}

/**
 * Parses a decimal string representing ETB (e.g. "1500" or "1500.50") into integer minor units (santim).
 * Rejects negative numbers or >2 decimal places.
 */
export function parseEtbToMinor(input: string): number {
  const trimmed = input.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    throw new RangeError('Invalid ETB amount format');
  }
  const [majorStr, minorStr = ''] = trimmed.split('.');
  const major = Number.parseInt(majorStr, 10);
  const minor = Number.parseInt(minorStr.padEnd(2, '0'), 10);
  const total = major * MINOR_UNITS_PER_ETB + minor;
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new RangeError('ETB amount out of safe integer range');
  }
  return total;
}

/**
 * Validates cash balancing terms per Section 4.3 rules 6-7:
 * - cashAmountMinor must be a non-negative integer
 * - if cashAmountMinor > 0, cashPayer must be PROPOSER or RECIPIENT
 * - if cashAmountMinor === 0, cashPayer must be NONE
 */
export function validateCashTerms(
  cashAmountMinor: number,
  cashPayer: CashPayer,
): { valid: boolean; reason?: string } {
  if (!Number.isInteger(cashAmountMinor) || cashAmountMinor < 0) {
    return {
      valid: false,
      reason: 'Cash amount must be a non-negative integer in ETB minor units.',
    };
  }
  if (cashAmountMinor > 0 && cashPayer === 'NONE') {
    return {
      valid: false,
      reason: 'Payer direction is required whenever cash amount is greater than zero.',
    };
  }
  if (cashAmountMinor === 0 && cashPayer !== 'NONE') {
    return {
      valid: false,
      reason: 'Payer direction must be NONE when cash amount is zero.',
    };
  }
  return { valid: true };
}
