import Link from 'next/link';
import { prepareTrainingAction } from '@/app/actions';
import { Flash } from '@/components/Flash';
import { getI18n } from '@/i18n/server';
import { requireCtx } from '@/server/auth/next';

/** Official BIP-84 test vector ("abandon … about"): public, anyone can spend from it, never send funds. */
const TEST_ZPUB = 'zpub6rFR7y4Q2AijBEqTUquhVz398htDFrtymD9xYYfG1m4wAcvPhXNfE3EfH1r1ADqtfSdVCToUG868RvUUkgDKf31mGDtKsAYz2oz2AGutZYs';

/**
 * Fictitious test files served from public/test-data, in the recommended order. Steps without a file are actions in the
 * app: a button prepares their situation (test files 1 to 4 imported, step 5 decided for 6 and 9) and opens the page.
 */
const STEPS: { n: number; file?: string; href: string }[] = [
  { n: 1, file: '1_kraken_ledgers_TEST.csv', href: '/sources' },
  { n: 2, file: '2_coinbase_history_TEST.csv', href: '/sources' },
  { n: 3, file: '3_modele_generique_ICP_OGY_ADA_TEST.csv', href: '/sources' },
  { n: 4, file: '4_cours_CHF_TEST.csv', href: '/accounting' },
  { n: 5, href: '/review' },
  { n: 6, href: '/accounting' },
  { n: 7, file: '5_valeurs_fiscales_AFC_TEST.csv', href: '/reports?year=2025' },
  { n: 8, file: '6_soldes_plateformes_TEST.csv', href: '/reconciliation?date=2025-12-31' },
  { n: 9, href: '/closing?preview=1&year=2025' },
  { n: 10, file: '7_defi_TEST.csv', href: '/sources' },
  { n: 11, file: '8_cours_DeFi_TEST.csv', href: '/accounting' },
];

export default async function TrainingPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireCtx();
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  return (
    <div className="stack">
      <div className="page-head"><div><h1>{t('train.title')}</h1><p className="subtitle">{t('train.intro')}</p></div></div>
      <Flash ok={sp.ok} error={sp.error} locale={locale} />
      <div className="alert alert-warn">{t('train.warn')}</div>

      <div className="card stack">
        <h2 style={{ margin: 0 }}>{t('train.files')}</h2>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>{t('train.col.step')}</th><th>{t('train.col.file')}</th><th>{t('train.col.where')}</th><th>{t('train.col.expect')}</th></tr></thead>
          <tbody>{STEPS.map((s) => (
            <tr key={s.n}>
              <td className="num"><b>{s.n}</b></td>
              <td>{s.file
                ? <a className="btn" href={`/test-data/${s.file}`} download style={{ whiteSpace: 'nowrap' }}>⬇ <span className="mono small">{s.file}</span></a>
                : (
                  <form action={prepareTrainingAction}>
                    <input type="hidden" name="step" value={s.n} />
                    <button className="btn" type="submit" style={{ whiteSpace: 'nowrap' }}>▶ {t('train.prepare')}</button>
                    <div className="small muted" style={{ marginTop: 4 }}>{t('train.noFile')}</div>
                  </form>
                )}</td>
              <td className="small"><Link href={s.href}>{t(`train.r${s.n}.where` as never)}</Link></td>
              <td className="small muted">{t(`train.r${s.n}.expect` as never)}</td>
            </tr>
          ))}</tbody>
        </table></div>
        <p className="small muted">{t('train.prepareHint')}</p>
      </div>

      <div className="card stack">
        <h2 style={{ margin: 0 }}>{t('train.btc.title')}</h2>
        <p className="small">{t('train.btc.text')}</p>
        <p className="mono small" style={{ wordBreak: 'break-all', userSelect: 'all', background: 'var(--gold-soft)', padding: '8px 10px', borderRadius: 8 }}>{TEST_ZPUB}</p>
        <div className="alert alert-bad small">{t('train.btc.warn')}</div>
        <p className="small muted">{t('train.other')}</p>
      </div>
    </div>
  );
}
