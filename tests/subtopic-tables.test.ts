import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderAll, repeatsPhrase } from '../site/build.mjs';
import { KEPT, hasTable, leadFirst, spans, spanText, subtopicTable } from '../site/lib/subtopic-facts.mjs';
import { officialSource } from '../site/lib/gate.mjs';
import { extractHtmlText } from '../site/lib/html-text.mjs';
import { STATES } from '../site/lib/states.mjs';

// The state tables on the subtopic pages and the kept state pages (search recovery, 22 Dec 2026).
const { files, pages, model } = renderAll() as { files: Record<string, string>; pages: any[]; model: Record<string, any[]> };
const main = (html: string) => extractHtmlText(/<main\b[\s\S]*?<\/main>/.exec(html)![0], { skipElements: ['script', 'style'], tagJoiner: ' ', skipJoiner: ' ' }).replace(/\s+/g, ' ');
const subPage = (key: string) => files[`${pages.find((p) => p.state?.lang === 'en' && `${p.state.folder}/${p.state.subtopic}` === key)!.path.slice(1).replace(/[^/]+$/, '')}index.html`];
const statePage = (key: string, code: string) => files[pages.find((p) => p.state?.lang === 'en' && p.state.code === code && `${p.state.folder}/${p.state.subtopic}` === key)!.file];
const claim = (text: string, extra = {}) => ({ claim: text, stateSpecific: true, ...extra });

test('every English subtopic page shows each of its states once in a table: a linked name, a fact and an official source the state page cites', () => {
  let tables = 0, rows = 0;
  for (const [folder, subs] of Object.entries(model)) for (const s of subs) {
    const key = `${folder}/${s.data.subtopic}`, html = subPage(key), table = /<table class="cmp states[^"]*">([\s\S]*?)<\/table>/.exec(html)?.[1];
    assert.ok(hasTable(key, 'en') && table, `${key}: has a table`);
    const states = pages.filter((p) => p.state?.lang === 'en' && p.state.folder === folder && p.state.subtopic === s.data.subtopic);
    const body = [...table!.matchAll(/<tr><th scope="row"><a href="([^"]+)">([^<]+)<\/a><\/th>([\s\S]*?)<\/tr>/g)];
    assert.deepEqual(body.map((m) => m[1]).sort(), states.map((p) => p.path).sort(), `${key}: one row per published state`);
    for (const [, path, name, cells] of body) {
      const src = /<a class="src" href="([^"]+)" rel="noopener"/.exec(cells)![1].replace(/&amp;/g, '&'), page = files[states.find((p) => p.path === path)!.file];
      assert.ok(officialSource(src), `${key}/${name}: ${src} is official`);
      assert.ok(page.replace(/&amp;/g, '&').includes(`href="${src}"`), `${key}/${name}: the state page cites the same source`);
      assert.ok(/<td[^>]*>[^<–]/.test(cells), `${key}/${name}: the row states a fact`);
      rows++;
    }
    assert.equal(repeatsPhrase(main(html)), false, `${key}: the table is not template filler`);
    tables++;
  }
  assert.ok(tables >= 20 && rows > 700, `${tables} tables, ${rows} rows`);
});

test('a table cell states no number its own state facts do not state', () => {
  const nums = (t: string) => [...String(t).matchAll(/\d+(?:[.,]\d+)*/g)].map((m) => m[0].replace(/\.$/, ''));
  let checked = 0;
  for (const [folder, subs] of Object.entries(model)) for (const s of subs) {
    const key = `${folder}/${s.data.subtopic}`; if (key === 'workplace/minimum-wage') continue; // dated-rates.test.ts owns the rates
    const states = s.states.filter((x: any) => x.byLang.en).map((x: any) => ({ code: x.code, facts: x.byLang.en }));
    for (const r of subtopicTable(key, 'en', states, { today: '2026-12-22', name: (c: string) => (STATES as any)[c].en, date: String }).rows) {
      const facts = states.find((x: any) => x.code === r.code).facts, said = new Set(facts.flatMap((f: any) => [...nums(f.claim), ...spans(f.claim).map((d: any) => String(d.n))]));
      if (r.cells[0] === 'By age 16') said.add('16');
      for (const n of nums(r.cells.join(' | '))) { assert.ok(said.has(n), `${key}/${r.code}: ${n} is not in its facts`); checked++; }
    }
  }
  assert.ok(checked > 500, `${checked} numbers checked`);
});

test('periods are read from words, weeks and working-day rules, and never merged into one wrong number', () => {
  const text = (c: string) => spanText(spans(c));
  assert.equal(text('within twenty-one days after the tenancy ends or fifteen days after the address arrives'), '15 or 21 days');
  assert.equal(text('within three weeks after the tenancy ends'), '21 days');
  assert.equal(text('fourteen days, not counting weekends or legal holidays'), '14 business days');
  assert.equal(text('once a week for three weeks in a row'), null);
  assert.equal(text('within four months after notice or sixty days after a mailed notice'), '4 months or 60 days');
  assert.equal(text('10 days, 20 days or 30 days'), null);
});

test('a side rule never stands in for the deadline the reader came for', () => {
  const title = (key: string, ...cs: string[]) => (KEPT as any)[key].title('Testland', cs.map((c) => claim(c)));
  const credit = 'executor/creditor-claims-deadlines', deposit = 'tenant/security-deposit-return-deadline';
  assert.deepEqual(title(credit, 'In Testland, most claims that arise at or after the death must be presented within 8 months after they arise.'), []);
  assert.deepEqual(title(credit, 'In Testland, a creditor who was not reasonably ascertainable must present the claim within 4 months.'), []);
  assert.match(title(credit, 'In Testland, creditors must present claims within 6 months after the notice.')[0], /6 months/);
  assert.deepEqual(title(deposit, 'Testland law says a utilities deposit must be refunded within 10 days.'), []);
  assert.match(title(deposit, "Testland law limits a deposit to one month's rent.", 'Testland law says the landlord must return the deposit within 30 days after the tenancy ends.')[0], /30 days/);
});

test('kept state pages open with the fact that answers the search, say its number in the title, and drop the shared questions', () => {
  let numbered = 0;
  for (const [key, kept] of Object.entries(KEPT) as [string, any][]) {
    const [folder, sub] = key.split('/'), s = model[folder].find((x) => x.data.subtopic === sub);
    for (const st of s.states.filter((x: any) => x.byLang.en)) {
      const S = (STATES as any)[st.code].en, facts = st.byLang.en, html = statePage(key, st.code), lead = leadFirst(kept, facts);
      assert.equal(new Set(lead).size, facts.length, `${key}/${st.code}: every fact stays`);
      assert.equal((html.match(/<ul class="facts">([\s\S]*?)<\/ul>/)![1].match(/<li>/g) ?? []).length, facts.length);
      assert.ok(!html.includes('"FAQPage"'), `${key}/${st.code}: no shared questions`);
      assert.match(main(html), /Not legal advice/, `${key}/${st.code}: still says it is not legal advice`);
      const wording = kept.title(S, facts).map((t: string) => t.split(': ').pop());
      if (wording.some((n: string) => /<title>(.*?)<\/title>/.exec(html)![1].includes(n))) numbered++;
    }
  }
  assert.ok(numbered > 200, `${numbered} kept titles carry the state's own answer`);
});

test('worked examples count correctly, link a calculator that exists, and quote the source once', () => {
  const ak = statePage('iep/evaluation-timeline', 'AK'), day = `${Number(new Date().getFullYear()) + 1}`;
  const m = /(\d+) calendar days from (\w+ \d+, \d{4}) is (\w+ \d+, \d{4})/.exec(main(ak))!;
  assert.ok(m, 'Alaska shows a counted example');
  assert.equal((Date.parse(`${m[3]} UTC`) - Date.parse(`${m[2]} UTC`)) / 864e5, Number(m[1]));
  assert.ok(Number(m[2].slice(-4)) <= Number(day));
  const tool = /<a class="btn" href="(\/tools\/[^"]+)">/.exec(ak)![1];
  assert.ok(files[`${tool.slice(1)}.html`], `${tool} is a real page`);
  assert.equal((ak.match(/<blockquote/g) ?? []).length, 1);
  // Connecticut's 45 school days start at the referral, so its example may not say they start at the consent.
  assert.doesNotMatch(main(statePage('iep/evaluation-timeline', 'CT')), /receives your signed consent|days after you sign/);
  // California's report gives no number: no made-up date and no calculator that would count the federal 60 days.
  const ca = statePage('iep/evaluation-timeline', 'CA');
  assert.match(main(ca), /does not state the number of days/);
  assert.ok(!ca.includes('iep-evaluation-due-date-calculator'));
});
