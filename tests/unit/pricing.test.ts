import { describe, expect, it } from 'vitest';
import { capFrom, capPriceChf, hasAccess, monthlyPriceChf, stripeTiers, tierRows, trialDaysLeft, TRIAL_DAYS } from '@/core/pricing';

describe('pricing grid', () => {
  it('grows with each client file, then stays fixed at the cap', () => {
    expect(monthlyPriceChf(1)).toBe(19);
    expect(monthlyPriceChf(2)).toBe(29);
    expect(monthlyPriceChf(5)).toBe(59);
    expect(monthlyPriceChf(6)).toBe(66);
    expect(monthlyPriceChf(15)).toBe(129);
    expect(monthlyPriceChf(16)).toBe(129);
    expect(monthlyPriceChf(120)).toBe(129);
  });

  it('bills at least one file', () => {
    expect(monthlyPriceChf(0)).toBe(19);
  });

  it('names the cap', () => {
    expect(capFrom()).toBe(15);
    expect(capPriceChf()).toBe(129);
  });

  it('gives Stripe graduated tiers in centimes that add up to the same prices', () => {
    const tiers = stripeTiers();
    expect(tiers).toEqual([
      { up_to: 1, unit_amount: 1900 },
      { up_to: 5, unit_amount: 1000 },
      { up_to: 15, unit_amount: 700 },
      { up_to: 'inf', unit_amount: 0 },
    ]);
  });

  it('lists ranges for the price table', () => {
    expect(tierRows()).toEqual([
      { from: 1, to: 1, unitChf: 19 },
      { from: 2, to: 5, unitChf: 10 },
      { from: 6, to: 15, unitChf: 7 },
      { from: 16, to: null, unitChf: 0 },
    ]);
  });
});

describe('trial and access', () => {
  const now = new Date('2026-12-13T10:00:00Z');
  it('is 14 days', () => expect(TRIAL_DAYS).toBe(14));
  it('counts days left, rounded up', () => {
    expect(trialDaysLeft(new Date('2026-12-14T09:00:00Z'), now)).toBe(1);
    expect(trialDaysLeft(new Date('2026-12-12T09:00:00Z'), now)).toBe(0);
  });
  it('opens the app during the trial or with a live subscription only', () => {
    const ended = new Date('2026-12-01T00:00:00Z');
    expect(hasAccess({ status: 'none', trialEndsAt: new Date('2026-12-20T00:00:00Z') }, now)).toBe(true);
    expect(hasAccess({ status: 'none', trialEndsAt: ended }, now)).toBe(false);
    expect(hasAccess({ status: 'active', trialEndsAt: ended }, now)).toBe(true);
    expect(hasAccess({ status: 'past_due', trialEndsAt: ended }, now)).toBe(true);
    expect(hasAccess({ status: 'canceled', trialEndsAt: ended }, now)).toBe(false);
    expect(hasAccess(null, now)).toBe(false);
  });
});
