/**
 * Crypto2Books pricing: one monthly price that grows with the number of client files the subscriber manages,
 * then stops growing (fixed cap). Single source of truth for the public pricing page, the billing page and the
 * Stripe price created by scripts/stripe-setup.ts (graduated tiers), so the three always show the same amounts.
 */

/** Free trial for every new account, without a credit card. */
export const TRIAL_DAYS = 14;

export const CURRENCY = 'chf';

export interface PriceTier {
  /** Last file count covered by this tier (inclusive); null = no upper bound. */
  upTo: number | null;
  /** CHF per file per month for the files that fall in this tier. */
  unitChf: number;
}

/**
 * Graduated tiers: file 1 at 19, files 2–5 at 10, files 6–15 at 7, from file 16 on nothing more (cap 129).
 * Set against bexio's own prices (Dec 2026: Basic 35–45, Ultimate 119–129, fiduciary accounting package 10 per client):
 * one file costs about half of bexio Basic and the cap stays at the price of bexio Ultimate.
 */
export const PRICE_TIERS: readonly PriceTier[] = [
  { upTo: 1, unitChf: 19 },
  { upTo: 5, unitChf: 10 },
  { upTo: 15, unitChf: 7 },
  { upTo: null, unitChf: 0 },
];

/** Monthly price in CHF for `files` client files (at least one file is always billed). */
export function monthlyPriceChf(files: number, tiers: readonly PriceTier[] = PRICE_TIERS): number {
  const n = Math.max(1, Math.floor(files));
  let total = 0;
  let from = 0;
  for (const t of tiers) {
    const to = t.upTo ?? Infinity;
    if (n > from) total += (Math.min(n, to) - from) * t.unitChf;
    from = to;
  }
  return total;
}

/** File count from which the price no longer changes (first tier priced at 0), or null without a cap. */
export function capFrom(tiers: readonly PriceTier[] = PRICE_TIERS): number | null {
  let from = 0;
  for (const t of tiers) {
    if (t.unitChf === 0) return from;
    from = t.upTo ?? Infinity;
  }
  return null;
}

/** The fixed monthly price once the cap is reached, or null without a cap. */
export function capPriceChf(tiers: readonly PriceTier[] = PRICE_TIERS): number | null {
  const n = capFrom(tiers);
  return n === null ? null : monthlyPriceChf(n, tiers);
}

/** Tiers as Stripe expects them for a graduated price (amounts in centimes). */
export function stripeTiers(tiers: readonly PriceTier[] = PRICE_TIERS): { up_to: number | 'inf'; unit_amount: number }[] {
  return tiers.map((t) => ({ up_to: t.upTo ?? 'inf', unit_amount: Math.round(t.unitChf * 100) }));
}

/** Rows for a price table: file range and price per file. */
export function tierRows(tiers: readonly PriceTier[] = PRICE_TIERS): { from: number; to: number | null; unitChf: number }[] {
  let from = 1;
  return tiers.map((t) => {
    const row = { from, to: t.upTo, unitChf: t.unitChf };
    from = (t.upTo ?? from) + 1;
    return row;
  });
}

/**
 * Days left in a free trial, rounded up (0 once it ended).
 */
export function trialDaysLeft(trialEndsAt: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((trialEndsAt.getTime() - now.getTime()) / 86_400_000));
}

/** Stripe statuses that keep the app open (past_due: Stripe is still retrying the payment). */
export const PAID_STATUSES: ReadonlySet<string> = new Set(['active', 'trialing', 'past_due']);

export function hasAccess(b: { status: string; trialEndsAt: Date } | null | undefined, now: Date = new Date()): boolean {
  if (!b) return false;
  return PAID_STATUSES.has(b.status) || b.trialEndsAt.getTime() > now.getTime();
}
