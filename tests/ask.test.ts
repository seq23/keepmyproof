// Her ask of 25 Dec 2026: every page people can find in search asks them to get the app, early and again at the end.
// Before this, most pages asked only near the bottom and the engine's question pages never did.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderAll } from '../site/build.mjs';
import { SITE } from '../site/config.mjs';
import { ASK_LINE, noAsk, topicOf } from '../site/ask.mjs';

const { files, pages } = renderAll();
const wanted = pages.filter((p) => p.index);
const langOf = (html: string) => html.match(/<html lang="([a-z]{2})/)![1] as keyof typeof ASK_LINE;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const STORE = /href="https:\/\/(?:play\.google\.com\/store\/apps|apps\.apple\.com\/)[^"]*"/g;
const campaign = (html: string, pos: string) => [...html.matchAll(/utm_campaign%3D([a-z0-9-]+)/g)].map((m) => m[1]).filter((c) => c.endsWith(`-${pos}`));

test('the pages under test are really there, in every language, with both kinds of exclusion', () => {
  assert.ok(SITE.stores.googlePlay, 'the Android app is public, so pages link it');
  for (const l of ['en', 'es', 'zh', 'ko']) assert.ok(wanted.filter((p) => langOf(files[p.file]) === l && !noAsk(p.path)).length > 0, `${l}: pages read`);
  assert.ok(wanted.filter((p) => p.external && !noAsk(p.path)).length > 0, 'the engine question pages are read');
  const why = new Set(wanted.map((p) => noAsk(p.path)).filter(Boolean));
  assert.equal(why.size, 2, `both exclusions are met: ${[...why].join(' / ')}`);
});

test('every page asks right after its answer and again at the end, before any rival store link, with its own tags', () => {
  const wrong: string[] = []; // every bad page is named at once, not just the first
  const check = (ok: boolean, what: string) => { if (!ok) wrong.push(what); };
  for (const p of wanted.filter((x) => !noAsk(x.path))) {
    const html = files[p.file], main = html.slice(html.indexOf('</h1>'), html.indexOf('</main>'));
    // The book companion pages carry their own tagged download button first and last.
    if (html.includes('data-book-cta="top"')) { check(html.includes('data-book-cta="end"'), `${p.path}: the book page ends with its button`); continue; }
    check((html.match(/data-ask="top"/g) ?? []).length === 1, `${p.path}: one first ask`);
    check((html.match(/data-ask="end"/g) ?? []).length === 1, `${p.path}: one end ask`);
    const top = main.indexOf('data-ask="top"'), end = main.indexOf('data-ask="end"');
    check(top > 0 && end > top, `${p.path}: first ask above the end ask`);
    check(!/<h2[ >]/.test(main.slice(0, top)), `${p.path}: the first ask comes before any section of the page`);
    const links = [...main.matchAll(STORE)];
    check(links.length >= 2 && links[0][0].includes('id=com.keepmyproof.app') && links[0].index! > top, `${p.path}: our button is the first store link, in the first ask`);
    check(campaign(main, 'top').length === 1, `${p.path}: the first button is tagged`);
    check(campaign(main, 'end').length === 1, `${p.path}: the end button is tagged apart`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} problems`);
});

test('the ask line is in the page’s language and about the page’s subject', () => {
  const used = new Map<string, Set<string>>();
  for (const p of wanted.filter((x) => !noAsk(x.path))) {
    const html = files[p.file], l = langOf(html);
    if (html.includes('data-book-cta="top"')) continue;
    // Our own pages are all listed by subject; only a new question page from the engine may fall back to the general line.
    if (!p.external) assert.ok(topicOf(p.path), `${p.path}: add it to a subject in site/ask.mjs`);
    const line = ASK_LINE[l][(topicOf(p.path) ?? 'papers') as keyof typeof ASK_LINE.en];
    assert.ok(html.includes(`<p class="ask-line">${esc(line)}</p>`), `${p.path}: the ${l} line for ${topicOf(p.path)}`);
    used.set(l, (used.get(l) ?? new Set()).add(line));
  }
  for (const [l, lines] of used) assert.ok(lines.size > 5, `${l}: not the same line everywhere (${lines.size})`);
});

test('no sales ask on legal, policy, contact or abuse help pages', () => {
  const out = pages.filter((p) => noAsk(p.path)); // every one, indexed or not
  assert.ok(out.some((p) => p.path.includes('privacy')) && out.some((p) => p.path.includes('protective-orders')), 'both are read');
  for (const p of out) {
    assert.doesNotMatch(files[p.file], /data-ask=|utm_campaign/, `${p.path}: no ask`);
    if (noAsk(p.path) === 'abuse help page') assert.doesNotMatch(files[p.file], STORE, `${p.path}: no store button at all`);
  }
});
