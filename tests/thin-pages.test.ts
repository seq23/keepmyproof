/**
 * The four main pages that say what to gather and where to get it (site/data/gather.json). Each must
 * carry its section with an official source on every item, say the same in its structured data, and
 * take a new date only when its words change. No wording is pinned.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadFacts, renderAll } from '../site/build.mjs';

const PAGES: Record<string, string> = {
  checklists: 'checklists',
  'divorce-prep': 'divorce-document-checklist',
  'executor-papers': 'executor-checklist',
  'va-disability-papers': 'va-claim-papers',
};
const input: any = loadFacts();
const built: any = renderAll(input);
const html = (r: any, path: string) => String(r.files[`${path}.html`] ?? '');
const day = (r: any, path: string) => Object.entries(r.files as Record<string, string>).filter(([f]) => f.startsWith('sitemap-'))
  .map(([, xml]) => String(xml).match(new RegExp(`/${path}</loc><lastmod>([^<]+)<`))?.[1]).find(Boolean);
const section = (page: string) => page.slice(page.indexOf('<h2 id="gather">'), page.indexOf('Sources checked'));

for (const [key, path] of Object.entries(PAGES)) {
  test(`/${path} has its section, with an official source on every item`, () => {
    const g = input.gather[key], page = html(built, path);
    assert.ok(g.items.length >= 5, 'the section has its items');
    assert.ok(page.includes('<h2 id="gather">'), 'the section is on the page');
    const items = section(page).split('<h3>').slice(1);
    assert.equal(items.length, g.items.length);
    items.forEach((part, i) => {
      const links = [...part.matchAll(/<p class="sub">Source: (.*?)<\/p>/g)].flatMap((m) => [...m[1].matchAll(/href="([^"]+)"/g)].map((a) => a[1]));
      assert.deepEqual(links, g.items[i].sources.map((s: { url: string }) => s.url), g.items[i].name);
      assert.ok(links.length, `${g.items[i].name} has a source`);
      for (const u of links) assert.match(new URL(u).protocol + new URL(u).hostname, /^https:.*\.gov$/, u);
    });
  });
}

test('each folder page lists its sources in its structured data', () => {
  for (const [key, path] of Object.entries(PAGES).filter(([k]) => k !== 'checklists')) {
    const graph = [...html(built, path).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => { const d = JSON.parse(m[1]); return d['@graph'] ?? [d]; });
    const art = graph.find((n) => n['@type'] === 'Article');
    const cited = art.citation.map((c: { url: string }) => c.url);
    for (const i of input.gather[key].items) for (const s of i.sources) assert.ok(cited.includes(s.url), `${path} cites ${s.url}`);
    assert.equal(cited.length, new Set(cited).size, 'no source cited twice');
    assert.equal(art.dateModified, day(built, path), `${path}: structured data and sitemap agree on the day`);
  }
});

test('each list on /checklists that has a fuller page links to its section', () => {
  for (const path of Object.values(PAGES).filter((p) => p !== 'checklists')) assert.ok(section(html(built, 'checklists')).includes(`href="/${path}#gather"`), path);
});

test('a page takes a new date when its words change, not when a source is re-read', () => {
  for (const [key, path] of Object.entries(PAGES)) {
    assert.ok(day(built, path)! >= input.gather[key].changed, `${path} is dated no earlier than its words`);
    const reread = structuredClone(input), reworded = structuredClone(input);
    reread.gather[key].checked = '2027-03-01';
    reworded.gather[key].changed = '2027-03-01';
    assert.equal(day(renderAll(reread), path), day(built, path), `${path}: a re-read moved the date`);
    const after = renderAll(reworded);
    assert.equal(day(after, path), '2027-03-01', path);
    assert.match(html(after, path), /March 1, 2027/, `${path} shows the new day`);
  }
});

test('the other languages keep their pages and dates', () => {
  const reworded = structuredClone(input);
  for (const g of Object.values(reworded.gather)) if (typeof g === 'object') (g as { changed: string }).changed = '2027-03-01';
  const after = renderAll(reworded);
  for (const p of built.pages.filter((x: { path: string }) => /^\/(es|zh|ko)\//.test(x.path))) {
    assert.equal(after.files[p.file], built.files[p.file], p.path);
    assert.ok(!String(built.files[p.file]).includes('<h2 id="gather">'), p.path);
  }
});
