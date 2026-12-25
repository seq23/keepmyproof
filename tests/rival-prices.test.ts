// Brief K1, 23 Dec 2026: an old rival price warns, then leaves the headlines by itself. Main never goes red because
// days passed; it does when there is nothing to check, a read has no real date, or an old figure still reaches a headline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_AGE_DAYS, WARN_DAYS, headline, rivalPriceReport, rivalPriceRows } from '../site/lib/rival-prices.mjs';
import { TENANT_LANDINGS } from '../site/landings-tenant.mjs';
import { loadFacts, renderAll } from '../site/build.mjs';
import { PROMO } from '../site/copy.mjs';
import { SITE } from '../site/config.mjs';

const TODAY = '2027-03-10';
const day = (ago: number, from = TODAY) => new Date(Date.parse(from) - ago * 86_400_000).toISOString().slice(0, 10);
const PLACES = ['compare claim', 'plan', 'promo', 'promo official', 'promo row', 'promo versus', 'guide'] as const;
const page = (head: string) => `<title>${head}</title><h1>KeepMyProof: $39.99 once</h1><p class="definition answer" data-promo-lead><strong>Free.</strong></p><p>They charge $99.</p>`;
const ours = ['39.99'];
/** One dated read of every kind, all read today except the one named. */
const sources = (place?: (typeof PLACES)[number], read?: string) => {
  const on = (p: (typeof PLACES)[number]) => (p === place ? read : day(0));
  return {
    compare: { apps: [{ slug: 'a', claims: [{ topic: 'price', read: on('compare claim'), url: 'https://a.example/c' }, { topic: 'privacy', read: day(900) }] }] },
    plans: { plans: { a: { checked: on('plan'), url: 'https://a.example/plan', counted: { usd: 99 } } }, promo: { _about: 'x', a: { path: '/a-promo', checked: on('promo'), official: [{ read: on('promo official'), url: 'https://a.example/o' }], rows: [{ them: { read: on('promo row'), url: 'https://a.example/r' } }], versus: { read: on('promo versus'), url: 'https://a.example/v' } } } },
    landings: [{ id: 'g', rivalsRead: on('guide'), rivalsFrom: ['https://a.example/g'] }, { id: 'no-prices' }],
  };
};
const report = (s: object, head = 'our price $39.99') => rivalPriceReport(s, { today: TODAY, page: () => page(head), ourPrices: ours });

test('a read warns from day 45, naming the row and its page, and age alone never fails', () => {
  assert.deepEqual([WARN_DAYS, MAX_AGE_DAYS], [45, 60]);
  assert.deepEqual(report(sources()), { errors: [], warnings: [] });
  for (const place of PLACES) {
    assert.deepEqual(report(sources(place, day(44))), { errors: [], warnings: [] }, `${place} at 44 days`);
    for (const age of [45, 61, 400]) {
      const r = report(sources(place, day(age)));
      assert.deepEqual(r.errors, [], `${place} at ${age} days`);
      assert.equal(r.warnings.length, 1, `${place} at ${age} days`);
      assert.match(r.warnings[0], new RegExp(`read ${day(age)}, ${age} days ago; re-read https://a\\.example/`), place);
    }
  }
});

test('an old price that still reaches a headline fails, from day 61 and not before', () => {
  for (const [place, at] of [['plan', 'alternative-plans.json plans.a'], ['promo versus', 'alternative-plans.json promo.a']] as const) {
    assert.deepEqual(report(sources(place, day(60)), 'vs $99 a year').errors, [], `${place} at 60 days`);
    const { errors } = report(sources(place, day(61)), 'vs $99 a year');
    assert.ok(errors.length && errors.every((e) => e.includes('$99') && e.includes(at)), `${place} at 61 days: ${errors}`);
  }
  // A read that backs no headline figure does not look at one.
  assert.deepEqual(report(sources('guide', day(61)), 'vs $99 a year').errors, []);
  // Nothing built where the headline should be is not a pass.
  assert.equal(rivalPriceReport(sources('promo versus', day(61)), { today: TODAY, page: () => undefined, ourPrices: ours }).errors.length, 1);
});

test('a read with no date, a broken date or a date still to come fails', () => {
  for (const read of [undefined, '', 'last week', '2026-13-40', day(-2)]) {
    assert.equal(report(sources('guide', read)).errors.length, 1, String(read));
  }
  // Tomorrow is a time zone, not a mistake.
  assert.deepEqual(report(sources('guide', day(-1))).errors, []);
});

test('nothing to check is a failure, for the whole list and for any one of its sources', () => {
  assert.equal(report({}).errors.length, 4);
  const full = sources();
  assert.equal(report({ ...full, compare: { apps: [] } }).errors.length, 1);
  assert.equal(report({ ...full, plans: { ...full.plans, plans: {} } }).errors.length, 1);
  assert.equal(report({ ...full, plans: { ...full.plans, promo: {} } }).errors.length, 1);
  assert.equal(report({ ...full, landings: [] }).errors.length, 1);
});

test('61 days on, the real site still builds, its headlines carry no rival price, and the warnings print', () => {
  const data = (f: string) => JSON.parse(readFileSync(new URL(`../site/data/${f}`, import.meta.url), 'utf8'));
  const real = { compare: data('compare.json'), plans: data('alternative-plans.json'), landings: TENANT_LANDINGS };
  const headed = Object.values(rivalPriceRows(real)).flat().filter((r) => r.pages);
  assert.ok(headed.length >= 7, `only ${headed.length} reads back a headline`);
  // 61 days after the newest of those reads, so every one of them is past its limit.
  const later = day(-(MAX_AGE_DAYS + 1), headed.map((r) => r.read).sort().at(-1));
  const theirs = (on: string) => {
    const { files, pages } = renderAll({ ...loadFacts(), today: on });
    const built = new Map(pages.map((p: any) => [p.path, files[p.file]]));
    const figures = (path: string) => (headline(String(built.get(path) ?? assert.fail(`${path} not built`))).match(/\$\d+(?:\.\d\d)?/g) ?? []).filter((x) => x !== `$${SITE.prices.lifetimeUSD}`);
    const report = rivalPriceReport(real, { today: on, page: (path: string) => String(built.get(path)), ourPrices: Object.values(SITE.prices) });
    return { figures, report, built };
  };
  // On the day a price was read, its headlines name it. The days come from the data, never from the clock.
  for (const on of new Set(headed.map((r) => r.read!))) {
    const fresh = theirs(on);
    for (const path of headed.filter((r) => r.read === on).flatMap((r) => r.pages!)) assert.ok(fresh.figures(path).length, `${path}: a price read ${on} is named that day`);
  }
  const then = theirs(later);
  for (const path of headed.flatMap((r) => r.pages!)) assert.deepEqual(then.figures(path), [], `${path} on ${later}`);
  assert.deepEqual(then.report.errors, []);
  for (const r of headed) assert.ok(then.report.warnings.some((w) => w.startsWith(`${r.at}:`) && w.includes(r.url!)), `no warning for ${r.at}`);
  // The price lines lower down stay, each with the day it was read.
  const verdict = String(then.built.get('/keepsafe-promo-code')).match(/data-verdict>([^<]*)</)?.[1] ?? '';
  assert.ok(verdict.includes(`$${real.plans.promo.keepsafe.versus.plans[0].usd}`), verdict);
  assert.ok(verdict.includes(PROMO.en.asOf('').replace(/\.$/, '')), verdict);
});
