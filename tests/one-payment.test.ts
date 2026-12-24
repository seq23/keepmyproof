// Brief K1, 23 Dec 2026: someone looking for a one-payment vault, or for a cheaper co-parenting app, sees the price in the
// search title and the first lines, and can reach those pages from the home page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadFacts, renderAll } from '../site/build.mjs';
import { SITE } from '../site/config.mjs';

const PRICE = `$${SITE.prices.lifetimeUSD}`;
const { plans, promo } = JSON.parse(readFileSync('site/data/alternative-plans.json', 'utf8'));
// The day the prices were read: an old read leaves the headlines (tests/rival-prices.test.ts), which is not what this file checks.
const { files, pages } = renderAll({ ...loadFacts(), today: '2026-12-23' });
const html = (path: string): string => {
  const page = pages.find((p) => p.path === path);
  assert.ok(page, `${path} is built and in the page list`);
  return files[page.file];
};
const one = (s: string, re: RegExp) => { const m = [...s.matchAll(re)]; assert.equal(m.length, 1, String(re)); return m[0][1]; };
const title = (s: string) => one(s, /<title>([^<]*)<\/title>/g);
const h1 = (s: string) => one(s, /<h1>([^<]*)<\/h1>/g);
const usd = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const PROMO_PAGES = Object.entries(promo as Record<string, any>).filter(([slug, p]) => !slug.startsWith('_') && !p.section).map(([, p]) => p.path as string);

test('a counted rival page puts our one payment in the title, and theirs against it in the headline', () => {
  const counted = Object.entries(plans as Record<string, any>).filter(([, p]) => p.counted);
  assert.ok(['talkingparents', 'appclose'].every((slug) => counted.some(([s]) => s === slug)), 'TalkingParents and AppClose are counted');
  for (const [slug, p] of counted) {
    const page = html(`/alternatives/${slug}`);
    // The price is read by someone on a phone, so it sits in the part of the title a phone still shows.
    const at = title(page).indexOf(`${PRICE} once`);
    assert.ok(at >= 0 && at < 55, `${slug}: ${title(page)}`);
    assert.ok(h1(page).includes(`${PRICE} once`) && h1(page).includes(usd(p.counted.usd)), `${slug}: ${h1(page)}`);
  }
});

test('one title each: no two pages compete for the same one', () => {
  const titles = pages.filter((p) => p.index !== false).map((p) => title(files[p.file]));
  assert.deepEqual(titles.filter((t, i) => titles.indexOf(t) !== i), []);
});

test('the home page links the three promo pages, the vault app page and the TalkingParents page, and /vault the three promo pages', () => {
  assert.equal(PROMO_PAGES.length, 3);
  for (const path of [...PROMO_PAGES, '/private-photo-vault-app', '/alternatives/talkingparents']) {
    assert.ok(html('/').includes(`href="${path}"`), `home links ${path}`);
    assert.ok(html(path).includes('<h1>'), `${path} opens a page`);
  }
  for (const path of PROMO_PAGES) assert.ok(html('/vault').includes(`href="${path}"`), `/vault links ${path}`);
});

test('the vault app page says the price first, and does not sell Face ID on an iPhone app Apple has not approved', () => {
  assert.equal(SITE.stores.appStore, null, 'once Apple approves, this test is rewritten with the approved lines');
  for (const path of ['/private-photo-vault-app', '/es/app-boveda-privada-de-fotos']) {
    const page = html(path), at = title(page).indexOf(PRICE);
    assert.ok(at >= 0 && at < 55, title(page));
    const first = page.split('</h1>')[1];
    assert.match(first, /^<p class="offer">/, `${path}: the price line is the first line`);
    assert.ok(first.slice(0, first.indexOf('</p>')).includes(PRICE), `${path}: with the price`);
    const lines = page.match(/<(p|li)\b[^>]*>[\s\S]*?<\/\1>/g) ?? [];
    const faceId = lines.filter((x) => x.includes('Face ID'));
    assert.ok(faceId.length, `${path}: Face ID is still mentioned`);
    for (const line of faceId) assert.match(line, /coming to iPhone|Próximamente en iPhone|llegará próximamente al iPhone/i, `${path}: ${line}`);
  }
});
