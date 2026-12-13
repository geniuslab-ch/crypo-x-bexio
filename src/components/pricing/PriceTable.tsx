import { monthlyPriceChf, tierRows } from '@/core/pricing';
import { fill } from '@/i18n/ui';
import type { PricingCopy } from '@/i18n/pricing';

/** Tier table built from src/core/pricing.ts, so it always shows what Stripe bills. */
export function PriceTable({ c, highlight }: { c: PricingCopy; highlight?: number }) {
  const rows = tierRows();
  return (
    <table className="pr-table">
      <thead>
        <tr><th>{c.colFiles}</th><th>{c.colUnit}</th><th>{c.colTotal}</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const label = r.to === null ? fill(c.rowFrom, { from: r.from }) : r.from === 1 && r.to === 1 ? c.rowOne : fill(c.rowRange, { from: r.from, to: r.to });
          const on = highlight !== undefined && highlight >= r.from && (r.to === null || highlight <= r.to);
          const total = monthlyPriceChf(r.to ?? r.from);
          return (
            <tr key={r.from} className={on ? 'on' : r.to === null ? 'cap' : ''}>
              <td>{label}</td>
              <td>{r.unitChf === 0 ? <b>{c.included}</b> : <>CHF {r.unitChf}</>}</td>
              <td>CHF {total}{r.to === null ? ' ✓' : ''}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
