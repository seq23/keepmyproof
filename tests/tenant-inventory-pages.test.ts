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

test('every state deposit deadline page quotes an official source with the date it was checked', () => {
  const states = Object.keys(files).filter(f => /^tenant\/security-deposit-return-deadline\/[a-z-]+\.html$/.test(f) && !f.endsWith("/index.html"));
  assert.ok(states.length >= 25, `only ${states.length} state pages`);
  const verified = JSON.parse(readFileSync('site/data/verified/tenant.json', 'utf8'));
  // A source the weekly re-check could not reach keeps its last verified read as a NAMED NOTE
  // (FETCH_FAILED_KEPT, "kept from <day>"). Several state sites refuse GitHub's runners, so a kept read
  // can age; that is never a CI failure (a wall-clock limit here turned every unrelated PR red on day 15).
  // What must hold instead: the state page shows that source's own older "Checked <day>", and the
  // headline never claims a newer check than its oldest source. Any other stop still goes red here.
  const kept = new Map<string, string>();
  const bad = (verified.stops as string[]).filter((s) => {
    const m = s.match(/^NAMED NOTE \[FETCH_FAILED_KEPT\] tenant\/security-deposit-return-deadline\/([A-Z]{2})#\d+: .*\(kept from (\d{4}-\d{2}-\d{2})\)$/);
    if (m) kept.set(m[1], m[2]);
    return !m;
  });
  assert.deepEqual(bad, []);
  const long = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  for (const [code, day] of kept) {
    const t = htmlText(files[`tenant/security-deposit-return-deadline/${STATES[code].slug.en}.html`] as string);
    assert.match(t, new RegExp(`Checked ${long(day)}`), `${code}: kept source does not show its own date ${day}`);
    assert.match(t, new RegExp(`Sources checked ${long(day)}`), `${code}: headline claims a newer check than its kept source (${day})`);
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
