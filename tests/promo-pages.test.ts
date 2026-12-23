// "<app> promo code" pages (site/build.mjs promoPages, copy PROMO, data alternative-plans.json `promo`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE } from '../site/config.mjs';
import { renderAll } from '../site/build.mjs';
import { storeLine } from '../site/lib/stores.mjs';
import { fixture } from './site-fixture';

const DATA = JSON.parse(readFileSync(new URL('../site/data/alternative-plans.json', import.meta.url), 'utf8'));
const PROMO = Object.entries(DATA.promo).filter(([k, v]: any) => !k.startsWith('_') && !v.section) as [string, any][];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const PLAY = 'https://play.google.com/store/apps/details?id=com.keepmyproof.app';
const IPHONE = 'https://apps.apple.com/us/app/keepmyproof/id6834891698';
const withStores = <T>(appStore: string | null, googlePlay: string | null, fn: () => T): T => {
  const saved = { ...SITE.stores };
  try { (SITE.stores as any).appStore = appStore; (SITE.stores as any).googlePlay = googlePlay; return fn(); } finally { Object.assign(SITE.stores, saved); }
};
const r = withStores(null, PLAY, () => renderAll(fixture()));
const file = (path: string) => r.files[`${path.slice(1)}.html`] as string;
const text = (h: string) => h.replace(/<style>.*?<\/style>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const main = (h: string) => text(h.slice(h.indexOf('<h1'), h.indexOf('</main>'))).trim();

test('the three promo pages exist, the H1 sells our offer, and the title keeps the search words', () => {
  assert.deepEqual(PROMO.map(([k]) => k).sort(), ['keepsafe', 'ourfamilywizard', 'vaultaire']);
  const price = SITE.prices.lifetimeUSD, free = SITE.freeItems;
  for (const [, p] of PROMO) {
    const h = file(p.path);
    assert.ok(h, `${p.path} built`);
    const h1 = text(h.slice(h.indexOf('<h1'), h.indexOf('</h1>'))).trim();
    assert.ok(h1.startsWith(p.hook) && h1.includes(`KeepMyProof: free for ${free} items`) && h1.includes(`then $${price} once.`), `${p.path} H1 is one rival fact, then our offer: ${h1}`);
    const sourced = [...p.official, ...p.rows.map((y: any) => y.them)].map((x: any) => x.text).join(' ');
    for (const fig of p.hook.match(/\$[\d.,]+\d/g) ?? []) assert.ok(sourced.includes(fig), `${p.path} H1 figure ${fig} is in the page's dated, linked sources`);
    assert.ok(/\$\d/.test(p.hook), `${p.path} H1 carries a number`);
    assert.match(main(h), /^.{0,200}Free up to \d+ items\. No code needed\./, `${p.path} offer is the first line after the H1`);
    assert.match(h.match(/<title>(.*?)<\/title>/)![1], new RegExp(`^${p.name} promo code\\? Skip it`), `${p.path} title keeps the search words`);
  }
});

test('one small-print line carries "not their code" and "not affiliated", in the first screen after the Play button', () => {
  for (const [, p] of PROMO) {
    const h = file(p.path), m = main(h);
    assert.equal((h.match(/data-affil/g) ?? []).length, 1, `${p.path} exactly one disclosure line (merged, not two)`);
    assert.match(h, /<p class="sub fine" data-affil>/, `${p.path} small class`);
    const small = h.match(/<p class="sub fine" data-affil>(.*?)<\/p>/)![1];
    assert.ok(small.includes(`${p.name} code: we don&#39;t sell ${p.name} codes`) || small.includes(`${p.name} code: we don't sell ${p.name} codes`), `${p.path} says not their code`);
    assert.ok(small.includes(`not affiliated with or endorsed by ${p.name}`), `${p.path} says not affiliated`);
    const affil = m.indexOf('not affiliated with or endorsed by'), offer = m.indexOf(`Free up to ${SITE.freeItems} items. No code needed.`), btn = m.indexOf('Open in Google Play');
    assert.ok(offer >= 0 && offer < btn && btn < affil, `${p.path} order: offer, Play button, small line`);
    assert.ok(affil < 900, `${p.path} small line is in the first screen (${affil} chars in)`);
    assert.match(h, /\.fine\{font-size:12px/, `${p.path} the fine class is styled small`);
    assert.ok(file(p.path).includes(`href="${PLAY}"`), `${p.path} reaches Google Play in one tap`);
  }
});

test('every rival fact has an https source and an ISO read date, shown on the page', () => {
  for (const [slug, p] of Object.entries(DATA.promo) as [string, any][]) {
    if (slug.startsWith('_')) continue;
    assert.ok(p.official.length > 0, `${slug} has sourced lines`);
    for (const x of [...p.official, ...(p.rows ?? []).map((y: any) => y.them)]) {
      assert.match(x.url, /^https:\/\//, `${slug} source url`);
      assert.match(x.read, ISO, `${slug} read date`);
      assert.ok(x.text.length > 10, `${slug} says something`);
    }
    if (p.section) continue;
    const h = file(p.path);
    const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
    for (const x of p.official) assert.ok(h.includes(`href="${x.url.replace(/&/g, '&amp;')}"`) && h.includes(`Source, read ${day(x.read)}`), `${p.path} links ${x.url}`);
    assert.equal((h.match(/class="cmp"/g) ?? []).length, p.rows.length, `${p.path} one card per row`);
  }
});

test('KeepMyProof prices and the free limit on the promo pages come from site/config.mjs', () => {
  const saved = { prices: { ...SITE.prices }, free: SITE.freeItems };
  try {
    Object.assign(SITE.prices, { lifetimeUSD: '22.22' }); (SITE as any).freeItems = 7;
    const x = withStores(null, PLAY, () => renderAll(fixture()));
    for (const [, p] of PROMO) {
      const m = text(x.files[`${p.path.slice(1)}.html`]);
      assert.match(m, /Free up to 7 items\. No code needed\./, `${p.path} limit from config`);
      assert.match(m, /\$22\.22 once, for life/, `${p.path} price from config`);
      assert.doesNotMatch(m.replace(/\$39\.99 once/g, ''), /\b25 items|Plus is \$39\.99/, `${p.path} no typed KeepMyProof price or limit`);
    }
  } finally { Object.assign(SITE.prices, saved.prices); (SITE as any).freeItems = saved.free; }
});

test('the promo pages are in the core sitemap, llms.txt and llms-full.txt, English only', () => {
  const sm = r.files['sitemap-core.xml'];
  for (const [slug, p] of PROMO) {
    const u = `${SITE.origin}${p.path}`;
    assert.ok(sm.includes(`<loc>${u}</loc>`), `${p.path} in sitemap`);
    assert.ok(r.files['llms.txt'].includes(`(${u})`), `${p.path} in llms.txt`);
    assert.ok(r.files['llms-full.txt'].includes(`- URL: ${u}\n`), `${p.path} in llms-full.txt`);
    assert.ok(!file(p.path).includes('rel="alternate" hreflang="es"'), `${slug} has no Spanish twin`);
  }
});

test('both lifetime prices are on the Vaultaire page, with the day theirs was read', () => {
  const m = text(file(DATA.promo.vaultaire.path));
  assert.match(m, /\$39\.99 once, for life/, 'our price');
  assert.match(m, /Pro Lifetime at \$59\.99/, 'their price');
  assert.match(m, /Source, read December 22, 2026/);
  assert.match(m, /From Vaultaire's own pages, read on December 22, 2026/);
  assert.doesNotMatch(m, /read December 19|own words, read/, 'every row under that note was read that day, and the price line is our summary');
  assert.match(file(DATA.promo.vaultaire.path), /"datePublished":"2026-12-19"/, 're-reading a source never moves the day the page was published');
  assert.doesNotMatch(m, /Pro Lifetime (at )?\$39\.99/, 'their old price is gone');
});

test('the Vaultaire page never implies KeepMyProof is on iPhone today', () => {
  const p = DATA.promo.vaultaire, h = file(p.path), m = text(h);
  assert.ok(!h.includes('apps.apple.com/us/app/keepmyproof') && !/class="btn" href="https:\/\/apps\.apple/.test(h), 'no App Store button for us');
  assert.ok(m.includes(storeLine('en')), 'the honest store line is on the page');
  assert.match(m, /Looking on an iPhone\? Vaultaire is on the App Store today\. KeepMyProof is coming soon to the App Store/);
  const both = withStores(IPHONE, PLAY, () => renderAll(fixture()));
  const mb = text(both.files[`${p.path.slice(1)}.html`]);
  assert.doesNotMatch(mb, /coming soon|Looking on an iPhone/i, 'once the App Store is live the soon lines go');
});

test('no promo page offers or invents a discount code, and none carries Coupon or Review schema', () => {
  for (const [, p] of PROMO) {
    const h = file(p.path);
    assert.doesNotMatch(main(h), /\buse code\b|\bcoupon code\b|\bpromo code:|\b\d+% off\b/i, p.path);
    assert.doesNotMatch(h, /"@type":"(Coupon|Review|AggregateRating)"/, p.path);
  }
});

test('the TalkingParents trial line names Enhanced and Ultimate, and the page carries its promo section', () => {
  const h = text(r.files['alternatives/talkingparents.html']);
  assert.match(h, /30-day free trial is listed on the Enhanced and Ultimate plans, not on Essentials/);
  assert.doesNotMatch(h, /with a 30-day free trial\./, 'the old line that gave the trial to every plan is gone');
  assert.match(h, /Paying less for TalkingParents/);
  assert.match(h, /fee waivers and discounts to co-parents facing financial hardship/);
  const es = text(r.files['es/alternativas/talkingparents.html']);
  assert.match(es, /Enhanced y Ultimate, no en Essentials/, 'the Spanish page says the same');
});

test('the co-parent page answers the buyer: fee waiver, what it keeps, the free limit, no court promises', () => {
  const m = main(file(DATA.promo.ourfamilywizard.path));
  for (const re of [/free or discounted subscriptions to parents in financial need/, /What KeepMyProof keeps/, /fingerprint/, /What KeepMyProof does not do/, /does not message, call or schedule with the other parent/, /If a court order or your lawyer names OurFamilyWizard, use OurFamilyWizard/]) assert.match(m, re);
  assert.doesNotMatch(m, /\b(best|proves?|admissible|court-ready|win your case)\b/i);
});
