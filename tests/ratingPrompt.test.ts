// Native 1-tap store rating prompt (src/core/ratingPrompt.ts): triggers, caps, and failure paths.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  askForRating,
  MIN_ITEMS_FOR_REVIEW,
  parseRatingRecord,
  REVIEW_COOLDOWN_MS,
  type RatingStore,
  type ReviewSheet,
} from '../src/core/ratingPrompt';

function memStore(initial: string | null = null): RatingStore & { value: string | null } {
  const s = {
    value: initial,
    async read() { return s.value; },
    async write(v: string) { s.value = v; },
  };
  return s;
}

function fakeSheet(opts: { available?: boolean; throwAvailable?: boolean; throwRequest?: boolean } = {}): ReviewSheet & { calls: string[] } {
  const { available = true, throwAvailable = false, throwRequest = false } = opts;
  const calls: string[] = [];
  return {
    calls,
    async isAvailableAsync() {
      calls.push('check');
      if (throwAvailable) throw Error('availability broke');
      return available;
    },
    async requestReview() {
      calls.push('review');
      if (throwRequest) throw Error('sheet broke');
    },
  };
}

const day0 = new Date('2026-12-08T12:00:00Z');
const later = (ms: number) => new Date(day0.getTime() + ms);

test('fewer than 3 saved items does not prompt or touch the review sheet', async () => {
  const store = memStore();
  const sheet = fakeSheet();
  for (let count = 0; count < MIN_ITEMS_FOR_REVIEW; count++) {
    assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'save', itemCount: count }, day0), 'not-ready');
  }
  assert.deepEqual(sheet.calls, []);
  assert.equal(store.value, null);
});

test('3 or more saved items prompts once, and a second win does not re-prompt', async () => {
  const store = memStore();
  const sheet = fakeSheet();
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'save', itemCount: 3 }, day0), 'asked');
  assert.deepEqual(sheet.calls, ['check', 'review']);
  // Subsequent save or PDF export does not re-prompt.
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'save', itemCount: 4 }, later(60_000)), 'already-asked');
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'pdf' }, later(120_000)), 'already-asked');
  assert.deepEqual(sheet.calls, ['check', 'review']);
});

test('first PDF export prompts once even with fewer than 3 items, and a second win does not re-prompt', async () => {
  const store = memStore();
  const sheet = fakeSheet();
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'pdf' }, day0), 'asked');
  assert.deepEqual(sheet.calls, ['check', 'review']);
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'pdf' }, later(60_000)), 'already-asked');
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'save', itemCount: 5 }, later(120_000)), 'already-asked');
  assert.deepEqual(sheet.calls, ['check', 'review']);
});

test('respects both once-per-version and 90-day cooldown caps', async () => {
  const store = memStore();
  const sheet = fakeSheet();
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'pdf' }, day0), 'asked');
  // Same version after 90+ days: still blocked (once per version).
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'pdf' }, later(REVIEW_COOLDOWN_MS + 1000)), 'already-asked');
  // New version within 90 days: still blocked (once per 90 days).
  assert.equal(await askForRating({ store, sheet, version: '1.0.2' }, { kind: 'pdf' }, later(REVIEW_COOLDOWN_MS - 1)), 'already-asked');
  // New version after 90+ days: allowed once more.
  assert.equal(await askForRating({ store, sheet, version: '1.0.2' }, { kind: 'pdf' }, later(REVIEW_COOLDOWN_MS)), 'asked');
  assert.equal(await askForRating({ store, sheet, version: '1.0.2' }, { kind: 'save', itemCount: 10 }, later(REVIEW_COOLDOWN_MS + 1000)), 'already-asked');
  assert.deepEqual(sheet.calls, ['check', 'review', 'check', 'review']);
});

test('unavailable review sheet fails silently and does not burn the ask', async () => {
  const store = memStore();
  const sheet = fakeSheet({ available: false });
  assert.equal(await askForRating({ store, sheet, version: '1.0.1' }, { kind: 'save', itemCount: 3 }, day0), 'unavailable');
  assert.deepEqual(sheet.calls, ['check']);
  assert.equal(store.value, null);
  // Once available later, it can still prompt.
  const ok = fakeSheet({ available: true });
  assert.equal(await askForRating({ store, sheet: ok, version: '1.0.1' }, { kind: 'save', itemCount: 3 }, later(1000)), 'asked');
  assert.deepEqual(ok.calls, ['check', 'review']);
});

test('throwing review sheet or broken storage fails silently and never throws', async () => {
  const store1 = memStore();
  const s1 = fakeSheet({ throwAvailable: true });
  assert.equal(await askForRating({ store: store1, sheet: s1, version: '1.0.1' }, { kind: 'pdf' }, day0), 'failed');
  assert.equal(store1.value, null);

  const store2 = memStore();
  const s2 = fakeSheet({ throwRequest: true });
  assert.equal(await askForRating({ store: store2, sheet: s2, version: '1.0.1' }, { kind: 'pdf' }, day0), 'failed');
  // Marked asked before opening the sheet, so a mid-sheet throw never prompts again.
  assert.equal(await askForRating({ store: store2, sheet: s2, version: '1.0.1' }, { kind: 'pdf' }, later(1000)), 'already-asked');
  assert.deepEqual(s2.calls, ['check', 'review']);

  const broken: RatingStore = {
    async read() { throw Error('keychain unavailable'); },
    async write() { throw Error('keychain unavailable'); },
  };
  assert.equal(await askForRating({ store: broken, sheet: fakeSheet(), version: '1.0.1' }, { kind: 'pdf' }, day0), 'failed');
});

test('corrupt stored record is ignored safely', () => {
  assert.equal(parseRatingRecord(null), null);
  assert.equal(parseRatingRecord('not-json'), null);
  assert.equal(parseRatingRecord(JSON.stringify({ askedAt: 'bad-date', version: '1.0.1' })), null);
  assert.equal(parseRatingRecord(JSON.stringify({ askedAt: day0.toISOString(), version: '' })), null);
  assert.deepEqual(parseRatingRecord(JSON.stringify({ askedAt: day0.toISOString(), version: '1.0.1' })), {
    askedAt: day0.toISOString(),
    version: '1.0.1',
  });
});

test('wired only after save and PDF export success, never on app open, with no review gating', () => {
  const index = readFileSync(new URL('../app/index.tsx', import.meta.url), 'utf8');
  const calls = [...index.matchAll(/review\.askForRatingAfterWin\([^)]+\)/g)].map(m => m[0]);
  assert.equal(calls.length, 2, `expected exactly 2 rating prompt call sites (save + pdf), found ${calls.length}`);
  assert.ok(calls.some(c => c.includes("kind: 'save'")), 'missing save trigger');
  assert.ok(calls.some(c => c.includes("kind: 'pdf'")), 'missing pdf trigger');

  const wiredFiles = ['src/core/ratingPrompt.ts', 'src/native/review.ts', 'app/index.tsx']
    .map(f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))
    .join('\n');
  assert.doesNotMatch(wiredFiles, /enjoy(ing)? (the )?app|are you happy|rate us 5|5 stars/i);
});
