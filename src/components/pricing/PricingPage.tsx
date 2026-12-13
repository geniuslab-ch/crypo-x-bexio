import Link from 'next/link';
import { capFrom, capPriceChf } from '@/core/pricing';
import type { Locale } from '@/i18n/dictionaries';
import { PRICING } from '@/i18n/pricing';
import { fill } from '@/i18n/ui';
import { LandingFooter, LandingHeader } from '../landing/Landing';
import { PriceCalculator } from './PriceCalculator';
import { PriceTable } from './PriceTable';
import '../landing/landing.css';
import './pricing.css';

/** Public pricing page (/fr/pricing, /de/pricing, …). */
export function PricingPage({ locale, loggedIn }: { locale: Locale; loggedIn: boolean }) {
  const c = PRICING[locale];
  const cap = capPriceChf() ?? 0;
  const n = capFrom() ?? 0;
  const capTitle = fill(c.capTitle, { cap });
  const start = loggedIn ? '/billing' : `/api/locale?l=${locale}&next=/register`;
  return (
    <div className="lp" lang={locale}>
      <LandingHeader locale={locale} loggedIn={loggedIn} path="/pricing" />

      <section className="lp-hero pr-hero">
        <div className="lp-wrap">
          <div className="lp-kicker"><span className="lp-cross" aria-hidden /> {c.kicker}</div>
          <h1>{c.title}</h1>
          <p className="lp-lead">{c.lead}</p>
          <p className="pr-trial">✓ {c.trial}</p>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-wrap pr-grid">
          <div>
            <PriceTable c={c} />
            <div className="pr-cap">
              <strong>{capTitle}</strong>
              <p>{fill(c.capText, { cap, n })}</p>
            </div>
            <p className="pr-small">{c.fileDef}</p>
            <p className="pr-small">{c.vat}</p>
            <p className="pr-small">{c.bexioNote}</p>
          </div>
          <div>
            <PriceCalculator labels={{ title: c.calcLabel, files: c.calcFiles, price: c.calcPrice, perMonth: c.perMonth, perFile: c.perFile, capTitle }} />
            <Link href={start} className="lp-btn lp-btn-gold pr-cta">{loggedIn ? c.ctaLogged : c.cta}</Link>
            <p className="pr-small pr-center">{c.trial}</p>
          </div>
        </div>
      </section>

      <section className="lp-section pr-features">
        <div className="lp-wrap">
          <h2>{c.featuresTitle}</h2>
          <ul>{c.features.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-wrap lp-faq">
          <h2>{c.faqTitle}</h2>
          {c.faq.map((f) => (
            <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
          ))}
        </div>
      </section>

      <section className="lp-final">
        <div className="lp-wrap">
          <h2>{c.trial}</h2>
          <Link href={start} className="lp-btn lp-btn-gold">{loggedIn ? c.ctaLogged : c.cta}</Link>
        </div>
      </section>

      <LandingFooter locale={locale} path="/pricing" />
    </div>
  );
}
