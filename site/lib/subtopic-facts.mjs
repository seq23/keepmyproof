// What each state shows in a subtopic page's table, and what a kept state page leads with.
//
// LEGAL FACTS are never picked out of a sentence by a word rule (review of #177: that printed "24 months" for
// Washington creditors and dropped "the earlier of" in Maryland). Each comes from one checked record in
// ../data/legal-records.json, and this file only prints it: a period is always printed with the day it runs
// from, its joiner and its conditions. A state or topic without a record keeps the plain wording.
// Directory facts (an office's city, an agency's phone, a price the CDC lists) are read from the fixed
// sentences our own facts files write them in.
import { readFileSync } from 'node:fs';

const RECORDS = JSON.parse(readFileSync(new URL('../data/legal-records.json', import.meta.url), 'utf8'));
export const DEPOSIT = 'tenant/security-deposit-return-deadline', CREDITOR = 'executor/creditor-claims-deadlines',
  TEEN = 'workplace/teen-work-hours-and-permits', EEOC = 'workplace/discrimination-complaint-deadlines';
const WAGE_KEY = 'workplace/minimum-wage';
export const FEDERAL_TEEN = RECORDS['federal/teen-hours'];
/** The checked record of a state, or null: then the page says nothing beyond its plain facts. */
export const recordOf = (key, code) => RECORDS[key]?.[code] ?? null;

const uniq = (xs) => [...new Set(xs)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const listOf = (xs, word) => (xs.length < 3 ? xs.join(` ${word} `) : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`);
const sentence = (s) => (/[.!?]$/.test(s) ? s : `${s}.`);

// ---------- periods ----------

const span = (p) => `${p.n} ${p.kind ? `${p.kind} ` : ''}${p.unit}${p.n === 1 ? '' : 's'}`;
/** "30 days after the tenancy ends"; "6 months after A or 2 months after B, whichever is earlier". Throws rather than print a pair without its joiner. */
export function periodText(rule) {
  if (rule.text) return rule.text;
  const ps = rule.parts;
  if (!ps.every((p) => p.n && p.unit && p.after)) throw Error('LEGAL_RECORD: a period without the day it runs from');
  if (ps.length === 1) return `${span(ps[0])} after ${ps[0].after}`;
  if (!['later', 'earlier'].includes(rule.join)) throw Error('LEGAL_RECORD: two periods without "later" or "earlier"');
  const word = ps.length > 2 ? { later: 'latest', earlier: 'earliest' }[rule.join] : rule.join;
  if (new Set(ps.map(span)).size === 1) return `${span(ps[0])} after ${listOf(ps.map((p) => p.after), 'or')}, whichever is ${word}`;
  return `${listOf(ps.map((p) => `${span(p)} after ${p.after}`), 'or')}, whichever is ${word}`;
}
const same = (a, b) => a.n === b.n && a.unit === b.unit && a.after === b.after;
/** A second rule that repeats the first one's date says "that date, or … if that is later": the same rule in fewer words. */
function ruleText(r, i, all) {
  const base = i && r.join && all[0].parts?.length === 1 ? all[0].parts[0] : null, rest = base && r.parts.filter((p) => !same(p, base));
  const text = rest?.length === 1 && r.parts.length === 2 ? `that date, or ${periodText({ parts: rest })} if that is ${r.join}` : periodText(r);
  return `${r.label ? `${r.label}: ` : ''}${text}`;
}
/** Every rule and every note of a record, as sentences. Nothing in the record is left out. */
export const recordText = (rec) => [...rec.rules.map((r, i, all) => sentence(cap(ruleText(r, i, all)))), ...(rec.notes || [])].join(' ');
/** The same record one rule or note at a time, each complete on its own, for the facts list. */
export const recordLines = (rec) => [...rec.rules.map((r) => sentence(cap(`${r.label ? `${r.label}: ` : ''}${periodText(r)}`))), ...(rec.notes || [])];
/** The one period a title may carry: the only rule, with no label, joiner or note that a title would drop. */
const soleRule = (rec) => (rec.rules.length === 1 && !rec.notes?.length && !rec.rules[0].label && !rec.rules[0].text && rec.rules[0].parts.length === 1 ? rec.rules[0] : null);

const addSpan = (iso, p) => {
  const t = new Date(`${iso}T12:00:00Z`);
  if (p.unit === 'year') t.setUTCFullYear(t.getUTCFullYear() + p.n); else if (p.unit === 'month') t.setUTCMonth(t.getUTCMonth() + p.n);
  else t.setUTCDate(t.getUTCDate() + p.n * (p.unit === 'week' ? 7 : 1));
  return t.toISOString().slice(0, 10);
};
/**
 * The counting done once. Each period counts from its own named day; where two apply, both are counted and the
 * joiner picks. null when a rule cannot be counted on a calendar, so no example ever shows half a rule.
 */
export function workedExample(rec, day, date) {
  if (rec.rules.some((r) => r.text || r.parts.some((p) => p.kind))) return null;
  const lines = rec.rules.map((r, n, all) => {
    const head = all.length > 1 ? `${['First', 'Second', 'Third'][n]} rule: ` : '', open = head ? 'if' : 'If';
    const ends = r.parts.map((p, i) => { const from = addSpan(day, { n: 9 * i, unit: 'day' }); return { p, from, end: addSpan(from, p) }; });
    const said = ends.map(({ p, from, end }, i) => `${i ? 'If' : open} ${p.event || p.after} on ${date(from)}, ${span(p)} later is ${date(end)}.`).join(' ');
    if (ends.length === 1) return `${head}${said}`;
    const by = ends.map((e) => e.end).sort();
    return `${head}${said} The ${ends.length > 2 ? { later: 'latest', earlier: 'earliest' }[r.join] : r.join} date counts: ${date(r.join === 'later' ? by.at(-1) : by[0])}.`;
  });
  return `${lines.join(' ')}${rec.notes?.length ? ' The other conditions above can change the date.' : ''}`;
}

// ---------- teen hours: the state limit is never shown without the federal one ----------

const pair = (x) => (x.day ? `${x.day} / ${x.week}` : `– / ${x.week}`);
const looser = (own, fed) => (own.day || 0) > fed.day || own.week > fed.week;
const teenCell = (own, fed, days) => `${pair(own)}${days ? ` / ${days}` : ''}${looser(own, fed) ? ' (above)' : ''}`;
const hours = (x) => (x.day ? `${x.day} hours a day and ${x.week} a week` : `${x.week} hours a week`);
const teenText = (rec, S) => `The federal limit at 14 and 15 is ${hours(FEDERAL_TEEN.school)} in a school week. ${S}’s own limit under 16 is ${
  rec.sameAllYear ? `${hours(rec.school)} all year` : `${rec.school.day} and ${rec.school.week} in school weeks, ${rec.other.day ? `${rec.other.day} and ` : ''}${rec.other.week} in others`}, on the U.S. Department of Labor’s table. Where both apply, the stricter counts.${
  rec.daysPerWeek ? ` ${rec.daysPerWeek} days a week at most.` : ''}${rec.notes ? ` ${rec.notes.join(' ')}` : ''}`;
const FEDERAL_CLAIM = `Federal rules also cap weeks without school at ${hours(FEDERAL_TEEN.other)} for ages 14 and 15, with exceptions for some teens, such as high school graduates.`;

// ---------- directory facts, from our own fixed sentences ----------

const got = (facts, re) => { for (const f of facts) { const m = re.exec(f.claim); if (m) return { f, m }; } return null; };
const offices = (facts) => facts.map((f) => [f, /^The (.+?) is in (.+?), [A-Z]{2} \d{5}/.exec(f.claim)]).filter(([, m]) => m);
const cities = (facts) => listOf(uniq(offices(facts).map(([, m]) => m[2].replace(/^ST\. /, 'St. '))), 'and');
const phone = (facts) => got(facts, /phone number (?:of the .+? as|is) (\d{3}-\d{3}-\d{4})/);
const col = (head, re, words = (m) => m[1]) => ({ head, get: (fs) => { const g = got(fs, re); return g && [g.f, words(g.m)]; } });
const AGENCY = [{ head: 'State veterans agency', get: (fs) => { const a = got(fs, /lists the (.+?) as .+? state veterans agency/) || got(fs, /state veterans affairs offices is the (.+?)\.$/); return a && [a.f, a.m[1]]; } },
  { head: 'Phone', get: (fs) => { const p = phone(fs); return p && [p.f, p.m[1]]; } }];

/** Tables of directory facts (English). A column with no answer for a state shows a dash. */
const COLS = {
  'divorce/divorce-records': [col('Price the CDC lists for a copy', /^The CDC lists (\$[\d.]+) (?:as the cost of|for) /)],
  'executor/death-certificates': [col('Price of one certified copy', /(?:certified copy of|death certificate is listed|fee is)\b.*?\$(\d+(?:\.\d\d)?)/, (m) => `$${m[1]}`)],
  'iep/dispute-resolution': [col('Mediations held', /^([\d,]+) special education mediations were held/), col('School year', /mediations were held in .+? in school year (\d{4}-\d\d)/)],
  'iep/early-intervention-to-iep': [col('Eligible children with an IEP by their third birthday', /reported (\d[\d.]*%) of eligible children/)],
  'iep/parent-training-center': [{ head: 'Parent center', get: (fs) => { const a = got(fs, /lists (.+?) as the Parent Training/), b = got(fs, /for .+?, including (.+?)\.$/); return a ? [a.f, a.m[1]] : b && [b.f, `${b.m[1]}, and others`]; } }],
  'va/dd214-and-military-records': AGENCY,
  'va/free-claim-help': AGENCY,
  'va/state-veterans-affairs-office': AGENCY,
  'va/va-regional-office': [{ head: 'Office city', get: (fs) => { const o = offices(fs); return o.length ? [o[0][0], cities(fs)] : null; } },
    col('Street address of the first office', /street address of .+? as (.+?)\.$/)],
};

/** Tables of checked records (English). cells(rec): one string per column. */
const LEGAL = {
  [DEPOSIT]: { heads: ['Deadline and what it depends on'], cells: (r) => [recordText(r)] },
  [CREDITOR]: { heads: ['Deadline for claims from before the death'], cells: (r) => [recordText(r)] },
  [TEEN]: { heads: ['State limit under 16, school weeks: hours a day / a week', 'State limit under 16, other weeks: hours a day / a week'],
    cells: (r) => [teenCell(r.school, FEDERAL_TEEN.school), `${teenCell(r.other, FEDERAL_TEEN.other, r.daysPerWeek)}${r.notes ? `. ${r.notes.join(' ')}` : ''}`],
    note: `Federal limits at ages 14 and 15 are ${hours(FEDERAL_TEEN.school)} in a school week, and ${hours(FEDERAL_TEEN.other)} in other weeks. “Above” marks a state figure higher than the federal one. Where both limits apply, the stricter one counts. A third number is the most days a week the state allows, in school weeks too.`, noteSource: FEDERAL_TEEN },
  [EEOC]: { heads: ['Days to file with the EEOC, counted from the harm', 'Days for an age claim'], cells: (r) => [`${r.days} days`, `${r.ageDays} days`].map((cell, i) => (r.notes && i === (r.notes_column === 'days' ? 0 : 1) ? `${cell}. ${r.notes.join(' ')}` : cell)),
    note: 'These are EEOC limits, not state agency ones. They cover employers with 15 or more employees, or 20 or more for age claims. Equal Pay Act claims follow different rules.' },
};

const WAGE = {
  en: { heads: ['Basic minimum wage now', 'Next change'], fed: (s) => `$7.25 federal (state: $${s})`, from: (usd, d) => `$${usd} from ${d}`, none: 'None listed' },
  es: { heads: ['Salario mínimo básico hoy', 'Próximo cambio'], fed: (s) => `$7.25 federal (estatal: $${s})`, from: (usd, d) => `$${usd} (${d})`, none: 'Ninguno indicado' },
};
// Where the basic rate is not the whole state's or every employer's, the cell says whose it is. `until`: the last
// day the note was true on the official page. New York and Oregon read on the state's own page, 23 Dec 2026.
const WAGE_WHOSE = {
  NY: { rate: '17.00', en: 'New York City, Long Island and Westchester; $16.00 elsewhere', es: 'Ciudad de Nueva York, Long Island y Westchester; $16.00 en el resto' },
  OR: { rate: '15.55', en: 'standard; $16.80 Portland metro, $14.55 nonurban counties', es: 'estándar; $16.80 área de Portland, $14.55 condados no urbanos' },
  MT: { rate: '10.85', en: 'businesses with over $110,000 in yearly sales', es: 'negocios con más de $110,000 en ventas al año' },
  OH: { rate: '11.00', en: 'employers with $405,000 or more in yearly receipts', es: 'empleadores con $405,000 o más de ingresos al año' },
  OK: { rate: '7.25', en: '10 or more full-time employees at one location, or over $100,000 in yearly sales', es: '10 o más empleados de tiempo completo en un lugar, o más de $100,000 en ventas al año' },
};
/** The wage row reads the dated `rate` data, so it works in both languages. A state rate under $7.25 shows the federal one its claim names. */
function wageRow(code, facts, today, l, date) {
  const w = WAGE[l], basic = facts.filter((f) => [].concat(f.rate?.kind || [])[0] === 'basic'), now = basic.find((f) => !(f.rate.from > today));
  if (!now) return null;
  const next = basic.filter((f) => f.rate.from > today && f.rate.usd !== now.rate.usd).sort((a, b) => a.rate.from.localeCompare(b.rate.from))[0];
  const whose = WAGE_WHOSE[code]?.rate === now.rate.usd ? ` (${WAGE_WHOSE[code][l]})` : '';
  return { fact: now, cells: [Number(now.rate.usd) < 7.25 ? w.fed(now.rate.usd) : `$${now.rate.usd}${whose}`, next ? w.from(next.rate.usd, date(next.rate.from)) : w.none] };
}

/** English topics with records or directory facts, plus the wage table in Spanish (its figures are data). */
export const hasTable = (key, lang) => (lang === 'en' && (key in COLS || key in LEGAL)) || (key === WAGE_KEY && (lang === 'en' || lang === 'es'));

const PLAIN = { en: 'See the state page', es: 'Vea la página del estado' };
/** { heads, note, noteSource, rows: [{ code, fact, cells }] }. A state with no record or figure has fact null and points to its own page. */
export function subtopicTable(key, lang, states, { today, date }) {
  const legal = LEGAL[key], cols = COLS[key], heads = key === WAGE_KEY ? WAGE[lang].heads : legal ? legal.heads : cols.map((c) => c.head);
  const rows = states.map(({ code, facts }) => {
    if (key === WAGE_KEY) { const r = wageRow(code, facts, today, lang, date); if (r) return { code, ...r }; }
    else if (legal) { const r = recordOf(key, code); if (r) return { code, fact: { ...r, verifiedOn: r.checked }, cells: legal.cells(r) }; }
    else { const hit = cols.map((c) => c.get(facts)); if (hit.some(Boolean)) return { code, fact: hit.find(Boolean)[0], cells: hit.map((h) => h?.[1] ?? '–') }; }
    return { code, fact: null, cells: [PLAIN[lang]] };
  });
  return { heads, note: legal?.note, noteSource: legal?.noteSource, rows };
}

// ---------- the kept state pages (English) ----------

const titled = (n, ...wordings) => (n ? wordings.map((w) => `${w}: ${n}`) : []);
/** A record as facts of the page: the lead line first, each with its official source and the day it was read. */
const asFacts = (rec, ...claims) => claims.map(([claim, src = rec]) => ({ claim, source_name: src.source_name, source_url: src.source_url, quote: src.quote, verifiedOn: src.checked, stateSpecific: src === rec || !!src.ownState }));
const deadlinePage = (what) => ({
  whole: (rec, S) => `${S} ${what}. ${recordText(rec)}`,
  // A line that rests on another section of the same law links that section (line_sources, by line number).
  facts: (rec, S) => asFacts(rec, ...recordLines(rec).map((x, i) => [i ? x : `${S} ${what}. ${x}`, rec.line_sources?.[i] ? { ...rec, ...rec.line_sources[i], ownState: true } : rec])),
  title: (S, rec) => { const r = soleRule(rec); return titled(r && periodText(r), `${S} ${what}`, `${S} ${what.replace(/ (?:return )?deadline$/, '')}`, `${S} ${what.replace(/^security | (?:return )?deadline$/g, '')}`); },
  near: (rec) => { const r = soleRule(rec); return r && periodText(r); },
  example: (rec, day, date) => workedExample(rec, day, date), quote: true,
});
/** Pages built on a checked record. No record for the state: the page is exactly what it was. */
const KEPT_LEGAL = {
  [DEPOSIT]: deadlinePage('security deposit return deadline'),
  [CREDITOR]: { ...deadlinePage('creditor claim deadline'), tool: 'deadline-creditor-claims' },
  [TEEN]: {
    facts: (rec, S) => asFacts(rec, [teenText(rec, S)]),
    after: () => asFacts(FEDERAL_TEEN, [FEDERAL_CLAIM]),
    // A state figure looser than the federal one never stands in a title.
    title: (S, rec) => (looser({ day: 0, week: rec.school.week }, FEDERAL_TEEN.school) ? titled(`federal limit ${FEDERAL_TEEN.school.week} a school week`, `${S} teen work hours`, `${S} teen hours`) : titled(`${rec.school.week} a school week under 16`, `${S} teen work hours`, `${S} teen hours`)),
    near: (rec) => `${Math.min(rec.school.week, FEDERAL_TEEN.school.week)} hours a school week`,
  },
};
/** Pages built on directory facts. shared(ctx): an example that is the same in every state, so it is written once, on the subtopic page. */
const KEPT_DIRECTORY = {
  'va/dd214-and-military-records': {
    title: (S, fs) => titled(phone(fs)?.m[1], `Get your DD214 in ${S}, state veterans agency`, `DD214 in ${S}, state veterans agency`, `DD214 in ${S}, veterans agency`),
    near: (fs) => phone(fs)?.m[1],
    shared: ({ facts, day, date }) => (got(facts, /before 90 days have passed/) ? `The National Archives asks you not to follow up on a request before 90 days have passed. For a request sent on ${date(day)}, that is ${date(addSpan(day, { n: 90, unit: 'day' }))}.` : null),
  },
  'va/va-regional-office': {
    lead: (fs) => offices(fs).flatMap(([f, m]) => [fs.find((x) => x.claim.startsWith('VA lists the street address') && x.claim.includes(m[1])), f]),
    title: (S, fs) => titled(offices(fs).length && cities(fs), `VA regional benefit office in ${S}`, `VA regional office in ${S}`, `${S} VA regional office`),
    near: (fs) => (offices(fs).length ? cities(fs) : null),
  },
};
export const KEPT_KEYS = [...Object.keys(KEPT_LEGAL), ...Object.keys(KEPT_DIRECTORY)];
export const sharedExample = (key, ctx) => KEPT_DIRECTORY[key]?.shared?.(ctx) || null;

/** What a kept page adds, or null for a page that stays as it was. `whole`: the lead claim, which no summary may clip. */
export function keptPage(key, code, S, facts, { day, date }) {
  const L = KEPT_LEGAL[key], D = KEPT_DIRECTORY[key];
  if (L) {
    const rec = recordOf(key, code); if (!rec) return null;
    const own = L.facts(rec, S), whole = L.whole?.(rec, S) ?? own[0].claim;
    // The record says in full what these older sentences said in part.
    const rest = [...facts.filter((f) => !rec.replaces.some((r) => f.claim.startsWith(r))), ...(L.after?.() || [])];
    return { facts: [...own, ...rest], whole, answer: [whole, ...rest.map((f) => f.claim)], title: L.title(S, rec), near: L.near(rec), example: L.example?.(rec, day, date) || null, quote: L.quote ? own[0] : null, tool: L.tool };
  }
  return D ? { facts: uniq([...(D.lead?.(facts) || []).filter(Boolean), ...facts]), whole: null, title: D.title(S, facts), near: D.near(facts), example: null, quote: null } : null;
}

/** Every example counts from 1 March of the coming year: a plain date, never a deadline of the reader's. */
export const exampleDay = (today) => `${Number(today.slice(0, 4)) + 1}-03-01`;
