import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadFacts, renderAll } from '../site/build.mjs';
import { pageText, turnedPages, wrongPages } from '../scripts/rate-day.mjs';

const facts = loadFacts();

test('the turn of the year names the wage pages to rebuild; an ordinary day names none', () => {
  const paths = turnedPages(facts, '2026-12-31', '2027-01-01').map((p: any) => p.path);
  for (const p of ['/workplace/minimum-wage/arizona', '/workplace/minimum-wage/california', '/workplace/minimum-wage/']) assert.ok(paths.includes(p), p);
  assert.ok(paths.some((p: string) => p.startsWith('/es/')), 'the Spanish pages too');
  assert.deepEqual(turnedPages(facts, '2026-12-30', '2026-12-31'), []);
  assert.equal(turnedPages(facts, '2026-12-31', '2027-01-03').length, paths.length, 'a missed day is caught by the next run');
});

test('a live page still showing the old figure, or not answering, is reported; today\'s page is not', async () => {
  const old = renderAll({ ...facts, today: '2026-12-31' }), now = renderAll({ ...facts, today: '2027-01-01' });
  const pages = turnedPages(facts, '2026-12-31', '2027-01-01').slice(0, 6);
  const from = (files: any) => async (path: string) => ({ status: 200, text: String(files[pages.find((p: any) => p.path === path)!.file]) });
  assert.deepEqual(await wrongPages(pages, now.files, from(now.files)), []);
  assert.equal((await wrongPages(pages, now.files, from(old.files))).length, pages.length);
  assert.equal((await wrongPages(pages, now.files, async () => ({ status: 503, text: '' }))).length, pages.length);
  assert.ok(pageText(now.files[pages[0].file]).length > 200, 'the comparison reads real text');
});

test('the built site says its build day', () => {
  assert.equal(renderAll({ ...facts, today: '2027-01-01' }).files['build-day.txt'], '2027-01-01');
});

test('a rate day run started on a branch never pushes', () => {
  const yml = readFileSync(new URL('../.github/workflows/rate-day.yml', import.meta.url), 'utf8');
  const pushing = yml.split(/\n      - /).filter((s) => s.includes('git push'));
  assert.equal(pushing.length, 1);
  assert.match(pushing[0], /if: github\.ref == 'refs\/heads\/main' &&/);
});
