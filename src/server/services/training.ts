import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { and, eq } from 'drizzle-orm';
import { sha256 } from '@/core/fingerprint';
import { BOOKABLE_CLASSIFICATIONS, type Classification } from '@/core/types';
import { AppError, assertCanWrite, type Ctx } from '../context';
import { bexioConnections, importBatches, sources } from '../db/schema';
import { reclassify, setManualClassification } from './classification';
import { createSource, importFile } from './imports';
import { loadTransactions } from './transactions';
import { importRates, revalue } from './valuation';

/** Training steps that have no file: the app prepares the situation to practise instead. */
export const PREPARABLE_STEPS = [5, 6, 9] as const;
export type PreparableStep = (typeof PREPARABLE_STEPS)[number];

/** Sources of the training tab (steps 1 to 3 and 10), with the exact names it asks for. */
const TRAINING_SOURCES = [
  { provider: 'kraken', label: 'Kraken', kind: 'exchange', file: '1_kraken_ledgers_TEST.csv' },
  { provider: 'coinbase', label: 'Coinbase', kind: 'exchange', file: '2_coinbase_history_TEST.csv' },
  { provider: 'generic', label: 'Crypto2Books CSV template', kind: 'wallet', file: '3_modele_generique_ICP_OGY_ADA_TEST.csv' },
] as const;
const ALLOWED_LABELS = new Set([...TRAINING_SOURCES.map((s) => `${s.provider}|${s.label}`), 'generic|DeFi TEST']);
const RATES_FILE = '4_cours_CHF_TEST.csv';

/** The fictitious files are served from public/test-data (traced into the server bundle in next.config.ts). */
const TEST_DIR = path.join(process.cwd(), 'public', 'test-data');
function readTestFile(name: string): Promise<string> {
  return readFile(path.join(TEST_DIR, name), 'utf8');
}

/**
 * A file counts as a test file only if everything in it comes from the training tab: no bexio connection, only the
 * training source names, and every import batch is one of the bundled fictitious files (same content hash). Source
 * names alone could match a real client's "Kraken"; an API sync or a real export never has a test file's hash.
 */
async function assertTestFile(ctx: Ctx): Promise<void> {
  const refuse = () => { throw new AppError('conflict', 'training_not_test_file'); };
  const [bexio] = await ctx.db.select({ id: bexioConnections.id }).from(bexioConnections).where(eq(bexioConnections.orgId, ctx.orgId));
  if (bexio) refuse();
  const existing = await ctx.db.select({ provider: sources.provider, label: sources.label }).from(sources).where(eq(sources.orgId, ctx.orgId));
  if (existing.some((s) => !ALLOWED_LABELS.has(`${s.provider}|${s.label}`))) refuse();
  const batches = await ctx.db.select({ sha: importBatches.fileSha256 }).from(importBatches).where(eq(importBatches.orgId, ctx.orgId));
  if (batches.length === 0) return;
  const names = (await readdir(TEST_DIR)).filter((f) => f.endsWith('.csv'));
  const known = new Set(await Promise.all(names.map(async (f) => sha256(await readTestFile(f)))));
  if (batches.some((b) => !known.has(b.sha))) refuse();
}

export interface PrepareResult {
  imported: number;
  rates: number;
  confirmed: number;
  /** Transactions of the training sources still waiting for a decision after preparing. */
  pending: number;
}

/**
 * Brings the open file to the starting point of a training step without a file: the test sources of steps 1 to 3
 * exist and their files are imported, and the test rates of step 4 are loaded. Already-imported files are skipped,
 * so a person can click as often as they like. Step 6 and 9 also need the decision of step 5: when it is still
 * open, the suggested classification is confirmed so the calculation can run.
 *
 * Refused unless the open file is a test file (see assertTestFile), so fictitious data never lands in a real client's file.
 */
export async function prepareTrainingStep(ctx: Ctx, step: PreparableStep): Promise<PrepareResult> {
  assertCanWrite(ctx);
  await assertTestFile(ctx);

  let imported = 0;
  const trainingSourceIds: string[] = [];
  for (const def of TRAINING_SOURCES) {
    const [found] = await ctx.db.select({ id: sources.id }).from(sources)
      .where(and(eq(sources.orgId, ctx.orgId), eq(sources.provider, def.provider), eq(sources.label, def.label)));
    const sourceId = found?.id ?? await createSource(ctx, { provider: def.provider, label: def.label, kind: def.kind });
    trainingSourceIds.push(sourceId);
    try {
      const r = await importFile(ctx, { sourceId, fileName: def.file, content: await readTestFile(def.file) });
      imported += r.imported;
    } catch (e) {
      if (!(e instanceof AppError && e.message === 'file_already_imported')) throw e;
    }
  }

  const rates = await importRates(ctx, await readTestFile(RATES_FILE), false);
  await revalue(ctx, { fetchMissing: true });

  let confirmed = 0;
  if (step !== 5) {
    // Only the decision of step 5 (the Kraken BTC withdrawal); any other open decision stays with the person.
    const krakenId = trainingSourceIds[0];
    const pending = (await loadTransactions(ctx)).filter((l) => l.tx.sourceId === krakenId && l.tx.rawType === 'withdrawal'
      && l.tx.reviewStatus === 'needs_review' && !l.tx.manualClassification && BOOKABLE_CLASSIFICATIONS.has(l.tx.classification as Classification));
    for (const l of pending) {
      await setManualClassification(ctx, l.tx.id, l.tx.classification as Classification, false);
      confirmed++;
    }
    if (confirmed > 0) {
      await reclassify(ctx);
      await revalue(ctx, { fetchMissing: true });
    }
  }
  const ids = new Set(trainingSourceIds);
  const pending = (await loadTransactions(ctx)).filter((l) => ids.has(l.tx.sourceId) && l.tx.reviewStatus === 'needs_review').length;
  return { imported, rates: rates.inserted, confirmed, pending };
}
