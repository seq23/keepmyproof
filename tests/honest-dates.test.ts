// A page's date is the day its words changed (28 Dec 2026). Re-checking a source moves only the printed
// "Checked" day; before this, one daily re-check re-dated hundreds of pages in the sitemap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderAll, loadFacts } from '../site/build.mjs';
import { valueKey, valuesOf, pageDays } from '../site/lib/fact-days.mjs';
import { stamp, arrivalDays } from '../scripts/fact-days.mjs';
import { pageText } from '../scripts/rate-day.mjs';

const input = loadFacts();
const base = renderAll(input);
const lastmods = (r: any): Record<string, string> => Object.fromEntries(Object.entries(r.files as Record<string, string>)
  .filter(([f]) => f.startsWith('sitemap'))
  .flatMap(([, xml]) => [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => [new URL(m[1]).pathname, m[2]])));
const before = lastmods(base);
const changedPaths = (after: Record<string, string>) => Object.keys(before).filter((p) => after[p] !== before[p]).sort();

test('every fact value on the site has the day it changed recorded', () => {
  const missing = [...valuesOf(input)].filter((key) => !input.days[key]);
  assert.ok(valuesOf(input).size > 1000, 'the facts were read');
  assert.equal(missing.length, 0, `${missing.length} values have no day: run node scripts/fact-days.mjs and commit site/data/fact-days.json`);
});

test('a re-check alone leaves every sitemap date still and moves only the printed Checked day', () => {
  const later = structuredClone(input);
  for (const folder of Object.values(later.verified) as Record<string, string>[]) for (const key of Object.keys(folder)) folder[key] = '2030-01-01';
  const again = renderAll(later);
  assert.ok(Object.keys(before).length > 500);
  assert.deepEqual(changedPaths(lastmods(again)), []);
  const printed = Object.entries(again.files as Record<string, string>).filter(([f, html]) => f.endsWith('.html') && html.includes('January 1, 2030'));
  assert.ok(printed.length > 100, `the new check day is printed on ${printed.length} pages`);
});

test('a changed value moves its own pages and no other folder', () => {
  const later = structuredClone(input);
  const data = later.facts.va.find((d: any) => d.subtopic === 'va-regional-office');
  const code = 'TX';
  for (const f of data.states[code].facts) f.claim_en = `${f.claim_en} Call before you go.`;
  later.days = stamp(valuesOf(later), input.days, new Map(), '2030-01-01');
  const after = lastmods(renderAll(later)), moved = changedPaths(after);
  assert.ok(moved.some((p) => p.includes('texas')), `the state page moved: ${moved.join(' ')}`);
  assert.ok(moved.length > 1 && moved.length < 20, `only the pages above it moved: ${moved.join(' ')}`);
  assert.ok(moved.every((p) => after[p] === '2030-01-01'));
});

test('a pay rate that starts or ends dates the page that day, and a fact with no record adds nothing', () => {
  const fact = (rate?: object) => ({ rate });
  assert.deepEqual(pageDays([{ changedOn: '2026-11-02' }, {}], [fact({ from: '2027-01-01' })], '2026-12-28'), { first: '2026-11-02', last: '2026-11-02' });
  assert.equal(pageDays([{ changedOn: '2026-11-02' }], [fact({ from: '2027-01-01' })], '2027-01-01').last, '2027-01-01');
  assert.equal(pageDays([{ changedOn: '2026-11-02' }], [fact({ until: '2026-12-31' })], '2026-12-31').last, '2026-11-02');
  assert.equal(pageDays([{ changedOn: '2026-11-02' }], [fact({ until: '2026-12-31' })], '2027-01-01').last, '2027-01-01');
  assert.equal(pageDays([{}], [], '2026-12-28').last, undefined);
});

test('the pages that gained the co-parenting line are dated the day they gained it', () => {
  const gained = base.pages.filter((p: any) => (base.files as Record<string, string>)[p.file]?.includes('data-promo-link>Looking at paid co-parenting apps'));
  assert.ok(gained.length > 1 && gained.some((p: any) => p.index));
  assert.deepEqual(gained.filter((p: any) => !(p.updated >= '2026-12-28')).map((p: any) => p.path), []);
  assert.deepEqual(gained.filter((p: any) => p.index && !(before[p.path] >= '2026-12-28')).map((p: any) => p.path), []);
});

test('the turn of the year re-dates no page whose words stay the same', () => {
  const was = renderAll({ ...input, today: '2026-12-31' }), now = renderAll({ ...input, today: '2027-01-01' });
  const dated = new Map(was.pages.map((p: any) => [p.file, p.updated]));
  const redated = now.pages.filter((p: any) => dated.has(p.file) && dated.get(p.file) !== p.updated);
  assert.ok(redated.length > 20, `${redated.length} pages took the new day`);
  assert.deepEqual(redated.filter((p: any) => pageText(String((was.files as any)[p.file])) === pageText(String((now.files as any)[p.file]))).map((p: any) => p.path), []);
});

test('git history dates a value to the day it arrived and stayed; only an uncommitted value gets today', () => {
  const root = mkdtempSync(join(tmpdir(), 'kmp-days-'));
  const git = (day: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, env: { ...process.env, GIT_COMMITTER_DATE: `${day}T12:00:00Z`, GIT_AUTHOR_DATE: `${day}T12:00:00Z` }, stdio: 'ignore' });
  const fact = (claim: string) => ({ source_url: 'https://a.gov/x', source_name: 'A', quote: 'q', claim_en: claim });
  const write = (...claims: string[]) => writeFileSync(join(root, 'site/data/facts/va/one.json'), JSON.stringify({ subtopic: 'one', states: { TX: { facts: claims.map(fact) } } }));
  try {
    mkdirSync(join(root, 'site/data/facts/va'), { recursive: true });
    git('2026-01-01', 'init', '-q');
    for (const [day, claims] of [['2026-01-01', ['old']], ['2026-02-01', ['new']], ['2026-03-01', ['old']], ['2026-04-01', ['old', 'added']]] as const) {
      write(...claims); git(day, 'add', '-A'); git(day, 'commit', '-qm', day);
    }
    const key = (claim: string) => valueKey(fact(claim), claim), history = arrivalDays(root);
    assert.equal(history.get(key('old')), '2026-03-01');
    assert.equal(history.get(key('added')), '2026-04-01');
    const days = stamp(new Set([key('old'), key('added'), key('unsaved')]), { [key('added')]: '2026-04-09' }, history, '2026-05-05');
    assert.deepEqual([days[key('old')], days[key('added')], days[key('unsaved')]], ['2026-03-01', '2026-04-09', '2026-05-05']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
