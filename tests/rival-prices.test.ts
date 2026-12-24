// Brief K1, 23 Dec 2026: a rival price older than 60 days fails the build, and so does a list with no prices in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_AGE_DAYS, rivalPriceProblems } from '../site/lib/rival-prices.mjs';

const NOW = Date.parse('2027-03-10T18:00:00Z');
const day = (ago: number) => new Date(NOW - ago * 86_400_000).toISOString().slice(0, 10);
const PLACES = ['compare claim', 'plan', 'promo', 'promo official', 'promo row', 'promo versus', 'guide'] as const;
/** One dated read of every kind, all read today except the one named. */
const sources = (place?: (typeof PLACES)[number], read?: string) => {
  const on = (p: (typeof PLACES)[number]) => (p === place ? read : day(0));
  return {
    compare: { apps: [{ slug: 'a', claims: [{ topic: 'price', read: on('compare claim') }, { topic: 'privacy', read: day(900) }] }] },
    plans: { plans: { a: { checked: on('plan') } }, promo: { _about: 'x', a: { checked: on('promo'), official: [{ read: on('promo official') }], rows: [{ them: { read: on('promo row') } }], versus: { read: on('promo versus') } } } },
    landings: [{ id: 'g', rivalsRead: on('guide') }, { id: 'no-prices' }],
  };
};

test('a price read 60 days ago passes and one read 61 days ago fails, wherever it is kept', () => {
  assert.equal(MAX_AGE_DAYS, 60);
  assert.deepEqual(rivalPriceProblems(sources(), NOW), []);
  for (const place of PLACES) {
    assert.deepEqual(rivalPriceProblems(sources(place, day(60)), NOW), [], `${place} at 60 days`);
    assert.equal(rivalPriceProblems(sources(place, day(61)), NOW).length, 1, `${place} at 61 days`);
  }
});

test('a read with no date, a broken date or a date still to come is not a fresh one', () => {
  for (const read of [undefined, '', 'last week', '2026-13-40', day(-1)]) {
    assert.equal(rivalPriceProblems(sources('plan', read), NOW).length, 1, String(read));
  }
});

test('nothing to check is a failure, for the whole list and for any one of its sources', () => {
  assert.equal(rivalPriceProblems({}, NOW).length, 4);
  const full = sources();
  assert.equal(rivalPriceProblems({ ...full, compare: { apps: [] } }, NOW).length, 1);
  assert.equal(rivalPriceProblems({ ...full, plans: { ...full.plans, plans: {} } }, NOW).length, 1);
  assert.equal(rivalPriceProblems({ ...full, plans: { ...full.plans, promo: {} } }, NOW).length, 1);
  assert.equal(rivalPriceProblems({ ...full, landings: [] }, NOW).length, 1);
});
