import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { renderAll } from '../site/build.mjs';
import { EVENTS } from '../site/tools.mjs';

// The deadline calculators count each period from its own starting event (23 Dec 2026). The built page
// and the shipped tools-client.js are run together in a very small stand-in for the browser.
const { files } = renderAll() as { files: Record<string, string> };
const client = readFileSync(new URL('../site/tools-client.js', import.meta.url), 'utf8');
const read = (p: string) => JSON.parse(readFileSync(new URL(`../site/data/${p}`, import.meta.url), 'utf8'));

const CREDITOR = 'tools/creditor-claim-period-calculator.html', CREDITOR_ES = 'es/herramientas/calculadora-plazo-reclamos-acreedores.html';
const DISCRIMINATION = 'tools/discrimination-filing-deadline-calculator.html';

class El {
  children: (El | string)[] = []; on: Record<string, (() => void)[]> = {}; className = ''; id = ''; type = ''; value = ''; href = ''; rel = ''; dataset: Record<string, string> = {};
  constructor(public tag = 'div') {}
  get textContent(): string { return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
  set textContent(s: string) { this.children = s === '' ? [] : [s]; }
  appendChild(c: El) { this.children.push(c); return c; }
  append(...c: (El | string)[]) { this.children.push(...c); }
  addEventListener(name: string, fn: () => void) { (this.on[name] ||= []).push(fn); }
  fire(name: string) { for (const fn of this.on[name] || []) fn(); }
  all(tag: string): El[] { return this.children.flatMap((c) => (typeof c === 'string' ? [] : [...(c.tag === tag ? [c] : []), ...c.all(tag)])); }
  lines(cls?: string): string[] { return this.all('p').filter((p) => cls === undefined || p.className === cls).map((p) => p.textContent); }
}

function open(path: string, lang = 'en') {
  const script = (id: string) => new RegExp(`id="${id}">([\\s\\S]*?)</script>`).exec(files[path])![1];
  const root = new El(); root.dataset.tool = 'calc';
  const nodes: Record<string, El> = { '[data-tool]': root, '#tool-strings': new El(), '#calc-data': new El(), '#calc-state': new El('select'), '#calc-dates': new El(), '#calc-out': new El() };
  nodes['#tool-strings'].textContent = script('tool-strings');
  nodes['#calc-data'].textContent = script('calc-data');
  const document = { documentElement: { lang }, querySelector: (s: string) => nodes[s] ?? null, querySelectorAll: () => [], createElement: (tag: string) => new El(tag) };
  vm.runInNewContext(client, { document, location: { origin: 'https://keepmyproof.app' }, URL, console });
  const dates = () => nodes['#calc-dates'].all('input');
  return {
    data: JSON.parse(script('calc-data')) as Record<string, any[]>,
    out: nodes['#calc-out'],
    asked: () => nodes['#calc-dates'].all('label').map((l) => l.textContent),
    keys: () => dates().map((i) => i.id.replace('calc-', '')),
    state(code: string) { nodes['#calc-state'].value = code; nodes['#calc-state'].fire('change'); },
    type(key: string, value: string) { const i = dates().find((x) => x.id === `calc-${key}`); assert.ok(i, `a date box for ${key}`); i.value = value; i.fire('input'); },
    results: () => nodes['#calc-out'].lines('price'),
    text: () => nodes['#calc-out'].textContent,
  };
}

test('Michigan: death and publication on different days each count only their own periods', () => {
  const c = open(CREDITOR); c.state('MI');
  assert.deepEqual(c.keys(), ['death', 'publication', 'notice_sent', 'pr_learns']);
  assert.deepEqual(c.asked().slice(0, 3), ['Date of death', 'Date the notice was published', 'Date the notice was mailed or delivered to the creditor']);
  c.type('death', '2026-01-10');
  assert.deepEqual(c.results(), ['Wednesday, January 10, 2029: 3 years, counted from the date of death, Saturday, January 10, 2026.']);
  c.type('publication', '2026-05-01');
  assert.deepEqual(c.results(), [
    'Tuesday, September 1, 2026: 4 months, counted from the date the notice was published, Friday, May 1, 2026.',
    'Wednesday, January 10, 2029: 3 years, counted from the date of death, Saturday, January 10, 2026.',
  ]);
  assert.match(c.text(), /Educational only\. Not legal advice\. Confirm your date with the agency, court, school or a lawyer\./);
});

test('a later-of-two-dates rule gives its combined date only when both dates are in', () => {
  const c = open(CREDITOR); c.state('MI');
  c.type('publication', '2026-05-01');
  assert.match(c.text(), /This rule takes the later of two dates\. Enter both to see it\./);
  assert.equal(c.results().length, 1, 'the published-notice rule only');
  c.type('notice_sent', '2026-05-10');
  assert.equal(c.results()[1], 'Tuesday, September 1, 2026: 4 months, counted from the date the notice was published, Friday, May 1, 2026.');
  assert.match(c.text(), /This rule takes the later of two dates\. The other one is Wednesday, June 10, 2026: 1 month, counted from the date the notice was mailed or delivered to the creditor, Sunday, May 10, 2026\./);
  c.type('notice_sent', '2026-12-01'); // now the mailed notice ends later
  assert.match(c.results()[1], /^Friday, January 1, 2027: 1 month, counted from the date the notice was mailed/);
});

test('Ohio: an earlier-of-two-dates rule takes the earlier, and says so', () => {
  const c = open(CREDITOR); c.state('OH');
  c.type('death', '2026-03-15');
  assert.match(c.text(), /This rule takes the earlier of two dates\. Enter both to see it\./);
  c.type('notice_received', '2026-04-01');
  assert.ok(c.results().some((r) => r.startsWith('Friday, May 1, 2026: 30 days, counted from the date the creditor received the notice')), c.results().join('\n'));
});

test('a state with one starting event asks for one date', () => {
  const probe = open(DISCRIMINATION);
  const code = Object.keys(probe.data).find((k) => probe.data[k].some((r) => r.p.length) && new Set(probe.data[k].flatMap((r) => r.p.map((p: any) => p.from))).size === 1)!;
  probe.state(code);
  assert.deepEqual(probe.keys(), ['act']);
  assert.equal(probe.asked()[0], EVENTS.act.en[0]);
  probe.type('act', '2026-05-01');
  assert.ok(probe.results().length > 0);
  for (const r of probe.results()) assert.match(r, /counted from .+, Friday, May 1, 2026\.$/);
});

test('a date left blank, cleared or half typed gives no result', () => {
  const c = open(CREDITOR); c.state('MI');
  assert.deepEqual(c.results(), []);
  assert.match(c.text(), /4 months after publication/, 'the rule still shows in words');
  c.type('death', '2026-01-10');
  c.type('death', '');
  assert.deepEqual(c.results(), []);
  c.type('death', '0020-01-10');
  assert.deepEqual(c.results(), []);
});

test('dates typed for one state are not reused for another event, and stay when the state changes back', () => {
  const c = open(CREDITOR); c.state('MI');
  c.type('publication', '2026-05-01');
  c.state('OH');
  assert.ok(!c.keys().includes('publication'));
  assert.deepEqual(c.results(), [], 'Ohio asks for other events, so the publication date counts nothing');
  c.state('MI');
  assert.equal(c.results().length, 1);
});

test('leap day and month ends end on the last day of the month', () => {
  const c = open(CREDITOR); c.state('WA');
  c.type('death', '2028-02-29');
  assert.deepEqual(c.results(), ['Thursday, February 28, 2030: 24 months, counted from the date of death, Tuesday, February 29, 2028.']);
  c.state('WI');
  assert.ok(c.results().some((r) => r.startsWith('Tuesday, February 28, 2034: 6 years')), c.results().join('\n'));
  c.state('MI');
  c.type('death', '');
  c.type('publication', '2026-10-31');
  assert.match(c.results()[0], /^Sunday, February 28, 2027: 4 months/);
  c.type('publication', '2027-10-31');
  assert.match(c.results()[0], /^Tuesday, February 29, 2028: 4 months/);
});

test('a rule the source does not tie to one day is shown in words with no date', () => {
  const c = open(CREDITOR); c.state('ND');
  assert.match(c.text(), /3 months after first publication and mailing/);
  assert.deepEqual(c.keys(), ['death', 'performance_due']);
  c.type('death', '2026-01-10');
  assert.deepEqual(c.results(), ['Wednesday, January 10, 2029: 3 years, counted from the date of death, Saturday, January 10, 2026.']);
  assert.match(c.text(), /No date is worked out for this rule\. Read the source\./);
});

test('the Spanish calculator asks and answers in Spanish, with the same dates', () => {
  const c = open(CREDITOR_ES, 'es'); c.state('MI');
  assert.equal(c.asked()[0], 'Fecha de la muerte');
  c.type('death', '2026-01-10');
  assert.deepEqual(c.results(), ['miércoles, 10 de enero de 2029: 3 años, contando desde la fecha de la muerte, sábado, 10 de enero de 2026.']);
  assert.match(c.text(), /Acreedores que la sucesión conoce: 1 mes después de que se envíe el aviso o 4 meses después de la publicación, lo que ocurra más tarde\./);
  assert.match(c.text(), /Solo informativo\. No es asesoría legal\./);
  const en = open(CREDITOR);
  assert.deepEqual(Object.values(c.data).flat().map((r) => r.p), Object.values(en.data).flat().map((r) => r.p));
});

test('every period in the data names its starting event', () => {
  const periods: [string, any][] = [];
  const folders = ['executor/creditor-claims-deadlines', 'iep/evaluation-timeline', 'workplace/discrimination-complaint-deadlines'];
  const records = read('legal-records.json');
  const DURATION = /\b(\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|twelve|thirty|sixty|ninety)(?:\s*\(\d+\))?[\s-]+(calendar\s+|school\s+|business\s+|working\s+|instructional\s+)?(days?|months?|years?)\b/i;
  const missing: string[] = [];
  for (const folder of folders) {
    for (const [code, st] of Object.entries<any>(read(`facts/${folder}.json`).states)) {
      const replaced = records[folder]?.[code]?.rules ? records[folder][code].replaces || [] : [];
      for (const f of st.facts) {
        if (DURATION.test(f.claim_en) && !f.periods && !replaced.some((x: string) => f.claim_en.startsWith(x))) missing.push(`${folder} ${code}: ${f.claim_en}`);
        for (const p of f.periods || []) periods.push([`${folder} ${code}`, p]);
      }
    }
  }
  for (const f of read('tool-facts.json').facts) {
    if (DURATION.test(f.claim_en) && /va-intent/.test(f.tool) && !f.periods) missing.push(`${f.tool}: ${f.claim_en}`);
    for (const p of f.periods || []) periods.push([f.tool, p]);
  }
  for (const [code, rec] of Object.entries<any>(records['executor/creditor-claims-deadlines'])) {
    for (const r of rec.rules) for (const p of r.parts || []) periods.push([`record ${code}`, p]);
    for (const n of rec.note_periods || []) for (const p of n.parts) periods.push([`record ${code}`, p]);
  }
  assert.deepEqual(missing, [], 'a fact states a period and nothing says what day it runs from');
  assert.ok(periods.length > 250, `${periods.length} periods read`);
  // `from: null` is the one way to say "the source does not settle the day": words only.
  assert.deepEqual(periods.filter(([, p]) => p.from === null).map(([w]) => w), ['record ND']);
  for (const [where, p] of periods.filter(([, x]) => x.from !== null)) {
    assert.ok(EVENTS[p.from as keyof typeof EVENTS], `${where}: "${p.from}" is a known event`);
  }
});

test('the English Michigan page states the 28-day send-notice rule and the Spanish Ohio page the 30-day written-notice rule', () => {
  assert.match(files['executor/creditor-claims-deadlines/michigan.html'], /must be sent notice within 28 days/);
  const en = files['executor/creditor-claims-deadlines/ohio.html'], es = files['es/albacea/plazos-para-que-los-acreedores-reclamen-contra/ohio.html'];
  assert.match(en, /30 days after the creditor receives it/);
  assert.match(es, /dentro de treinta días después de que el reclamante lo reciba o seis meses después de la muerte, lo que ocurra primero/);
});
