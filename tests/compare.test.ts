// "KeepMyProof vs <app>" pages, the iPhone-launch hold on them, and llms-full.txt (site/build.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE } from '../site/config.mjs';
import { renderAll, compareRows, compareSlug } from '../site/build.mjs';
import { mentions, readAll } from '../scripts/read-compare-listings.mjs';
import { fixture } from './site-fixture';
import { softMin } from '../scripts/lib/soft-limit.mjs';

const DATA = JSON.parse(readFileSync(new URL('../site/data/compare.json', import.meta.url), 'utf8'));
const IPHONE = 'https://apps.apple.com/us/app/keepmyproof/id6834891698';
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const PLAY = 'https://play.google.com/store/apps/details?id=com.keepmyproof.app';
const withStores = <T>(appStore: string | null, fn: () => T, googlePlay: string | null = PLAY): T => {
  const saved = { ...SITE.stores };
  try { (SITE.stores as any).appStore = appStore; (SITE.stores as any).googlePlay = googlePlay; return fn(); } finally { Object.assign(SITE.stores, saved); }
};
// No store live: the pages stay out. Google Play live, App Store still to come (the truth since her ruling of 19 Dec 2026): the pages publish.
const held = withStores(null, () => renderAll(fixture()), null);
const live = withStores(null, () => renderAll(fixture()));
const liveBoth = withStores(IPHONE, () => renderAll(fixture()));
const cmpFiles = (files: Record<string, string>) => Object.keys(files).filter((f) => f.startsWith('compare/'));

test('with no store live no comparison page is in any built file, sitemap, llms.txt or llms-full.txt', () => {
  assert.equal(cmpFiles(held.files).length, 0, 'no compare/ file in dist');
  assert.equal(held.pages.filter((p: any) => p.group === 'compare').length, 0, 'no compare page in the page list');
  for (const [f, s] of Object.entries(held.files)) {
    assert.ok(!s.includes('/compare/'), `${f} links no comparison page`);
    for (const a of DATA.apps) assert.ok(!s.includes(compareSlug(a)), `${f} names no ${a.slug} comparison`);
  }
  assert.ok(!('sitemap-compare.xml' in held.files), 'no compare sitemap');
});

test('with Google Play live every comparison page and the index are in dist, the sitemap, llms.txt and llms-full.txt', () => {
  const paths = [...DATA.apps.map((a: any) => `/compare/${compareSlug(a)}/`), '/compare/'];
  assert.equal(cmpFiles(live.files).length, paths.length);
  const sm = live.files['sitemap-compare.xml'];
  assert.ok(live.files['sitemap.xml'].includes('sitemap-compare.xml'), 'sitemap index lists the compare sitemap');
  for (const p of paths) {
    const u = `${SITE.origin}${p}`;
    assert.ok(live.files[`${p.slice(1)}index.html`], `${p} built`);
    assert.ok(sm.includes(`<loc>${u}</loc>`), `${p} in the sitemap`);
    assert.ok(live.files['llms.txt'].includes(`(${u})`), `${p} in llms.txt`);
    assert.ok(live.files['llms-full.txt'].includes(`- URL: ${u}\n`), `${p} in llms-full.txt`);
  }
});

test('every competitor claim has its own page and read date, and every page shows a source and date on every row', () => {
  assert.equal(DATA.apps.length, 17);
  for (const a of DATA.apps) {
    assert.match(a.listing?.url ?? '', /^https:\/\//, `${a.slug} listing url`);
    assert.match(a.listing?.read ?? '', ISO, `${a.slug} listing read date`);
    assert.ok(a.claims.some((c: any) => c.topic === 'hides'), `${a.slug} says what it hides`);
    for (const c of a.claims) { assert.match(c.url, /^https:\/\//, `${a.slug} ${c.topic} url`); assert.match(c.read, ISO, `${a.slug} ${c.topic} date`); }
    const html = live.files[`compare/${compareSlug(a)}/index.html`];
    const rows = html.match(/<div class="cmp"[\s\S]*?<\/div>/g) ?? [];
    assert.ok(rows.length > 0, `${a.slug} has a table`);
    softMin(rows.length, 3, `${a.slug} compare rows`);
    for (const r of rows) assert.match(r, /<a href="https:\/\/[^"]+" rel="noopener nofollow">Source, read [A-Z][a-z]+ \d{1,2}, \d{4}<\/a>/, `${a.slug} row has a dated source`);
    assert.match(html, /data-row="hides"/, `${a.slug} leads with hiding photos and documents`);
    assert.ok(html.indexOf('data-row="hides"') < html.indexOf('data-row="fingerprint"'), `${a.slug} hides row first`);
    assert.match(html, /belong to their owners/, `${a.slug} owners line`);
    assert.doesNotMatch(html, /<img[^>]+(vaultaire|keepsafe|logo-(?!dark))/i, `${a.slug} shows no competitor logo`);
  }
});

test('KeepMyProof prices and the free limit on comparison pages come from site/config.mjs', () => {
  const saved = { prices: { ...SITE.prices }, free: SITE.freeItems };
  try {
    Object.assign(SITE.prices, { lifetimeUSD: '22.22' }); (SITE as any).freeItems = 7;
    const r = withStores(IPHONE, () => renderAll(fixture()));
    for (const a of DATA.apps) {
      const html = r.files[`compare/${compareSlug(a)}/index.html`];
      const own = /<p data-price>([^<]+)<\/p>/.exec(html)?.[1] ?? '';
      assert.match(own, /\$22\.22 once, for life/, `${a.slug} price from config`);
      assert.match(own, /first 7 items/, `${a.slug} free limit from config`);
      const kmpCells = (html.match(/<span class="who">KeepMyProof:<\/span>[^<]*/g) ?? []).join(' ') + own;
      assert.doesNotMatch(kmpCells, /19\.99|39\.99|\b25 items/, `${a.slug} no typed KeepMyProof price or limit`);
    }
  } finally { Object.assign(SITE.prices, saved.prices); (SITE as any).freeItems = saved.free; }
});

test('a "not mentioned" row appears only where the app\'s own text was read and does not mention it', () => {
  const a = structuredClone(DATA.apps.find((x: any) => x.slug === 'keepsafe'));
  assert.ok(compareRows(a).some((r: any) => r.key === 'checklist'), 'keepsafe listing has no checklist mention');
  a.listing.mentions.checklist = true;
  assert.ok(!compareRows(a).some((r: any) => r.key === 'checklist'), 'a mention drops the row');
  delete a.listing.mentions.fingerprint;
  assert.ok(!compareRows(a).some((r: any) => r.key === 'fingerprint'), 'an unread mention is never "not mentioned"');
  assert.deepEqual(mentions('Store and view PDF files. A checklist for travel.'), { pdf: true, checklist: true, fingerprint: false });
});

test('llms-full.txt holds every published page, read from the page itself', () => {
  for (const r of [held, live]) {
    const full = r.files['llms-full.txt'], pub = r.pages.filter((p: any) => p.index);
    assert.ok(pub.length > 100, 'a real site');
    assert.equal((full.match(/^### /gm) ?? []).length, pub.length, 'one entry per published page');
    for (const p of pub) assert.ok(full.includes(`- URL: ${SITE.origin}${p.path}\n`), `${p.path} in llms-full.txt`);
    assert.ok(!/- Answer: \s*$/m.test(full), 'no empty answer');
  }
  assert.ok(held.files['llms.txt'].includes(`(${SITE.origin}/llms-full.txt)`), 'llms.txt points at llms-full.txt');
});

test('a compared page that refuses a plain read keeps its last reading and date, and is listed to open by hand', async () => {
  const rows: any[] = [
    { slug: 'a', listing: { url: 'https://example.com/a', read: '2026-12-01', mentions: { pdf: true } } },
    { slug: 'b', listing: { url: 'https://example.com/b', read: '2026-12-01', mentions: { pdf: false } } },
    { slug: 'c', sourcePage: 'https://example.com/c' },
  ];
  const got = await readAll(rows, { today: '2026-12-24', pause: 0, read: async (row: any) => {
    if (row.slug !== 'b') throw Error('HTTP 403');
    return { label: 'help-page', app: 'B', owner: 'B', url: 'https://example.com/b', text: 'Makes a PDF' };
  } } as any);
  assert.deepEqual(rows[0].listing, { url: 'https://example.com/a', read: '2026-12-01', mentions: { pdf: true } });
  assert.equal(rows[1].listing.read, '2026-12-24');
  assert.equal(rows[1].listing.mentions.pdf, true);
  assert.deepEqual(got.hand, ['- https://example.com/a (HTTP 403; last read 2026-12-01)', '- https://example.com/c (HTTP 403; never read)']);
  assert.deepEqual(got.never, ['c']);
});
