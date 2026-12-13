import { eq } from 'drizzle-orm';
import type Stripe from 'stripe';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { registerUser } from '@/server/auth/service';
import { closeDb, type DB } from '@/server/db';
import { accountingPolicies, billingAccounts, memberships, organizations } from '@/server/db/schema';
import { applySubscription, billedFiles, billingBanner, getBillingAccount, orgHasAccess } from '@/server/services/billing';
import { resetDatabase } from './helpers';

let db: DB;
let fid: { userId: string; orgId: string };
let clientOrgs: string[] = [];

/** A Stripe subscription as the webhook delivers it (only the fields the app reads). */
function sub(over: Partial<{ id: string; customer: string; status: Stripe.Subscription.Status; quantity: number; userId: string }>): Stripe.Subscription {
  return {
    id: over.id ?? 'sub_1', customer: over.customer ?? 'cus_1', status: over.status ?? 'active', cancel_at_period_end: false,
    metadata: over.userId ? { userId: over.userId } : {},
    items: { data: [{ id: 'si_1', quantity: over.quantity ?? 1, current_period_end: 1_800_000_000 }] },
  } as unknown as Stripe.Subscription;
}

beforeAll(async () => {
  db = await resetDatabase();
  fid = await registerUser(db, { email: 'fid@example.test', password: 'password 12345', name: 'Fid', orgName: 'Fidu Sàrl', orgKind: 'sarl' });
  // Three client files created by the fiduciary, one where they are only a viewer (not billed).
  for (const [name, role] of [['A SA', 'fiduciary'], ['B SA', 'fiduciary'], ['C SA', 'fiduciary'], ['D SA', 'viewer']] as const) {
    const [o] = await db.insert(organizations).values({ name, kind: 'company', legalForm: 'sa' }).returning({ id: organizations.id });
    await db.insert(memberships).values({ orgId: o!.id, userId: fid.userId, role });
    await db.insert(accountingPolicies).values({ orgId: o!.id });
    clientOrgs.push(o!.id);
  }
});
afterAll(async () => {
  delete process.env.BILLING_ENFORCE;
  await closeDb();
});

describe('billing', () => {
  it('starts a 14-day free trial with the account', async () => {
    const b = await getBillingAccount(db, fid.userId);
    const days = (b.trialEndsAt.getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(13.9);
    expect(days).toBeLessThanOrEqual(14);
    expect(b.status).toBe('none');
  });

  it('bills the files the user owns or created as fiduciary, not those they only view', async () => {
    expect(await billedFiles(db, fid.userId)).toBe(4);
  });

  it('keeps files open during the trial, closes them after it when billing is enforced', async () => {
    expect(await orgHasAccess(db, clientOrgs[0]!)).toBe(true);
    await db.update(billingAccounts).set({ trialEndsAt: new Date(Date.now() - 1000) }).where(eq(billingAccounts.userId, fid.userId));
    expect(await orgHasAccess(db, clientOrgs[0]!)).toBe(false);
    expect((await billingBanner(db, fid.userId, clientOrgs[0]!)).open).toBe(true); // not enforced: informs only
    process.env.BILLING_ENFORCE = 'on';
    const banner = await billingBanner(db, fid.userId, clientOrgs[0]!);
    expect(banner).toMatchObject({ kind: 'ended', open: false });
  });

  it('opens them again once Stripe reports a live subscription', async () => {
    await applySubscription(db, sub({ status: 'active', quantity: 4, userId: fid.userId }));
    const b = await getBillingAccount(db, fid.userId);
    expect(b).toMatchObject({ status: 'active', quantity: 4, stripeCustomerId: 'cus_1', stripeSubscriptionId: 'sub_1' });
    expect(b.currentPeriodEnd?.getTime()).toBe(1_800_000_000_000);
    expect(await orgHasAccess(db, clientOrgs[0]!)).toBe(true);
    expect(await billingBanner(db, fid.userId, clientOrgs[0]!)).toMatchObject({ kind: 'none', open: true });
  });

  it('finds the account by Stripe customer on later events and closes on cancellation', async () => {
    await applySubscription(db, sub({ status: 'canceled' }));
    expect((await getBillingAccount(db, fid.userId)).status).toBe('canceled');
    expect(await orgHasAccess(db, clientOrgs[0]!)).toBe(false);
  });

  it('ignores a subscription that matches no account', async () => {
    await applySubscription(db, sub({ id: 'sub_x', customer: 'cus_unknown', status: 'active' }));
    expect((await getBillingAccount(db, fid.userId)).status).toBe('canceled');
  });
});
