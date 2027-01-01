// "<app> promo code" pages (site/build.mjs promoPages, copy PROMO, data alternative-plans.json `promo`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE } from '../site/config.mjs';
import { renderAll } from '../site/build.mjs';
import { storeLine } from '../site/lib/stores.mjs';
import { fixture } from './site-fixture';

const DATA = JSON.parse(readFileSync(new URL('../site/data/alternative-plans.json', import.meta.url), 'utf8'));
const COMPARED = JSON.parse(readFileSync(new URL('../site/data/compare.json', import.meta.url), 'utf8')).apps as any[];
const REVIEWED = JSON.parse(readFileSync(new URL('../site/data/alternatives.json', import.meta.url), 'utf8')).apps as any[];
const PROMO = Object.entries(DATA.promo).filter(([k, v]: any) => !k.startsWith('_') && !v.section) as [string, any][];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const PLAY = 'https://play.google.com/store/apps/details?id=com.keepmyproof.app';
const IPHONE = 'https://apps.apple.com/us/app/keepmyproof/id6834891698';
const withStores = <T>(appStore: string | null, googlePlay: string | null, fn: () => T): T => {
  const saved = { ...SITE.stores };
  try { (SITE.stores as any).appStore = appStore; (SITE.stores as any).googlePlay = googlePlay; return fn(); } finally { Object.assign(SITE.stores, saved); }
};
// Built on the day the prices were read, so the headlines under test name them however late this runs.
const input = () => ({ ...fixture(), today: '2026-12-23' });
const r = withStores(null, PLAY, () => renderAll(input()));
const file = (path: string) => r.files[`${path.slice(1)}.html`] as string;
const text = (h: string) => h.replace(/<style>.*?<\/style>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const main = (h: string) => text(h.slice(h.indexOf('<h1'), h.indexOf('</main>'))).trim();

const usd = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
const h1of = (h: string) => text(h.slice(h.indexOf('<h1'), h.indexOf('</h1>'))).trim();

test('each promo page leads with our price against theirs, and the title keeps the words people type', () => {
  assert.deepEqual(PROMO.map(([k]) => k).sort(), ['keepsafe', 'ourfamilywizard', 'vaultaire']);
  const price = SITE.prices.lifetimeUSD;
  const H1: Record<string, string> = {
    vaultaire: `KeepMyProof: $${price} once vs $59.99 for Vaultaire Pro Lifetime`,
    keepsafe: `KeepMyProof: $${price} once vs $23.99 every year for Keepsafe Yearly Premium`,
    ourfamilywizard: `KeepMyProof: $${price} once vs $110 or more every year for OurFamilyWizard`,
  };
  for (const [slug, p] of PROMO) {
    const h = file(p.path);
    assert.ok(h, `${p.path} built`);
    assert.equal(h1of(h), H1[slug]);
    assert.match(main(h), /^.{0,200}Free up to \d+ items\. No code needed\./, `${p.path} offer is the first line after the H1`);
    const title = h.match(/<title>(.*?)<\/title>/)![1];
    assert.ok(title.startsWith(p.name) && /discount code\?/.test(title) && title.includes(`$${price}`), `${p.path} title keeps the search words: ${title}`);
    assert.ok(title.length <= 65, `${p.path} title fits a result`);
    assert.doesNotMatch(h.match(/name="description" content="(.*?)"/)![1], /…/, `${p.path} description is not cut off`);
  }
});

test('every price of theirs in the H1 and table is in that page dated, linked text, read the same day', () => {
  for (const [, p] of PROMO) {
    const quoted = p.official.filter((x: any) => x.url === p.versus.url && x.read === p.versus.read).map((x: any) => x.text).join(' ');
    for (const x of p.versus.plans) assert.ok(quoted.includes(usd(x.usd)), `${p.path} ${usd(x.usd)} is in what we read at ${p.versus.url} on ${p.versus.read}`);
    assert.equal(p.checked, p.versus.read, `${p.path} last checked`);
    const h = file(p.path), note = h.match(/<p class="sub" data-versus-source>(.*?)<\/p>/s)![1];
    assert.ok(note.includes(`href="${p.versus.url}"`) && note.includes(`read ${day(p.versus.read)}`), `${p.path} table carries its source and date`);
    assert.ok(h.includes(`"dateModified":"${p.versus.read}"`), `${p.path} modified date is the read date`);
  }
});

test('the price table and verdict say plainly which is cheaper, including when theirs is cheaper at first', () => {
  const WANT: Record<string, { verdict: string; rows: string[] }> = {
    vaultaire: { verdict: 'For a one-time plan, KeepMyProof costs $20 less than Vaultaire Pro Lifetime. In the first year, Vaultaire Pro Annual costs less ($19.99). By year 3 it adds up to $59.97, more than $39.99 once.',
      rows: ['KeepMyProof Plus, lifetime $39.99 $39.99', 'Vaultaire Pro Lifetime, one time $59.99 $59.99', 'Vaultaire Pro Annual, billed yearly $19.99 $59.97'] },
    keepsafe: { verdict: 'In the first year, Keepsafe Yearly Premium costs less ($23.99). By year 2 it adds up to $47.98, more than $39.99 once.',
      rows: ['KeepMyProof Plus, lifetime $39.99 $39.99', 'Keepsafe Yearly Premium, billed yearly $23.99 $71.97'] },
    ourfamilywizard: { verdict: 'Even one year of OurFamilyWizard&#39;s lowest listed paid plan ($110, for each parent) costs more than $39.99 once.',
      rows: ['KeepMyProof Plus, lifetime $39.99 $39.99', 'OurFamilyWizard&#39;s lowest listed paid plan, billed yearly, for each parent $110 $330'] },
  };
  for (const [slug, p] of PROMO) {
    const h = file(p.path);
    assert.equal(h.match(/<p data-verdict>(.*?)<\/p>/)![1].replace(/'/g, '&#39;'), WANT[slug].verdict.replace(/'/g, '&#39;'), p.path);
    const rows = [...h.match(/<table class="cost">.*?<\/table>/s)![0].matchAll(/<tbody>|<tr>(<th scope="row">.*?)<\/tr>/gs)].filter((m) => m[1]).map((m) => text(m[1]).trim().replace(/'/g, '&#39;'));
    assert.deepEqual(rows, WANT[slug].rows, `${p.path} table rows`);
    assert.ok(h.indexOf('data-verdict') < h.indexOf('class="cmp" data-row'), `${p.path} the cheaper choice comes before the detail`);
  }
  const saved = { ...SITE.prices };
  try {
    Object.assign(SITE.prices, { lifetimeUSD: '200' });
    assert.throws(() => withStores(null, PLAY, () => renderAll(input())), /PROMO_NOT_CHEAPER/, 'a page never claims a saving that is gone');
  } finally { Object.assign(SITE.prices, saved); }
});

test('the discount-code search gets an honest answer: we have none to give, and we do not say none exists', () => {
  for (const [, p] of PROMO) {
    const h = file(p.path), m = main(h).replace(/&#39;/g, "'");
    assert.ok(m.includes(`We have no ${p.name} code or coupon to give you: we don't sell them.`), `${p.path} we have none`);
    assert.ok(m.includes(`We have not checked every place one could appear, so check ${p.name}'s own pages.`), `${p.path} sends them to look`);
    assert.doesNotMatch(m, /there (is|are) no [^.]{0,60}(code|coupon)|(does ?n[o']t|do not|never) (offer|have|issue|give)s? [^.]{0,40}(code|coupon)|no [^.]{0,30}(code|coupon)s? exists?/i, `${p.path} never says they have none`);
    const faq = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1])['@graph'].find((x: any) => x['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 3);
    for (const q of faq.mainEntity) assert.ok(m.includes(q.name.replace(/&#39;/g, "'")) && m.includes(q.acceptedAnswer.text), `${p.path} schema answer is on the page: ${q.name}`);
  }
});

test('pages about the same app link to the promo page, with a true lastmod, and the Spanish pages do not', () => {
  const sm = Object.entries(r.files).filter(([k]) => /^sitemap-.*\.xml$/.test(k)).map(([, v]) => v).join('');
  const lastmod = (path: string) => sm.match(new RegExp(`<loc>${SITE.origin}${path}</loc><lastmod>([^<]+)</lastmod>`))?.[1];
  const from: Record<string, string[]> = {
    vaultaire: ['/compare/keepmyproof-vs-vaultaire/', '/alternatives'],
    keepsafe: ['/alternatives/keepsafe', '/compare/keepmyproof-vs-keepsafe/', '/alternatives'],
    ourfamilywizard: ['/alternatives/ourfamilywizard', '/alternatives'],
  };
  const read = (path: string) => (r.files[path.endsWith('/') ? `${path.slice(1)}index.html` : `${path.slice(1)}.html`] ?? r.files[`${path.slice(1)}/index.html`]) as string;
  for (const [slug, p] of PROMO) {
    assert.equal(lastmod(p.path), p.checked, `${p.path} lastmod`);
    for (const path of from[slug]) {
      assert.ok(read(path).includes(`<p data-promo-link><a href="${p.path}">${p.name} discount code? Compare the price</a></p>`), `${path} links ${p.path}`);
      // A rival's own page also moves when its plan price is read again, or its reviews are counted again.
      // A comparison page moves when the rival's store listing or one of its claims is read again.
      const app = path === `/compare/keepmyproof-vs-${slug}/` ? COMPARED.find((a) => a.slug === slug) : null;
      const counted = path === `/alternatives/${slug}` ? REVIEWED.find((a) => a.slug === slug).measured : '';
      const read2 = path === `/alternatives/${slug}` ? [DATA.plans[slug]?.checked ?? '', counted].sort().at(-1)
        : app ? [app.listing.read, ...app.claims.map((c: any) => c.read)].sort().at(-1) : '';
      // The index headline changed on 23 Dec 2026.
      const moved = path === '/alternatives' ? '2026-12-23' : read2;
      assert.equal(lastmod(path), moved > p.checked ? moved : p.checked, `${path} changed that day`);
    }
  }
  for (const [k, v] of Object.entries(r.files)) if (k.startsWith('es/') && k.endsWith('.html')) assert.ok(!(v as string).includes('data-promo-link'), `${k} has no English-only link`);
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
    assert.ok(file(p.path).includes(`href="${PLAY}&amp;referrer=`), `${p.path} reaches Google Play in one tap`);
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
    for (const x of p.official) assert.ok(h.includes(`href="${x.url.replace(/&/g, '&amp;')}"`) && h.includes(`Source, read ${day(x.read)}`), `${p.path} links ${x.url}`);
    assert.equal((h.match(/class="cmp"/g) ?? []).length, p.rows.length, `${p.path} one card per row`);
  }
});

test('KeepMyProof prices and the free limit on the promo pages come from site/config.mjs', () => {
  const saved = { prices: { ...SITE.prices }, free: SITE.freeItems };
  try {
    Object.assign(SITE.prices, { lifetimeUSD: '22.22' }); (SITE as any).freeItems = 7;
    const x = withStores(null, PLAY, () => renderAll(input()));
    for (const [, p] of PROMO) {
      const m = text(x.files[`${p.path.slice(1)}.html`]);
      assert.match(m, /Free up to 7 items\. No code needed\./, `${p.path} limit from config`);
      assert.match(m, /\$22\.22 once, for life/, `${p.path} price from config`);
      assert.ok(h1of(x.files[`${p.path.slice(1)}.html`]).includes('$22.22 once vs '), `${p.path} H1 price from config`);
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
  assert.match(m, /\$39\.99 once vs \$59\.99/, 'the two prices lead');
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
  const both = withStores(IPHONE, PLAY, () => renderAll(input()));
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

test('each promo page is linked from the English pages its readers are on, and from no page in another language', () => {
  const linking = (path: string) => Object.keys(r.files).filter((f) => f.endsWith('.html') && (r.files[f] as string).includes(`href="${path}"`)).map((f) => f.replace(/\.html$/, ''));
  const WANT: Record<string, string[]> = {
    keepsafe: ['index', 'vault', 'alternatives', 'private-photo-vault-app', 'hide-photos-on-iphone'],
    vaultaire: ['index', 'vault', 'alternatives', 'private-photo-vault-app', 'hide-photos-on-iphone'],
    ourfamilywizard: ['index', 'vault', 'alternatives', 'custody-log'],
  };
  for (const [slug, p] of PROMO) {
    const from = linking(p.path);
    for (const page of WANT[slug]!) assert.ok(from.includes(page), `${p.path} is linked from /${page}; it is linked from ${from.join(', ')}`);
    assert.deepEqual(from.filter((f) => /^(es|zh|ko)(\/|$)/.test(f)), [], `${p.path} is English only`);
  }
});

test('every English page links the three promo pages from its footer; other languages do not', () => {
  const pages = Object.entries(renderAll(fixture()).files).filter(([p, s]) => p.endsWith('.html') && /<footer>/.test(String(s))) as [string, string][];
  const footLinks = (s: string) => PROMO.map(([, p]) => p.path).filter((path) => (/<footer>[\s\S]*<\/footer>/.exec(s)?.[0] ?? '').includes(`href="${path}"`));
  const legal = /^(disclaimer|terms|privacy)\.html$/;
  const isEn = ([p, s]: [string, string]) => /<html lang="en/.test(s) && !legal.test(p);
  const en = pages.filter(isEn), other = pages.filter((x) => !isEn(x));
  assert.ok(en.filter(([p]) => /^questions\/.+\/index\.html$/.test(p)).length >= 20, 'the search-loop question pages are read');
  assert.ok(en.length > 50 && other.length > 10, `${en.length} English and ${other.length} other pages read`);
  for (const [p, s] of en) assert.equal(footLinks(s).length, 3, `${p}: footer links ${footLinks(s).join(', ') || 'no promo page'}`);
  for (const [p, s] of other) assert.equal(footLinks(s).length, 0, `${p}: an English promo page in its footer`);
});
