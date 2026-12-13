'use client';

import { useId, useState } from 'react';
import { capFrom, monthlyPriceChf } from '@/core/pricing';

interface Labels { title: string; files: string; price: string; perMonth: string; perFile: string; capTitle: string }

/** Slider + number box: the monthly price for any number of client files. */
export function PriceCalculator({ labels, initial = 5 }: { labels: Labels; initial?: number }) {
  const [n, setN] = useState(initial);
  const id = useId();
  const cap = capFrom() ?? 15;
  const max = Math.max(30, cap * 2);
  const price = monthlyPriceChf(n);
  const per = (price / Math.max(1, n)).toFixed(2);
  const set = (v: number) => setN(Math.min(999, Math.max(1, Number.isFinite(v) ? Math.round(v) : 1)));
  return (
    <div className="pr-calc">
      <h3>{labels.title}</h3>
      <label htmlFor={id}>{labels.files}</label>
      <div className="pr-calc-row">
        <input type="range" min={1} max={max} value={Math.min(n, max)} onChange={(e) => set(Number(e.target.value))} aria-label={labels.files} />
        <input id={id} type="number" min={1} max={999} value={n} onChange={(e) => set(Number(e.target.value))} />
      </div>
      <div className="pr-calc-out">
        <span>{labels.price}</span>
        <strong>CHF {price}</strong> <span>{labels.perMonth}</span>
      </div>
      <p className="pr-calc-per">{labels.perFile.replace('{v}', per)}</p>
      {n >= cap ? <p className="pr-calc-cap">✓ {labels.capTitle}</p> : null}
    </div>
  );
}
