import Stripe from 'stripe';
import { and, count, eq, gt, inArray, or, sql } from 'drizzle-orm';
import { hasAccess, TRIAL_DAYS, trialDaysLeft } from '@/core/pricing';
import { audit } from '../audit';
import { AppError } from '../context';
import type { DB } from '../db';
import { billingAccounts, memberships, users } from '../db/schema';

/**
 * Stripe subscriptions. Env: STRIPE_SECRET_KEY, STRIPE_PRICE_ID (graduated monthly CHF price made by
 * scripts/stripe-setup.ts), STRIPE_WEBHOOK_SECRET, APP_URL. BILLING_ENFORCE=on closes the app once the trial is over
 * without a subscription; until then the billing page and banners only inform.
 */
export function stripeConfigured(): boolean {
  return !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_PRICE_ID;
}

export function billingEnforced(): boolean {
  return process.env.BILLING_ENFORCE === 'on';
}

let client: Stripe | null = null;
function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new AppError('invalid', 'stripe_not_configured');
  client ??= new Stripe(key);
  return client;
}

function appUrl(): string {
  return (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
}

/** Roles that make a user the payer of a client file: the owner of their own company, or the fiduciary who created it. */
const BILLED_ROLES = ['owner', 'fiduciary'] as const;

export type BillingAccount = typeof billingAccounts.$inferSelect;

export function newTrialEnd(from: Date = new Date()): Date {
  return new Date(from.getTime() + TRIAL_DAYS * 86_400_000);
}

/** The user's billing row, created on first use (trial counted from the account's creation). */
export async function getBillingAccount(db: DB, userId: string): Promise<BillingAccount> {
  const [b] = await db.select().from(billingAccounts).where(eq(billingAccounts.userId, userId));
  if (b) return b;
  const [u] = await db.select({ createdAt: users.createdAt }).from(users).where(eq(users.id, userId));
  if (!u) throw new AppError('not_found', 'user_not_found');
  await db.insert(billingAccounts).values({ userId, trialEndsAt: newTrialEnd(u.createdAt) }).onConflictDoNothing();
  const [created] = await db.select().from(billingAccounts).where(eq(billingAccounts.userId, userId));
  return created!;
}

/** Number of client files billed to this user (at least 1). */
export async function billedFiles(db: DB, userId: string): Promise<number> {
  const [r] = await db.select({ n: count() }).from(memberships)
    .where(and(eq(memberships.userId, userId), inArray(memberships.role, [...BILLED_ROLES])));
  return Math.max(1, Number(r?.n ?? 0));
}

/**
 * A client file stays open while one of the people who pay for it (owner or fiduciary) is in their trial or has a
 * live subscription. People invited with another role never pay.
 */
export async function orgHasAccess(db: DB, orgId: string): Promise<boolean> {
  const rows = await db.select({ status: billingAccounts.status, trialEndsAt: billingAccounts.trialEndsAt })
    .from(billingAccounts)
    .innerJoin(memberships, eq(memberships.userId, billingAccounts.userId))
    .where(and(
      eq(memberships.orgId, orgId), inArray(memberships.role, [...BILLED_ROLES]),
      or(inArray(billingAccounts.status, ['active', 'trialing', 'past_due']), gt(billingAccounts.trialEndsAt, sql`now()`)),
    ))
    .limit(1);
  return rows.some((r) => hasAccess(r));
}

export interface BillingBanner {
  /** trial: free trial running; ended: trial over without subscription; none: nothing to show. */
  kind: 'trial' | 'ended' | 'none';
  daysLeft: number;
  /** false only when BILLING_ENFORCE=on and nobody pays for the active client file. */
  open: boolean;
}

/**
 * What the app shell shows about billing. Never breaks the app: if the billing table is missing (migration not yet
 * applied) or the database errors, it shows nothing and keeps the app open.
 */
export async function billingBanner(db: DB, userId: string, orgId: string, now: Date = new Date()): Promise<BillingBanner> {
  try {
    const b = await getBillingAccount(db, userId);
    const paid = ['active', 'trialing', 'past_due'].includes(b.status);
    const daysLeft = trialDaysLeft(b.trialEndsAt, now);
    const open = billingEnforced() ? await orgHasAccess(db, orgId) : true;
    if (paid) return { kind: 'none', daysLeft, open };
    return { kind: daysLeft > 0 ? 'trial' : 'ended', daysLeft, open };
  } catch (e) {
    console.error('billing banner', e);
    return { kind: 'none', daysLeft: 0, open: true };
  }
}

const CHECKOUT_LOCALES = { fr: 'fr', de: 'de', it: 'it', en: 'en' } as const;

/** Stripe refuses a trial end less than 48 hours away; the rest of a shorter trial is simply not carried over. */
const MIN_TRIAL_MS = 49 * 3_600_000;

/** Opens a Stripe Checkout page for the monthly subscription; returns its URL. */
export async function startCheckout(db: DB, userId: string, locale: string): Promise<string> {
  if (!stripeConfigured()) throw new AppError('invalid', 'stripe_not_configured');
  const b = await getBillingAccount(db, userId);
  if (b.stripeSubscriptionId && ['active', 'trialing', 'past_due'].includes(b.status)) throw new AppError('conflict', 'billing_already_subscribed');
  const [u] = await db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, userId));
  const s = stripe();
  let customer = b.stripeCustomerId;
  if (!customer) {
    const c = await s.customers.create({ email: u?.email, name: u?.name ?? undefined, metadata: { userId } });
    customer = c.id;
    await db.update(billingAccounts).set({ stripeCustomerId: customer, updatedAt: new Date() }).where(eq(billingAccounts.userId, userId));
  }
  const quantity = await billedFiles(db, userId);
  // Subscribing during the free trial keeps its remaining days: the first payment happens when the trial ends.
  const keepTrial = b.trialEndsAt.getTime() - Date.now() > MIN_TRIAL_MS;
  const session = await s.checkout.sessions.create({
    mode: 'subscription',
    customer,
    client_reference_id: userId,
    line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity }],
    subscription_data: {
      metadata: { userId },
      ...(keepTrial ? { trial_end: Math.floor(b.trialEndsAt.getTime() / 1000) } : {}),
    },
    billing_address_collection: 'required',
    allow_promotion_codes: true,
    locale: CHECKOUT_LOCALES[locale as keyof typeof CHECKOUT_LOCALES] ?? 'auto',
    success_url: `${appUrl()}/billing?ok=billing_checkout_done`,
    cancel_url: `${appUrl()}/billing`,
  });
  if (!session.url) throw new AppError('external', 'stripe_checkout_failed');
  return session.url;
}

/** Stripe's customer portal: card, invoices, cancellation. */
export async function portalUrl(db: DB, userId: string): Promise<string> {
  if (!stripeConfigured()) throw new AppError('invalid', 'stripe_not_configured');
  const b = await getBillingAccount(db, userId);
  if (!b.stripeCustomerId) throw new AppError('invalid', 'billing_no_customer');
  const p = await stripe().billingPortal.sessions.create({ customer: b.stripeCustomerId, return_url: `${appUrl()}/billing` });
  return p.url;
}

/**
 * Puts the number of billed client files on the live Stripe subscription (Stripe prorates the change). Called after a
 * client file is created; does nothing without a live subscription.
 */
export async function syncBilledFiles(db: DB, userId: string): Promise<void> {
  if (!stripeConfigured()) return;
  const b = await getBillingAccount(db, userId);
  if (!b.stripeSubscriptionId || !['active', 'trialing', 'past_due'].includes(b.status)) return;
  const quantity = await billedFiles(db, userId);
  if (quantity === b.quantity) return;
  const sub = await stripe().subscriptions.retrieve(b.stripeSubscriptionId);
  const item = sub.items.data[0];
  if (!item) return;
  await stripe().subscriptionItems.update(item.id, { quantity });
  await db.update(billingAccounts).set({ quantity, updatedAt: new Date() }).where(eq(billingAccounts.userId, userId));
}

/** Copies a Stripe subscription onto the billing row of its user. */
export async function applySubscription(db: DB, sub: Stripe.Subscription): Promise<void> {
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
  const item = sub.items.data[0];
  const values = {
    stripeCustomerId: customerId,
    stripeSubscriptionId: sub.id,
    status: sub.status,
    quantity: item?.quantity ?? null,
    currentPeriodEnd: item?.current_period_end ? new Date(item.current_period_end * 1000) : null,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    updatedAt: new Date(),
  };
  const byCustomer = await db.update(billingAccounts).set(values).where(eq(billingAccounts.stripeCustomerId, customerId)).returning({ userId: billingAccounts.userId });
  let userId = byCustomer[0]?.userId;
  if (!userId && sub.metadata?.userId) {
    const byUser = await db.update(billingAccounts).set(values).where(eq(billingAccounts.userId, sub.metadata.userId)).returning({ userId: billingAccounts.userId });
    userId = byUser[0]?.userId;
  }
  if (!userId) {
    console.warn(`Stripe subscription ${sub.id}: no Crypto2Books account for customer ${customerId}`);
    return;
  }
  await audit(db, { orgId: null, actorUserId: userId, action: 'billing.subscription_updated', entity: 'billing_account', entityId: userId, after: { status: sub.status, quantity: values.quantity } });
}

/** Verifies and handles a Stripe webhook call. Throws on a bad signature. */
export async function handleStripeWebhook(db: DB, payload: string, signature: string): Promise<void> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new AppError('invalid', 'stripe_webhook_not_configured');
  const event = stripe().webhooks.constructEvent(payload, signature, secret);
  switch (event.type) {
    case 'checkout.session.completed': {
      const sub = event.data.object.subscription;
      if (sub) await applySubscription(db, await stripe().subscriptions.retrieve(typeof sub === 'string' ? sub : sub.id));
      break;
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await applySubscription(db, event.data.object);
      break;
    default:
      break;
  }
}
