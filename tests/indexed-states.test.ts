// Search recovery, step 6: only the allow-listed single-state pages stay in search; the rest stay live and linked.
// Every test here also passes with HIDE_THIN_STATE_PAGES = false, so the undo really is one line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE } from '../site/config.mjs';
import { renderAll } from '../site/build.mjs';
import { HIDE_THIN_STATE_PAGES, INDEXED_STATE_PAGES, EARNED, WEAK, earnedPages, stateIndexed } from '../site/lib/indexed-states.mjs';

const { files, pages } = renderAll() as { files: Record<string, string>; pages: any[] };
const states = pages.filter((p) => p.state);
// The drop list is read straight from its file, not through the set the site uses.
const weak: string[] = JSON.parse(readFileSync(new URL('../site/data/weak-state-pages.json', import.meta.url), 'utf8')).pages;
const dropped = new Set(weak);
const allowed = (p: any) => !HIDE_THIN_STATE_PAGES || EARNED.has(p.path) || (!dropped.has(p.path) && !!(INDEXED_STATE_PAGES as any)[p.state.lang]?.[p.state.folder]?.includes(p.state.subtopic));
const kept = states.filter(allowed), hidden = states.filter((p) => !allowed(p));
const robots = (p: any) => /<meta name="robots" content="([^"]*)">/.exec(files[p.file])?.[1];
const locs = Object.entries(files).filter(([f]) => /^sitemap-.+\.xml$/.test(f)).flatMap(([, x]) => [...x.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]));
const listed = new Set(locs);
const hreflangs = (h: string) => [...h.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)].map((m) => m[1]);

test('kept state pages are in search and in the sitemap; the rest say noindex, follow and are in no sitemap', () => {
  assert.ok(kept.length, 'kept pages are rendered');
  assert.equal(hidden.length > 0, HIDE_THIN_STATE_PAGES, 'pages are hidden exactly while the switch is on');
  for (const p of kept) {
    assert.equal(robots(p), undefined, `${p.path} is not hidden`);
    assert.ok(listed.has(SITE.origin + p.path), `${p.path} in a sitemap`);
  }
  for (const p of hidden) {
    assert.equal(robots(p), 'noindex,follow', p.path);
    assert.ok(!listed.has(SITE.origin + p.path), `${p.path} in no sitemap`);
    assert.ok(!files['llms-full.txt'].includes(`- URL: ${SITE.origin}${p.path}\n`), `${p.path} not in llms-full.txt`);
  }
});

// The groups the recovery plan keeps and improves (steps 4 and 5). Hiding one of these would throw that work away.
const PLAN_KEEPS = ['en iep/evaluation-timeline', 'en iep/transition-planning', 'en workplace/teen-work-hours-and-permits', 'en va/dd214-and-military-records', 'en va/va-regional-office',
  'en executor/creditor-claims-deadlines', 'en tenant/security-deposit-return-deadline', 'en workplace/minimum-wage', 'en workplace/discrimination-complaint-deadlines', 'es workplace/minimum-wage'];
test('every state page of the groups the plan keeps is in search, but for the weak list', () => {
  for (const g of PLAN_KEEPS) {
    const own = states.filter((p) => `${p.state.lang} ${p.state.folder}/${p.state.subtopic}` === g && (!HIDE_THIN_STATE_PAGES || !dropped.has(p.path)));
    assert.ok(own.length, `${g} has pages`);
    for (const p of own) assert.ok(listed.has(SITE.origin + p.path) && robots(p) === undefined, `${p.path} in search`);
  }
});

// Read straight from the saved Search Console file, not through the list the site uses.
const rows90: { path: string; clicks: number; views: number }[] = JSON.parse(readFileSync(new URL('../data/search-console/pages_90d.json', import.meta.url), 'utf8')).rows;
test('a state page with a click, or with 20 views, is never hidden', () => {
  const byPath = new Map(states.map((p) => [p.path, p]));
  const earning = rows90.filter((r) => byPath.has(r.path) && (r.clicks > 0 || r.views >= 20));
  assert.ok(earning.some((r) => r.clicks > 0) && earning.some((r) => !r.clicks), 'the file holds both kinds');
  for (const r of earning) assert.ok(robots(byPath.get(r.path)) === undefined && listed.has(SITE.origin + r.path), `${r.path} (${r.clicks} clicks, ${r.views} views) is in search`);
});

test('the saved list is exactly what the saved Search Console file gives', () => {
  assert.deepEqual([...EARNED], earnedPages(rows90, states.map((p) => p.path)), 'run node scripts/kept-state-pages.mjs');
});

test('one click or 20 views earns a place; 19 views, or a page that is not a state page, does not', () => {
  const row = (path: string, clicks: number, views: number) => ({ path, clicks, views });
  assert.deepEqual(earnedPages([row('/a/x', 1, 1), row('/a/y', 0, 20), row('/a/z', 0, 19), row('/home', 9, 900)], ['/a/x', '/a/y', '/a/z']), ['/a/x', '/a/y']);
});

test('every allow-list entry names a group that has pages, so a typo cannot hide a kept group', () => {
  for (const [lang, folders] of Object.entries(INDEXED_STATE_PAGES)) for (const [folder, subs] of Object.entries(folders)) for (const sub of subs as string[]) {
    assert.ok(kept.some((p) => p.state.lang === lang && p.state.folder === folder && p.state.subtopic === sub), `${lang} ${folder}/${sub}`);
  }
});

test('only single-state pages are hidden by the allow-list', () => {
  const others = pages.filter((p) => !p.state && !p.external && p.group !== 'core');
  assert.ok(others.length);
  for (const p of others) assert.equal(robots(p), undefined, p.path);
});

test('every hidden page is still built and linked from its subtopic page', () => {
  for (const p of hidden) {
    const parent = pages.find((x) => !x.state && x.path === p.path.replace(/[^/]+$/, ''));
    assert.ok(parent, `${p.path} has a subtopic page`);
    assert.ok(files[parent.file].includes(`href="${p.path}"`), `${parent.path} links ${p.path}`);
  }
});

test('hreflang never names a hidden page, and every pair links back', () => {
  const byUrl = new Map(pages.map((p) => [SITE.origin + p.path, p]));
  for (const p of states) {
    const twins = hreflangs(files[p.file]);
    if (!allowed(p)) { assert.deepEqual(twins, [], `${p.path} has none`); continue; }
    assert.ok(twins.includes(SITE.origin + p.path), `${p.path} names itself`);
    for (const t of twins) {
      assert.ok(listed.has(t), `${p.path} names ${t}, which is in search`);
      assert.ok(hreflangs(files[byUrl.get(t).file]).includes(SITE.origin + p.path), `${t} links back to ${p.path}`);
    }
  }
  const named = Object.entries(files).filter(([f]) => /^sitemap-/.test(f)).flatMap(([, x]) => [...x.matchAll(/<xhtml:link [^>]*href="([^"]+)"/g)].map((m) => m[1]));
  for (const t of named) assert.ok(listed.has(t), `the sitemap names ${t}, which is in search`);
});

test('a reader can still switch language on a hidden page', () => {
  const both = hidden.filter((p) => Object.keys(p.alt).length > 1);
  assert.equal(both.length > 0, HIDE_THIN_STATE_PAGES);
  for (const p of both) for (const [l, path] of Object.entries(p.alt)) if (l !== p.state.lang) assert.ok(files[p.file].includes(`<a class="lang" href="${path}"`), `${p.path} links its ${l} page`);
});

test('"more for this state" lists pages in search before hidden ones', () => {
  const byPath = new Map<string, any>(states.map((p) => [p.path, p]));
  let mixed = 0;
  for (const p of states) {
    const links = [...files[p.file].matchAll(/<li><a href="([^"]+)"/g)].map((m) => byPath.get(m[1])).filter((q) => q && q.state.code === p.state.code);
    const flags = links.map(allowed);
    if (flags.includes(true) && flags.includes(false)) { mixed++; assert.ok(flags.lastIndexOf(true) < flags.indexOf(false), p.path); }
  }
  assert.equal(mixed > 0, HIDE_THIN_STATE_PAGES, 'some pages link both kinds');
});

test('every page on the weak list is a real state page that now says noindex, is in no sitemap and is still linked', () => {
  const byPath = new Map(states.map((p) => [p.path, p]));
  assert.equal(new Set(weak).size, weak.length, 'no path twice');
  assert.deepEqual(weak.filter((path) => !byPath.has(path)), [], 'a mistyped path would drop nothing');
  for (const path of weak.filter((path) => HIDE_THIN_STATE_PAGES && !EARNED.has(path))) {
    const p = byPath.get(path);
    assert.equal(robots(p), 'noindex,follow', path);
    assert.ok(!listed.has(SITE.origin + path), `${path} in no sitemap`);
    const parent = pages.find((x) => !x.state && x.path === path.replace(/[^/]+$/, ''));
    assert.ok(parent && files[parent.file].includes(`href="${path}"`), `${path} is still linked from its subtopic page`);
  }
});

test('a page on the weak list that has earned its visits stays in search', () => {
  const p = states.find((x) => EARNED.has(x.path))!;
  assert.ok(p && stateIndexed(p.state.lang, p.state.folder, p.state.subtopic, p.path, true, new Set([p.path])));
  assert.ok([...WEAK].length === weak.length, 'the site reads the whole list');
});

test('the one-line undo puts every state page back in search', () => {
  assert.ok(states.every((p) => stateIndexed(p.state.lang, p.state.folder, p.state.subtopic, p.path, false)));
  assert.ok(hidden.every((p) => !stateIndexed(p.state.lang, p.state.folder, p.state.subtopic, p.path, true)));
});
