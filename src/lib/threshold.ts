// threshold.ts — the tax-status logic for Halali's target segment (digital
// sellers: Instagram/TikTok/Facebook/WhatsApp Business/Airbnb/content
// creators). Figures are the well-established, cited thresholds from TRA's
// own notices and the Income Tax Act; where exact current-year rates vary
// (presumptive tax bands are revised periodically), this deliberately does
// NOT fabricate a precise bracket — it points to TRA's official table
// instead, matching the honesty bar the rest of the app holds itself to.

export const DIGITAL_SELLER_THRESHOLD_TZS = 4_000_000; // TRA's Aug 2025 notice: register above this
export const PRESUMPTIVE_CEILING_TZS = 100_000_000; // Income Tax Act, Third Schedule
export const VAT_MANDATORY_TZS = 200_000_000; // VAT Act, Mainland
export const CONTENT_CREATOR_WHT_RATE = 0.05; // withholding on payments to resident digital content creators
export const RENT_WHT_RATE = 0.10; // withholding on rent (relevant to Airbnb-style hosting paid by a corporate booking agent)

export type ThresholdBand = 'below' | 'register-presumptive' | 'presumptive-to-vat-voluntary' | 'vat-mandatory';

export interface ThresholdStatus {
  band: ThresholdBand;
  annualTurnover: number;
  distanceToNextTZS: number | null;
  pctOfThreshold: number;
}

export function classifyTurnover(annualTurnoverTZS: number): ThresholdStatus {
  const t = Math.max(0, annualTurnoverTZS);

  if (t < DIGITAL_SELLER_THRESHOLD_TZS) {
    return {
      band: 'below',
      annualTurnover: t,
      distanceToNextTZS: DIGITAL_SELLER_THRESHOLD_TZS - t,
      pctOfThreshold: Math.round((t / DIGITAL_SELLER_THRESHOLD_TZS) * 100),
    };
  }
  if (t < PRESUMPTIVE_CEILING_TZS) {
    return {
      band: 'register-presumptive',
      annualTurnover: t,
      distanceToNextTZS: PRESUMPTIVE_CEILING_TZS - t,
      pctOfThreshold: 100,
    };
  }
  if (t < VAT_MANDATORY_TZS) {
    return {
      band: 'presumptive-to-vat-voluntary',
      annualTurnover: t,
      distanceToNextTZS: VAT_MANDATORY_TZS - t,
      pctOfThreshold: 100,
    };
  }
  return {
    band: 'vat-mandatory',
    annualTurnover: t,
    distanceToNextTZS: null,
    pctOfThreshold: 100,
  };
}

/**
 * Rough annualized estimate from a window of logged sales — extrapolates
 * total-so-far across the number of days actually observed. Deliberately
 * conservative (never extrapolates from fewer than 3 days of data) so a
 * single big sale doesn't cause a false "you're way over the threshold"
 * scare.
 */
export function estimateAnnualTurnover(entries: { amount: number; createdAt: number }[]): number | null {
  if (entries.length === 0) return null;
  const oldest = Math.min(...entries.map((e) => e.createdAt));
  const daysObserved = Math.max(1, (Date.now() - oldest) / (1000 * 60 * 60 * 24));
  if (daysObserved < 3) return null;
  const sum = entries.reduce((s, e) => s + e.amount, 0);
  return Math.round((sum / daysObserved) * 365);
}

export function formatTZS(n: number): string {
  return `TZS ${new Intl.NumberFormat('en-TZ').format(Math.round(n))}`;
}
