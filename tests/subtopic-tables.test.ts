import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderAll, repeatsPhrase } from '../site/build.mjs';
import { CREDITOR, DEPOSIT, EEOC, FEDERAL_TEEN, KEPT_KEYS, TEEN, hasTable, keptPage, periodText, recordLines, recordOf, recordText, subtopicTable, workedExample } from '../site/lib/subtopic-facts.mjs';
import { officialSource } from '../site/lib/gate.mjs';
import { extractHtmlText } from '../site/lib/html-text.mjs';
import { STATES } from '../site/lib/states.mjs';

// The state tables on the subtopic pages and the kept state pages (search recovery, 22 Dec 2026). Legal facts
// come only from the checked records in site/data/legal-records.json.
const { files, pages, model } = renderAll() as { files: Record<string, string>; pages: any[]; model: Record<string, any[]> };
const RECORDS = JSON.parse(readFileSync(new URL('../site/data/legal-records.json', import.meta.url), 'utf8'));
const main = (html: string) => extractHtmlText(/<main\b[\s\S]*?<\/main>/.exec(html)![0], { skipElements: ['script', 'style'], tagJoiner: ' ', skipJoiner: ' ' }).replace(/\s+/g, ' ');
const subPage = (key: string) => files[`${pages.find((p) => p.state?.lang === 'en' && `${p.state.folder}/${p.state.subtopic}` === key)!.path.slice(1).replace(/[^/]+$/, '')}index.html`];
const statePage = (key: string, code: string) => files[pages.find((p) => p.state?.lang === 'en' && p.state.code === code && `${p.state.folder}/${p.state.subtopic}` === key)!.file];
const titleOf = (html: string) => /<title>(.*?)<\/title>/.exec(html)![1];
const row = (key: string, code: string) => main(subPage(key)).split(` ${(STATES as any)[code].en} `).slice(1).join(' ').slice(0, 700);
const name = (c: string) => (STATES as any)[c].en;
const ctx = { day: '2027-03-01', date: (x: string) => x };
const all = [DEPOSIT, CREDITOR, TEEN, EEOC].flatMap((key) => Object.entries(RECORDS[key]).map(([code, rec]) => [key, code, rec] as [string, string, any]));

test('every table lists each published state once: a linked name and either a sourced fact or a pointer to its page', () => {
  let tables = 0, rows = 0, sourced = 0;
  for (const [folder, subs] of Object.entries(model)) for (const s of subs) {
    const key = `${folder}/${s.data.subtopic}`, html = subPage(key), table = /<table class="cmp states[^"]*">([\s\S]*?)<\/table>/.exec(html)?.[1];
    assert.equal(Boolean(table), hasTable(key, 'en'), key);
    const states = pages.filter((p) => p.state?.lang === 'en' && p.state.folder === folder && p.state.subtopic === s.data.subtopic);
    if (!table) { for (const p of states) assert.ok(html.includes(`<li><a href="${p.path}">`), `${key}: still lists ${p.path}`); continue; }
    const body = [...table.matchAll(/<tr><th scope="row"><a href="([^"]+)">([^<]+)<\/a><\/th>([\s\S]*?)<\/tr>/g)];
    assert.deepEqual(body.map((m) => m[1]).sort(), states.map((p) => p.path).sort(), `${key}: one row per published state`);
    for (const [, path, who, cells] of body) {
      const src = /<a class="src" href="([^"]+)" rel="noopener"/.exec(cells)?.[1].replace(/&amp;/g, '&');
      if (src) {
        const page = files[states.find((p) => p.path === path)!.file];
        assert.ok(officialSource(src), `${key}/${who}: ${src} is official`);
        assert.ok(page.replace(/&amp;/g, '&').includes(`href="${src}"`), `${key}/${who}: the state page cites the same source`);
        sourced++;
      } else assert.doesNotMatch(extractHtmlText(cells), /\d/, `${key}/${who}: no figure without a source`);
      rows++;
    }
    assert.equal(repeatsPhrase(main(html)), false, `${key}: the table is not template filler`);
    tables++;
  }
  assert.ok(tables >= 10 && rows > 400 && sourced > rows * 0.9, `${tables} tables, ${rows} rows, ${sourced} sourced`);
});

test('each record is complete: official link, the words, the day it was read, and every period with its start day', () => {
  assert.ok(all.length >= 140, `${all.length} records`);
  for (const [key, code, r] of [...all, ['federal', 'US', FEDERAL_TEEN] as [string, string, any]]) {
    const at = `${key}/${code}`;
    assert.ok(officialSource(r.source_url) && r.source_name && r.quote.length > 5, at);
    assert.match(r.checked, /^\d{4}-\d\d-\d\d$/, at);
    for (const rule of r.rules ?? []) assert.ok(periodText(rule).length > 10, at);
  }
  // Two periods never print without the word that joins them, and a period never without its start.
  const two = [{ n: 6, unit: 'month', after: 'the death' }, { n: 2, unit: 'month', after: 'the notice' }];
  assert.throws(() => periodText({ parts: two }));
  assert.throws(() => periodText({ parts: [{ n: 6, unit: 'month' }] }));
  assert.equal(periodText({ parts: two, join: 'earlier' }), '6 months after the death or 2 months after the notice, whichever is earlier');
});

test('a line resting on another section of the law links that section', () => {
  for (const [key, code, n] of [[CREDITOR, 'OH', '2117.07'], [CREDITOR, 'OH', '2117.061'], [DEPOSIT, 'MI', '554-611']]) assert.ok(statePage(key, code).includes(`${n}"`), `${code} ${n}`);
  for (const [key, code, r] of all) for (const x of Object.values(r.line_sources ?? {}) as any[]) assert.ok(officialSource(x.source_url) && x.quote.length > 20 && x.source_name, `${key}/${code}`);
});

test('no condition of a record is dropped: the table row, the first line and the opening answer say all of it', () => {
  for (const [key, code, r] of all.filter(([k]) => k === DEPOSIT || k === CREDITOR)) {
    const at = `${key}/${code}`, html = statePage(key, code), page = main(html), said = recordText(r), claims = keptPage(key, code, name(code), [], ctx)!;
    for (const rule of r.rules) {
      if (rule.label) assert.ok(said.includes(rule.label), `${at}: ${rule.label}`);
      for (const p of rule.parts ?? []) assert.ok(said.includes(p.after), `${at}: start day "${p.after}"`);
      if (rule.join) assert.match(said, { later: /if that is later|whichever is (later|latest)/, earlier: /if that is earlier|whichever is (earlier|earliest)/ }[rule.join as 'later' | 'earlier'], `${at}: joiner`);
    }
    for (const n of r.notes ?? []) assert.ok(said.includes(n), `${at}: ${n}`);
    assert.ok(main(subPage(key)).includes(said), `${at}: the table row says it in full`);
    const answer = /<p class="definition answer">([\s\S]*?)<\/p>/.exec(html)![1];
    assert.ok(main(`<main>${answer}</main>`).includes(claims.whole), `${at}: the opening answer says it in full`);
    // The facts list gives every rule and note its own line with its source, each complete without the others.
    const list = main(`<main>${/<ul class="facts">([\s\S]*?)<\/ul>/.exec(html)![1]}</main>`), lines = recordLines(r);
    assert.equal(lines.length, r.rules.length + (r.notes?.length ?? 0), at);
    for (const x of lines) { assert.ok(list.includes(x), `${at}: the facts list says "${x}"`); assert.doesNotMatch(x, /that date|^It |^Neither period/, `${at}: a line that leans on another`); }
    // A title or a neighbour's note carries a number only when the record is one rule with nothing else to say.
    const plain = r.rules.length === 1 && !r.notes && !r.rules[0].label && !r.rules[0].join && !r.rules[0].text;
    if (!plain) { assert.doesNotMatch(titleOf(html), /\d/, `${at}: no number in the title`); assert.equal(claims.near, null, at); }
    const desc = /name="description" content="([^"]*)"/.exec(html)![1];
    if (/\d+ (days|months|weeks|years) after/.test(desc)) assert.ok(desc.replace(/&#39;/g, "'").includes(claims.whole), `${at}: the description does not clip the rule`);
  }
});

test('the states the review found wrong now say the right rule (statutes read 23 Dec 2026)', () => {
  const says = (key: string, code: string, ...res: RegExp[]) => { for (const text of [row(key, code), main(statePage(key, code))]) for (const re of res) assert.match(text, re, `${key}/${code}`); };
  says(CREDITOR, 'WA', /30 days after mailing or service or 4 months after first publication, whichever is later/, /not notified, or no notice at all: 24 months after the death/);
  says(CREDITOR, 'MD', /6 months after the death or 2 months after .{5,90}, whichever is earlier/);
  says(CREDITOR, 'ID', /60 days after mailing or delivery if that is later/, /3 years after the death at the latest/);
  says(CREDITOR, 'AZ', /60 days after mailing or delivery if that is later/);
  says(CREDITOR, 'DE', /8 months after the death/);
  says(CREDITOR, 'SC', /1 year after the death or 60 days after mailing or delivery, whichever is earlier/);
  says(DEPOSIT, 'SD', /21 days after the tenancy ends and the landlord has your mailing address/, /only if you ask for it: 45 days/);
  says(DEPOSIT, 'ME', /Written lease: the time the lease states, never more than 30 days/, /tenancy at will\): 21 days/);
  says(DEPOSIT, 'TX', /30 days after you give back the home/, /until you give a forwarding address in writing/);
  says(DEPOSIT, 'CT', /21 days after the tenancy ends or 15 days after .{5,70}, whichever is later/);
  says(DEPOSIT, 'WY', /whichever is later/, /30 more days/);
  says(DEPOSIT, 'KS', /whichever is earlier/);
  says(CREDITOR, 'OH', /6 months after the death/, /If the executor sends written notice: that date, or 30 days after the creditor receives it if that is earlier/, /Medicaid recovery: 90 days after the program receives the notice form or 1 year after the death, whichever is later/);
  says(DEPOSIT, 'MI', /within 4 days after you move out/, /you can still claim the deposit/);
  says(DEPOSIT, 'FL', /at least 7 days of written notice/, /unless your written lease says otherwise/, /you keep your right to the deposit/);
  says(DEPOSIT, 'VA', /45 days/, /the itemized list may come 15 days later/);
  says(DEPOSIT, 'FL', /if the landlord claims nothing: 15 days/, /if the landlord claims any of it: 30 days/);
  says(DEPOSIT, 'NC', /30 days/, /60 days/); says(DEPOSIT, 'MT', /30 days/, /within 10 days/);
});

test('teen pages never show a state figure without the federal school-week limit', () => {
  let above = 0;
  for (const [, code, r] of all.filter(([k]) => k === TEEN)) {
    const html = statePage(TEEN, code), page = main(html);
    assert.match(page, /federal limit at 14 and 15 is 3 hours a day and 18 a week in a school week/, code);
    assert.match(page, /Where both apply, the stricter counts/, code);
    assert.ok(/<ul class="facts"><li>The federal limit/.test(html), `${code}: the hours come first`);
    if (r.school.week > 18) { above++; assert.ok(!titleOf(html).includes(String(r.school.week)), `${code}: ${titleOf(html)}`); assert.match(row(TEEN, code).slice(0, 40), /\(above\)/, code); }
  }
  assert.ok(above >= 17, `${above} states above the federal limit`);
  const table = main(subPage(TEEN));
  assert.match(table, /3 hours a day and 18 a week in a school week/); assert.ok(subPage(TEEN).includes(FEDERAL_TEEN.source_url));
});

test('a state without a checked record keeps the page it had, and an unchecked topic keeps its plain list', () => {
  const facts = [{ claim: 'Testland law says the landlord must return the deposit within 30 days.', stateSpecific: true }];
  for (const key of [DEPOSIT, CREDITOR, TEEN]) {
    assert.equal(keptPage(key, 'XX', 'Testland', facts, ctx), null);
    assert.deepEqual(subtopicTable(key, 'en', [{ code: 'XX', facts }], { today: '2026-12-23', date: String }).rows, [{ code: 'XX', fact: null, cells: ['See the state page'] }]);
  }
  for (const key of ['iep/evaluation-timeline', 'iep/transition-planning', 'workplace/overtime-rules', 'executor/small-estate', 'divorce/residency-and-where-to-file']) assert.equal(hasTable(key, 'en'), false, key);
  assert.ok(statePage('iep/evaluation-timeline', 'CT').includes('"FAQPage"'), 'an unchecked page is as it was');
});

test('a record replaces only sentences the page really had, and keeps every other fact', () => {
  for (const key of [DEPOSIT, CREDITOR, TEEN]) {
    const [folder, sub] = key.split('/'), s = model[folder].find((x) => x.data.subtopic === sub);
    for (const st of s.states.filter((x: any) => x.byLang.en)) {
      const r: any = recordOf(key, st.code), facts = st.byLang.en, kept = keptPage(key, st.code, name(st.code), facts, ctx)!;
      assert.ok(r, `${key}/${st.code} has a record`);
      for (const old of r.replaces) assert.equal(facts.filter((f: any) => f.claim.startsWith(old)).length, 1, `${key}/${st.code}: ${old}`);
      assert.equal(facts.filter((f: any) => !kept.facts.includes(f)).length, r.replaces.length, `${key}/${st.code}`);
    }
  }
});

test('a source line shared by a fresh record and an older fact shows the older read', () => {
  let shared = 0;
  for (const key of [DEPOSIT, CREDITOR, TEEN]) {
    const [folder, sub] = key.split('/'), s = model[folder].find((x) => x.data.subtopic === sub);
    for (const st of s.states.filter((x: any) => x.byLang.en)) {
      const kept = keptPage(key, st.code, name(st.code), st.byLang.en, ctx)!, r: any = recordOf(key, st.code);
      const reads = kept.facts.filter((f: any) => f.source_url === r.source_url).map((f: any) => String(f.verifiedOn)).sort();
      if (reads[0] === reads.at(-1)) continue;
      shared++;
      const long = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }), day = long(reads[0]);
      const line = statePage(key, st.code).replace(/&amp;/g, '&').split('<ol class="sources">')[1].split('</li>').find((x) => x.includes(`href="${r.source_url}"`))!;
      assert.ok(main(statePage(key, st.code)).includes(`Sources checked ${day}`) || line.includes(day), `${key}/${st.code}: ${day}`);
      assert.ok(!line.includes(long(reads.at(-1)!)), `${key}/${st.code}: an older fact does not borrow the newer read's date`);
    }
  }
  assert.ok(shared > 0, 'at least one page shares a source');
});

test('worked examples count each rule from its own named day, and the joiner picks the date', () => {
  const ex = (key: string, code: string) => workedExample(recordOf(key, code), ctx.day, ctx.date);
  assert.equal(ex(DEPOSIT, 'CT'), 'If the tenancy ends on 2027-03-01, 21 days later is 2027-03-22. If the landlord gets your forwarding address in writing on 2027-03-10, 15 days later is 2027-03-25. The later date counts: 2027-03-25.');
  assert.match(ex(CREDITOR, 'MD')!, /If the person dies on 2027-03-01, 6 months later is 2027-09-01\..*on 2027-03-10, 2 months later is 2027-05-10\. The earlier date counts: 2027-05-10\./);
  assert.match(ex(DEPOSIT, 'RI')!, /The latest date counts: 2027-04-08/);
  assert.match(ex(DEPOSIT, 'TX')!, /^If you give back the home on 2027-03-01, 30 days later is 2027-03-31\. The other conditions above/);
  assert.equal(ex(DEPOSIT, 'AZ'), null, 'business days are not counted');
  assert.equal(ex(DEPOSIT, 'ME'), null, 'half a rule is not counted');
  assert.match(main(statePage(DEPOSIT, 'TX')), /A worked example If you give back the home on March 1, \d{4}, 30 days later is March 31/);
});

test('EEOC rows keep the shorter age-claim limit, and wage rows say whose rate it is', () => {
  for (const code of ['IN', 'NC', 'SD']) assert.match(row(EEOC, code), /^300 days 180 days/, code);
  for (const code of ['AL', 'AR', 'MS']) assert.match(row(EEOC, code), /^180 days 180 days/, code);
  assert.match(main(subPage(EEOC)), /not state agency ones/);
  const WAGE = 'workplace/minimum-wage', basic = (code: string, usd: string) => subtopicTable(WAGE, 'en', [{ code, facts: [{ claim: '', rate: { kind: 'basic', usd } }] }], { today: '2026-12-23', date: String }).rows[0].cells[0];
  assert.match(basic('NY', '17.00'), /New York City.*\$16\.00 elsewhere/);
  assert.match(basic('OR', '15.55'), /\$16\.80 Portland metro.*\$14\.55/);
  assert.equal(basic('NY', '18.00'), '$18.00', 'a note is not carried over to a new rate');
  assert.match(row(WAGE, 'NY'), /New York City/);
});

test('kept pages drop the shared questions, keep "not legal advice", and link only tools that exist', () => {
  let kept = 0;
  for (const p of pages.filter((x) => x.state?.lang === 'en' && KEPT_KEYS.includes(`${x.state.folder}/${x.state.subtopic}`))) {
    const html = files[p.file]; kept++;
    assert.ok(!html.includes('"FAQPage"'), p.path); assert.match(main(html), /Not legal advice/, p.path);
    const tool = /<a class="btn" href="(\/tools\/[^"]+)">/.exec(html)?.[1];
    if (tool) assert.ok(files[`${tool.slice(1)}.html`], `${tool} is a real page`);
    assert.ok((html.match(/<blockquote/g) ?? []).length <= 1, p.path);
  }
  assert.ok(kept > 150, `${kept} kept pages`);
});
