// Tenant, home inventory and co-parenting pages (PR 2, 21 Nov 2026): every page links its app folder, every
// state deadline has a dated official source, and every fact about another app carries the day it was read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderAll } from '../site/build.mjs';
import { htmlText } from '../site/lib/gate.mjs';
import { STATES } from '../site/lib/states.mjs';
import { TENANT_LANDINGS } from '../site/landings-tenant.mjs';

const { files } = renderAll();
const PLANS = JSON.parse(readFileSync('site/data/alternative-plans.json', 'utf8')).plans;
const page = (p: string) => files[p.replace(/^\//, '') + '.html'] as string;

test('each new page renders in all four languages and links its folder checklist and PDF', () => {
  for (const x of TENANT_LANDINGS) {
    for (const [lang, path] of [['en', x.path.en], ['es', x.path.es], ['zh', `/zh${x.path.en}`], ['ko', `/ko${x.path.en}`]]) {
      const html = page(path);
      assert.ok(html, `${x.id} ${lang} missing`);
      assert.match(html, /href="\/checklists\/[^"]+\.pdf"/, `${x.id} ${lang}: no folder PDF`);
      assert.match(htmlText(html), /not legal advice|no es asesoría|不构成|자문이 아닙니다/i, `${x.id} ${lang}: no disclaimer`);
    }
  }
});

const LANG_PATHS = (x: { path: { en: string; es: string } }) => [['en', x.path.en], ['es', x.path.es], ['zh', `/zh${x.path.en}`], ['ko', `/ko${x.path.en}`]];
const landing = (id: string) => TENANT_LANDINGS.find((x) => x.id === id)!;
const stackTables = (html: string) => html.match(/<table class="cmp long stack"[\s\S]*?<\/table>/g) ?? [];

test('the apartment condition page is one findable page with one H1, one FAQPage, its sources and its read date', () => {
  const x = landing('apartment-condition-app');
  const sitemaps = Object.entries(files).filter(([f]) => /^sitemap.*\.xml$/.test(f)).map(([, v]) => v).join('');
  for (const [lang, path] of LANG_PATHS(x)) {
    const html = page(path);
    assert.ok(sitemaps.includes(`<loc>https://keepmyproof.com${path}</loc>`), `${lang}: not in the sitemap`);
    assert.equal(html.match(/<h1[ >]/g)!.length, 1, `${lang}: H1`);
    assert.equal(html.match(/"@type":"FAQPage"/g)!.length, 1, `${lang}: FAQPage`);
    for (const u of x.rivalsFrom!) assert.ok(html.includes(`href="${u}"`), `${lang}: rival source ${u} not linked`);
    const [table = ''] = stackTables(html);
    for (const app of ['RentCheck', 'zTenant', 'DepositGenie', 'RentProof', 'KeepMyProof']) assert.match(table, new RegExp(`<th scope="row">${app}`), `${lang}: ${app} row`);
  }
  const read = new Date(`${x.rivalsRead}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  assert.match(htmlText(page(x.path.en)), new RegExp(read));
});

test('the tenant folder hub links the apartment condition page in all four languages', () => {
  const x = landing('apartment-condition-app');
  const hubs = ['/tenant-move-in-move-out-checklist', '/es/lista-inquilino-entrada-salida', '/zh/tenant-move-in-move-out-checklist', '/ko/tenant-move-in-move-out-checklist'];
  LANG_PATHS(x).forEach(([lang, path], i) => assert.ok(page(hubs[i])?.includes(`href="${path}">`), `${lang}: ${hubs[i]} does not link ${path}`));
});

test('the phone tables stack with a label on every cell, so no column is off screen', () => {
  for (const [id, tables] of [['apartment-condition-app', 1], ['home-inventory-app', 2]] as const) {
    for (const [lang, path] of LANG_PATHS(landing(id))) {
      const found = stackTables(page(path));
      assert.equal(found.length, tables, `${id} ${lang}: stacking tables`);
      assert.doesNotMatch(page(path), /<table[^>]*min-width/, `${id} ${lang}: a table forced wider than the phone`);
      for (const t of found) assert.doesNotMatch(t, /<td>/, `${id} ${lang}: a cell with no label`);
    }
  }
});

test('the home inventory page compares Encircle, Sortly and KeepMyProof and links where Sortly price, offline and export came from', () => {
  const x = landing('home-inventory-app');
  const sortly = x.rivalsFrom!.filter((u) => /sortly\.com/.test(u));
  assert.equal(sortly.length, 3, 'pricing, offline and export pages');
  for (const [lang, path] of LANG_PATHS(x)) {
    const html = page(path);
    for (const u of sortly) assert.ok(html.includes(`href="${u}"`), `${lang}: ${u} not linked`);
    const [, versus = ''] = stackTables(html);
    assert.deepEqual([...versus.matchAll(/<th scope="row">([^<]*)<\/th>/g)].map((m) => m[1]), ['Encircle', 'Sortly', 'KeepMyProof'], lang);
  }
});

test('every state deposit deadline page quotes an official source with the date it was checked', () => {
  const states = Object.keys(files).filter(f => /^tenant\/security-deposit-return-deadline\/[a-z-]+\.html$/.test(f) && !f.endsWith("/index.html"));
  assert.ok(states.length >= 25, `only ${states.length} state pages`);
  const verified = JSON.parse(readFileSync('site/data/verified/tenant.json', 'utf8'));
  // A source the weekly re-check could not reach keeps its last verified read as a NAMED NOTE
  // (FETCH_FAILED_KEPT, "kept from <day>"). Several state sites refuse GitHub's runners, so a kept read
  // can age; that is never a CI failure (a wall-clock limit here turned every unrelated PR red on day 15).
  // What must hold instead: the state page shows that source's own older "Checked <day>", and the
  // headline never claims a newer check than its oldest source. Any other stop still goes red here.
  const facts = JSON.parse(readFileSync('site/data/facts/tenant/security-deposit-return-deadline.json', 'utf8')).states;
  const kept: [string, string, string][] = [];
  const bad = (verified.stops as string[]).filter((s) => {
    const m = s.match(/^NAMED NOTE \[FETCH_FAILED_KEPT\] tenant\/security-deposit-return-deadline\/([A-Z]{2})#(\d+): .*\(kept from (\d{4}-\d{2}-\d{2})\)$/);
    if (m) kept.push([m[1], facts[m[1]].facts[Number(m[2]) - 1].source_url, m[3]]);
    return !m;
  });
  assert.deepEqual(bad, []);
  const long = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  for (const [code, src, day] of kept) {
    // Each date is read beside its own source link: another source's older day must never excuse this one.
    const html = files[`tenant/security-deposit-return-deadline/${STATES[code].slug.en}.html`] as string;
    const iso = (d: string) => new Date(`${d} 12:00 UTC`).toISOString().slice(0, 10);
    const rows = [...html.matchAll(/<li><a href="([^"]+)"[^>]*>[^<]*<\/a>\. <span class="sub">Checked ([A-Z][a-z]+ \d{1,2}, 20\d\d)<\/span>/g)].map((m) => [m[1].replaceAll('&amp;', '&'), iso(m[2])]);
    const own = rows.filter(([u]) => u === src).map(([, d]) => d);
    assert.ok(own.length, `${code}: ${src} is not listed with its check date`);
    for (const d of own) assert.ok(d <= day, `${code}: ${src} was last read ${day} but the page says ${d}`);
    const oldest = rows.map(([, d]) => d).sort()[0];
    assert.match(htmlText(html), new RegExp(`Sources checked ${long(oldest)}`), `${code}: the headline does not start at its oldest read (${oldest})`);
  }
  for (const f of states) {
    const t = htmlText(files[f] as string);
    assert.match(t, /Sources checked [A-Z][a-z]+ \d{1,2}, 2026/, f);
    assert.match(t, /Not legal advice/, f);
    assert.match(files[f] as string, /href="https?:\/\/[^"]+\.(gov|us)\//, `${f}: no official source link`);
  }
});

test('facts about other apps say when they were read, and the app is never claimed as already in the store', () => {
  const app = htmlText(page('/home-inventory/app'));
  // The words on the page name the same day as the stored read, in both guides that quote other apps.
  for (const [id, path] of [['home-inventory-app', '/home-inventory/app'], ['free-co-parenting-log', '/co-parenting/free-co-parenting-log']]) {
    const read = new Date(`${TENANT_LANDINGS.find((x) => x.id === id)!.rivalsRead}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    assert.match(htmlText(page(path)), new RegExp(read), id);
  }
  assert.match(app, /coming soon/i);
  assert.doesNotMatch(app, /download (it )?now|available now on the app store/i);
  for (const slug of ['talkingparents', 'ourfamilywizard']) {
    const alt = htmlText(files[`alternatives/${slug}.html`] as string);
    const read = new Date(`${PLANS[slug].checked}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    assert.match(alt, new RegExp(`own pricing page, read on ${read}`), slug);
  }
});
