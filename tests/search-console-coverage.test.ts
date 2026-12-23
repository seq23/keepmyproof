// The Search Console job must keep watching pages that left the sitemap, or nobody sees whether Google dropped them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverageQueue, coverageCounts, isGone, refreshCoverage } from '../scripts/lib/coverage.mjs';

const rec = (state: string, inspected_at: string) => ({ state, inspected_at });
const known = () => ({ '/in-old': rec('indexed', '2026-01-01'), '/in-new': rec('indexed', '2026-03-01'), '/hid-new': rec('indexed', '2026-02-02'), '/hid-old': rec('dropped', '2026-01-02') });
const sitemap = ['/in-new', '/in-old', '/never'];

test('hidden pages keep their record and get their own share of every run', () => {
  const k = known();
  assert.deepEqual(coverageQueue(k, sitemap, 2), ['/never', '/in-old', '/hid-old', '/hid-new']);
  assert.deepEqual(k, known(), 'no record is removed');
  assert.deepEqual(coverageQueue(k, sitemap, 1), ['/never', '/hid-old'], 'sitemap pages cannot crowd hidden ones out');
});

test('hidden pages are counted apart from sitemap pages', () => {
  assert.deepEqual(coverageCounts(known(), sitemap), { inspected: 2, states: { indexed: 2 }, hidden: { inspected: 2, states: { indexed: 1, dropped: 1 } } });
});

test('only a removed or redirected page is gone; a live page, an error or no answer is not', () => {
  assert.deepEqual([404, 410, 301, 308].map(isGone), [true, true, true, true]);
  assert.deepEqual([200, 500, 429, undefined].map((s) => isGone(s as number)), [false, false, false, false]);
});

test('a run re-checks a live hidden page in its own group, and forgets only a removed one', async () => {
  const k: Record<string, any> = known();
  const n = await refreshCoverage({ known: k, sitemap, perGroup: 10, parallel: 2, deadline: Date.now() + 60000, now: '2026-12-23',
    liveStatus: async (u: string) => (u === '/hid-old' ? 404 : 200), inspect: async (u: string) => (u === '/in-old' ? null : { coverageState: "Excluded by 'noindex' tag" }) });
  assert.deepEqual(n, { asked: 5, done: 3, failed: 1, skipped: 0, gone: 1 });
  assert.equal(k['/hid-new'].group, 'hidden');
  assert.equal(k['/hid-new'].inspected_at, '2026-12-23');
  assert.equal(k['/never'].group, undefined);
  assert.equal(k['/in-old'].inspected_at, '2026-01-01', 'a failed check keeps the old record');
  assert.ok(!('/hid-old' in k));
});

test('a hidden page outside this run\'s share, or with a failed check, keeps its last record', async () => {
  const k: Record<string, any> = known();
  await refreshCoverage({ known: k, sitemap, perGroup: 1, parallel: 1, deadline: Date.now() + 60000, now: '2026-12-23', liveStatus: async () => undefined, inspect: async () => null });
  assert.deepEqual(k, known());
});
