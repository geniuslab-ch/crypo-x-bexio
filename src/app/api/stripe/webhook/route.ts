import { NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { handleStripeWebhook } from '@/server/services/billing';

/** Stripe webhook (checkout.session.completed, customer.subscription.*). The raw body is needed to check the signature. */
export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'missing signature' }, { status: 400 });
  const payload = await req.text();
  try {
    await handleStripeWebhook(getDb(), payload, signature);
  } catch (e) {
    console.error('Stripe webhook', e);
    const bad = e instanceof Error && /signature|webhook/i.test(e.message);
    return NextResponse.json({ error: bad ? 'invalid signature' : 'error' }, { status: bad ? 400 : 500 });
  }
  return NextResponse.json({ received: true });
}
