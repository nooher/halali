import { describe, it, expect } from 'vitest';
import {
  classifyTurnover,
  estimateAnnualTurnover,
  DIGITAL_SELLER_THRESHOLD_TZS,
  PRESUMPTIVE_CEILING_TZS,
  VAT_MANDATORY_TZS,
} from '../lib/threshold';

describe('classifyTurnover', () => {
  it('classifies below the TZS 4M threshold', () => {
    const status = classifyTurnover(2_000_000);
    expect(status.band).toBe('below');
    expect(status.distanceToNextTZS).toBe(DIGITAL_SELLER_THRESHOLD_TZS - 2_000_000);
  });

  it('classifies just above the threshold as register-presumptive', () => {
    const status = classifyTurnover(DIGITAL_SELLER_THRESHOLD_TZS + 1);
    expect(status.band).toBe('register-presumptive');
  });

  it('classifies at the presumptive ceiling boundary as vat-voluntary', () => {
    const status = classifyTurnover(PRESUMPTIVE_CEILING_TZS + 1);
    expect(status.band).toBe('presumptive-to-vat-voluntary');
  });

  it('classifies above the VAT mandatory threshold', () => {
    const status = classifyTurnover(VAT_MANDATORY_TZS + 1);
    expect(status.band).toBe('vat-mandatory');
    expect(status.distanceToNextTZS).toBeNull();
  });

  it('never returns a negative turnover for negative input', () => {
    const status = classifyTurnover(-500);
    expect(status.annualTurnover).toBe(0);
    expect(status.band).toBe('below');
  });
});

describe('estimateAnnualTurnover', () => {
  it('returns null with no entries', () => {
    expect(estimateAnnualTurnover([])).toBeNull();
  });

  it('returns null when fewer than 3 days are observed (avoids one-sale scares)', () => {
    const now = Date.now();
    const result = estimateAnnualTurnover([{ amount: 5_000_000, createdAt: now }]);
    expect(result).toBeNull();
  });

  it('extrapolates a stable daily rate across a 10-day window', () => {
    const now = Date.now();
    const tenDaysAgo = now - 10 * 24 * 60 * 60 * 1000;
    const entries = [
      { amount: 100_000, createdAt: tenDaysAgo },
      { amount: 100_000, createdAt: now },
    ];
    const result = estimateAnnualTurnover(entries);
    expect(result).not.toBeNull();
    expect(result).toBeGreaterThan(0);
  });
});
