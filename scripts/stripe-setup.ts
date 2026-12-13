/**
 * Creates the Crypto2Books product and its monthly CHF price in Stripe, with the graduated tiers of
 * src/core/pricing.ts (the price grows per client file, then stays fixed). Prints the price id to put in STRIPE_PRICE_ID.
 *
 *   STRIPE_SECRET_KEY=sk_test_... npx tsx scripts/stripe-setup.ts
 *
 * Stripe prices cannot be edited: after changing the tiers, run it again and replace STRIPE_PRICE_ID. Existing
 * subscribers keep their old price until they are moved in the Stripe dashboard.
 */
import Stripe from 'stripe';
import { capFrom, capPriceChf, CURRENCY, PRICE_TIERS, stripeTiers } from '../src/core/pricing';

async function main() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('Set STRIPE_SECRET_KEY first.');
  const stripe = new Stripe(key);
  const product = await stripe.products.create({
    name: 'Crypto2Books',
    description: 'Comptabilité crypto pour bexio — prix par dossier client, plafonné.',
  });
  const price = await stripe.prices.create({
    product: product.id,
    currency: CURRENCY,
    recurring: { interval: 'month', usage_type: 'licensed' },
    billing_scheme: 'tiered',
    tiers_mode: 'graduated',
    tiers: stripeTiers(),
    tax_behavior: 'exclusive',
    nickname: `Par dossier, plafond CHF ${capPriceChf()} dès ${capFrom()} dossiers`,
  });
  console.log(`Product ${product.id}`);
  console.log(`Tiers: ${PRICE_TIERS.map((t) => `${t.upTo ?? '∞'}→${t.unitChf}`).join(', ')}`);
  console.log(`\nSTRIPE_PRICE_ID=${price.id}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
