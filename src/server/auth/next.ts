import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { Ctx } from '../context';
import { getDb } from '../db';
import { getSession, type SessionInfo } from './service';
import { billingEnforced, orgHasAccess } from '../services/billing';

export const SESSION_COOKIE = 'c2b_session';

export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 14 * 86400,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export const currentSession = cache(async (): Promise<SessionInfo | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getSession(getDb(), token);
});

/**
 * For pages, actions and API routes: requires a logged-in user with an active organization. With BILLING_ENFORCE=on,
 * a client file nobody pays for sends the user to /billing, so data stays out of reach (pages, exports, actions).
 * `{ billing: false }` is only for what must keep working then: the app shell, the billing page and its actions,
 * switching file and language.
 */
export async function requireCtx(opts: { billing?: boolean } = {}): Promise<{ ctx: Ctx; session: SessionInfo }> {
  const session = await currentSession();
  if (!session) redirect('/login');
  if (!session.orgId || !session.role) redirect('/login');
  const ctx: Ctx = { db: getDb(), userId: session.userId, orgId: session.orgId, role: session.role };
  if (opts.billing !== false && billingEnforced() && !(await orgOpen(ctx.db, ctx.orgId))) redirect('/billing');
  return { ctx, session };
}

/** Billing check that never locks people out because of a database error (e.g. migration not applied yet). */
async function orgOpen(db: Ctx['db'], orgId: string): Promise<boolean> {
  try {
    return await orgHasAccess(db, orgId);
  } catch (e) {
    console.error('billing check', e);
    return true;
  }
}
