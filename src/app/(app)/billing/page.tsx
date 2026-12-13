import Link from 'next/link';
import { billingPortalAction, subscribeAction } from '@/app/actions';
import { Flash } from '@/components/Flash';
import { PriceCalculator } from '@/components/pricing/PriceCalculator';
import { PriceTable } from '@/components/pricing/PriceTable';
import { monthlyPriceChf, trialDaysLeft } from '@/core/pricing';
import { PRICING } from '@/i18n/pricing';
import { getI18n } from '@/i18n/server';
import { fill } from '@/i18n/ui';
import { requireCtx } from '@/server/auth/next';
import { billedFiles, getBillingAccount, stripeConfigured } from '@/server/services/billing';
import '@/components/pricing/pricing.css';

const LIVE = new Set(['active', 'trialing', 'past_due']);

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { ctx } = await requireCtx({ billing: false });
  const { t, locale, date } = await getI18n();
  const c = PRICING[locale];
  const [b, files] = await Promise.all([getBillingAccount(ctx.db, ctx.userId), billedFiles(ctx.db, ctx.userId)]);
  const live = LIVE.has(b.status) && !!b.stripeSubscriptionId;
  const daysLeft = trialDaysLeft(b.trialEndsAt);
  const configured = stripeConfigured();
  const statusLabel = t(`bill.st.${b.status}` as Parameters<typeof t>[0]) ?? b.status;
  return (
    <div className="stack">
      <div className="page-head"><div><h1>{t('bill.title')}</h1><p className="subtitle">{t('bill.intro')}</p></div></div>
      <Flash ok={sp.ok} error={sp.error} locale={locale} />
      {!configured ? <div className="alert alert-warn">{t('bill.notConfigured')}</div> : null}
      <div className="grid grid-2">
        <div className="card stack">
          <table className="table"><tbody>
            <tr><td>{t('bill.status')}</td><td><span className={`badge ${live ? 'badge-ok' : 'badge-grey'}`}>{statusLabel}</span></td></tr>
            {!live ? (
              <tr><td colSpan={2}>{daysLeft > 0 ? fill(t('bill.trialLeft'), { n: daysLeft, date: date(b.trialEndsAt) }) : fill(t('bill.trialEnded'), { date: date(b.trialEndsAt) })}</td></tr>
            ) : null}
            <tr><td>{t('bill.files')}<div className="small muted">{t('bill.filesHint')}</div></td><td><b>{live && b.quantity ? b.quantity : files}</b></td></tr>
            <tr><td>{t('bill.monthly')}</td><td><b>CHF {monthlyPriceChf(live && b.quantity ? b.quantity : files)}</b> <span className="small muted">{c.perMonth}</span></td></tr>
            {live && b.currentPeriodEnd ? (
              <tr><td>{b.cancelAtPeriodEnd ? t('bill.cancelAt') : t('bill.nextRenewal')}</td><td>{date(b.currentPeriodEnd)}</td></tr>
            ) : null}
          </tbody></table>
          {live ? (
            <form action={billingPortalAction}><button className="btn" type="submit" disabled={!configured}>{t('bill.manage')}</button></form>
          ) : (
            <>
              <form action={subscribeAction}><button className="btn btn-primary" type="submit" disabled={!configured}>{t('bill.subscribe')}</button></form>
              <p className="small muted">{t('bill.subscribeHint')}</p>
              {b.stripeCustomerId ? <form action={billingPortalAction}><button className="btn" type="submit" disabled={!configured}>{t('bill.manage')}</button></form> : null}
            </>
          )}
          <p className="small muted">{c.vat} {c.bexioNote}</p>
        </div>
        <div className="card stack">
          <h2>{t('bill.grid')}</h2>
          <PriceTable c={c} highlight={files} />
          <PriceCalculator initial={files} labels={{ title: c.calcLabel, files: c.calcFiles, price: c.calcPrice, perMonth: c.perMonth, perFile: c.perFile, capTitle: fill(c.capTitle, { cap: monthlyPriceChf(999) }) }} />
          <Link href={`/${locale}/pricing`} className="small">{t('bill.publicPage')} →</Link>
        </div>
      </div>
    </div>
  );
}
