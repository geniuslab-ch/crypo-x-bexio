import Image from 'next/image';
import Link from 'next/link';
import { and, count, eq, inArray } from 'drizzle-orm';
import { logoutAction, switchOrgAction } from '@/app/actions';
import { ClientSwitcher } from '@/components/ClientSwitcher';
import { LangLinks } from '@/components/LangLinks';
import { NavLinks } from '@/components/NavLinks';
import { getI18n } from '@/i18n/server';
import { requireCtx } from '@/server/auth/next';
import { journalEntries, transactions } from '@/server/db/schema';
import { billingBanner } from '@/server/services/billing';
import { subscribeAction } from '@/app/actions';
import { fill } from '@/i18n/ui';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { ctx, session } = await requireCtx({ billing: false });
  const { t, locale } = await getI18n();
  const [[review], [toValidate], billing] = await Promise.all([
    ctx.db.select({ n: count() }).from(transactions).where(and(eq(transactions.orgId, ctx.orgId), eq(transactions.reviewStatus, 'needs_review'))),
    ctx.db.select({ n: count() }).from(journalEntries).where(and(eq(journalEntries.orgId, ctx.orgId), inArray(journalEntries.status, ['draft', 'sync_failed']))),
    billingBanner(ctx.db, ctx.userId, ctx.orgId),
  ]);
  const items = [
    { href: '/dashboard', label: t('nav.dashboard') },
    { href: '/transactions', label: t('nav.transactions') },
    { href: '/review', label: t('nav.review'), count: Number(review?.n ?? 0) },
    { href: '/sources', label: t('nav.sources') },
    { href: '/accounting', label: t('nav.accounting'), count: Number(toValidate?.n ?? 0) },
    { href: '/reconciliation', label: t('nav.reconciliation') },
    { href: '/closing', label: t('nav.closing') },
    { href: '/bexio', label: t('nav.bexio') },
    { href: '/reports', label: t('nav.reports') },
    { href: '/fiduciary', label: t('nav.fiduciary') },
    { href: '/training', label: t('nav.training') },
    { href: '/settings', label: t('nav.settings') },
    { href: '/billing', label: t('nav.billing') },
  ];
  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand">
          <Image src="/brand/crypto2books-mark.png" alt="" width={44} height={44} />
          <span>
            <span className="brand-name">Crypto<b>2</b>Books</span><br />
            <span className="brand-tag">{t('app.tagline')}</span>
          </span>
        </Link>
        <NavLinks items={items} />
        <div className="sidebar-foot">
          <div>{session.email}</div>
          <LangLinks current={locale} />
          <form action={logoutAction}><button className="btn" type="submit" style={{ width: '100%' }}>{t('nav.logout')}</button></form>
          <div className="swiss-line"><span className="swiss-flag" aria-hidden /> Made for Swiss accounting</div>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <ClientSwitcher
            orgs={session.orgs.map((o) => ({ id: o.id, name: o.name }))}
            activeId={session.orgId ?? null}
            action={switchOrgAction}
            labels={{ client: t('client.label'), search: t('client.search'), none: t('client.none'), add: t('client.add') }}
          />
        </div>
        {billing.kind === 'trial' && billing.open ? (
          <Link href="/billing" className="alert alert-info billing-banner">{fill(t('bill.banner'), { n: billing.daysLeft })} → {t('bill.subscribe')}</Link>
        ) : null}
        {billing.kind === 'ended' && billing.open ? (
          <Link href="/billing" className="alert alert-warn billing-banner">{t('bill.bannerEnded')} → {t('bill.subscribe')}</Link>
        ) : null}
        {billing.open ? children : (
          <div className="card stack paywall">
            <h1>{t('bill.paywallTitle')}</h1>
            <p>{t('bill.paywallText')}</p>
            <form action={subscribeAction}><button className="btn btn-primary" type="submit">{t('bill.subscribe')}</button></form>
            <p className="small muted">{t('bill.paywallOther')} <Link href="/pricing">{t('bill.publicPage')}</Link></p>
          </div>
        )}
      </main>
    </div>
  );
}
