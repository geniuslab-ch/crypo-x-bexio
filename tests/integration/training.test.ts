import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { registerUser } from '@/server/auth/service';
import type { Ctx } from '@/server/context';
import { closeDb, type DB } from '@/server/db';
import { runCalculation } from '@/server/services/calculation';
import { createSource, importFile } from '@/server/services/imports';
import { prepareTrainingStep } from '@/server/services/training';
import { loadTransactions } from '@/server/services/transactions';
import { resetDatabase } from './helpers';

let db: DB;
let ctx: Ctx;
let realCtx: Ctx;

beforeAll(async () => {
  db = await resetDatabase();
  const a = await registerUser(db, { email: 'train@example.test', password: 'correct horse battery', name: 'T', orgName: 'TEST', orgKind: 'company', canton: 'VD' });
  ctx = { db, userId: a.userId, orgId: a.orgId, role: 'owner' };
  const b = await registerUser(db, { email: 'real@example.test', password: 'correct horse battery', name: 'R', orgName: 'Client SA', orgKind: 'company', canton: 'VD' });
  realCtx = { db, userId: b.userId, orgId: b.orgId, role: 'owner' };
});
afterAll(async () => closeDb());

describe('training steps without a file', () => {
  it('step 5 imports test files 1 to 4 and leaves the Kraken BTC withdrawal to decide', async () => {
    const r = await prepareTrainingStep(ctx, 5);
    expect(r.imported).toBe(21);
    expect(r).toMatchObject({ confirmed: 0, pending: 1 });
    const txs = await loadTransactions(ctx);
    const pending = txs.filter((l) => l.tx.reviewStatus === 'needs_review');
    expect(txs.length - pending.length).toBe(20);
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ sourceLabel: 'Kraken', tx: { rawType: 'withdrawal' } });
  });

  it('can be clicked again without duplicating anything', async () => {
    const r = await prepareTrainingStep(ctx, 5);
    expect(r).toMatchObject({ imported: 0, rates: 0 });
    expect(await loadTransactions(ctx)).toHaveLength(21);
  });

  it('step 6 confirms the open decision so the calculation can run', async () => {
    const r = await prepareTrainingStep(ctx, 6);
    expect(r).toMatchObject({ confirmed: 1, pending: 0 });
    expect((await loadTransactions(ctx)).filter((l) => l.tx.reviewStatus === 'needs_review')).toHaveLength(0);
    const run = await runCalculation(ctx);
    expect(run).toMatchObject({ status: 'complete', issues: [] });
  });

  it('is refused when a source named like a training one holds real data', async () => {
    const b = await registerUser(db, { email: 'real2@example.test', password: 'correct horse battery', name: 'R2', orgName: 'Client 2 SA', orgKind: 'company', canton: 'VD' });
    const c: Ctx = { db, userId: b.userId, orgId: b.orgId, role: 'owner' };
    const sourceId = await createSource(c, { provider: 'kraken', label: 'Kraken', kind: 'exchange' });
    const real = '"txid","refid","time","type","subtype","aclass","asset","wallet","amount","fee","balance"\n"LREAL1","QREAL1","2025-02-01 09:00:00","deposit","","currency","ZCHF","spot / main","500.0000","0.0000","500.0000"\n';
    await importFile(c, { sourceId, fileName: 'ledgers.csv', content: real });
    await expect(prepareTrainingStep(c, 5)).rejects.toThrow('training_not_test_file');
    expect(await loadTransactions(c)).toHaveLength(1);
  });

  it('is refused in a file that holds other sources', async () => {
    await createSource(realCtx, { provider: 'kraken', label: 'Kraken Pro client', kind: 'exchange' });
    await expect(prepareTrainingStep(realCtx, 5)).rejects.toThrow('training_not_test_file');
    expect(await loadTransactions(realCtx)).toHaveLength(0);
  });
});
