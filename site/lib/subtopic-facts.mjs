// The one fact each state shows in a subtopic page's table, and what a kept state page leads with.
//
// WHY (22 Dec 2026, search recovery): the subtopic pages were bare lists of 51 state names and the state
// pages were near copies of each other. A cell holds only words and numbers its verified claim states: a rule
// reads the claim, and a claim no rule reads is shown whole. Nothing here is typed by hand per state.
import { durations } from '../tools.mjs';

const SMALL = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, eleven: 11, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, forty: 40, fifty: 50 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60 };
const uniq = (xs) => [...new Set(xs)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const first = (facts, ...res) => { for (const re of res) { const f = facts.find((x) => re.test(x.claim)); if (f) return f; } return null; };
const got = (facts, re) => { for (const f of facts) { const m = re.exec(f.claim); if (m) return { f, m }; } return null; };

/** Days, weeks, months and years a claim states, spelled numbers included ("twenty-one days", "three weeks"). */
export function spans(claim) {
  const t = String(claim).toLowerCase()
    .replace(/\b(twenty|thirty|forty|fifty|sixty)-(one|two|three|four|five|six|seven|eight|nine)\b/g, (_, a, b) => String(TENS[a] + SMALL[b]))
    .replace(/\b(eleven|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|forty|fifty)\b/g, (w) => String(SMALL[w]))
    .replace(/\b(\d+|one|two|three|four|five|six|seven|eight|nine)\s+weeks?\b(?! in a row)/g, (_, n) => `${(SMALL[n] || Number(n)) * 7} days`);
  // Days that skip weekends or holidays are not calendar days, whatever the noun says.
  const skip = /not counting weekends|excluding (?:saturdays|weekends)/.test(t);
  return durations(t).map((d) => (skip && d.unit === 'day' ? { ...d, kind: 'business' } : d));
}
const unitWord = (d) => `${d.kind === 'calendar' ? '' : `${d.kind} `}${d.unit}${d.n === 1 ? '' : 's'}`;
/** "30 days", "21 or 45 days", "4 months or 60 days". null when the claims state none, or more than two. */
export function spanText(ds) {
  const list = [...new Map(ds.map((d) => [`${d.n} ${unitWord(d)}`, d])).values()];
  if (!list.length || list.length > 2) return null;
  if (list.length === 2 && unitWord(list[0]) === unitWord(list[1])) { const [a, b] = list.sort((x, y) => x.n - y.n); return `${a.n} or ${b.n} ${unitWord(b)}`; }
  return list.map((d) => `${d.n} ${unitWord(d)}`).join(' or ');
}

// The rule a reader came for, not a side rule: when creditors must present claims; when the deposit comes back.
const CREDITOR = { is: /creditors?\b.*\b(?:must|to) (?:present|file)|creditors file claims|claims? (?:must be|deadline is|that arose before)|present the claim|present their claims/i,
  not: /arise at or after|arise after|based on a contract|conduct or contract|object|insurance|Medicaid|once a week|allow or reject|Health Care|not reasonably ascertainable/i };
const DEPOSIT = { is: /\b(?:return|refund|itemiz|balance|accounting|statement|list\b|deposit is due|mail the deposit|tell the tenant|written notice)/i,
  not: /\blimits\b|utilities deposit|liable|double|forfeit|damages for|may sue|times the|misses|tenancy starts|condition of the home|estimated cost|says to give the landlord|recover/i };
const ruled = (facts, r) => facts.filter((f) => f.stateSpecific !== false && r.is.test(f.claim) && !r.not.test(f.claim) && spans(f.claim).length);
const creditor = (facts) => ruled(facts, CREDITOR).slice(0, 1);
const deposit = (facts) => ruled(facts, DEPOSIT);
const ruleSpan = (rows) => spanText(rows.flatMap((f) => spans(f.claim)));

const evalFact = (facts) => first(facts, /evaluation timeline as /, /uses the federal \d+-day/, /has set its own timeline/);
const evalDays = (f) => (f && !/has set its own/.test(f.claim) ? spans(f.claim.replace(/school working days/, 'school days').replace(/(\d+)-day/, '$1 days'))[0] : null);
const evalText = (f, d) => `${d.n} ${/calendar days/.test(f.claim) ? 'calendar days' : /school working days/.test(f.claim) ? 'school working days' : unitWord(d)}`;
const teen = (facts) => {
  const f = first(facts, /maximum work hours for minors under sixteen/);
  if (!f) return null;
  const hs = [...f.claim.matchAll(/(\d+) hours a day and (\d+) hours a week/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const split = /non-school/.test(f.claim), school = split ? hs[1] : hs[0];
  return hs[0] && school ? { f, other: hs[0], school, split } : null;
};
const offices = (facts) => facts.map((f) => [f, /^The (.+?) is in (.+?), [A-Z]{2} \d{5}/.exec(f.claim)]).filter(([, m]) => m);
const joinAnd = (xs) => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const phone = (facts) => got(facts, /phone number (?:of the .+? as|is) (\d{3}-\d{3}-\d{4})/);
const planning = (facts) => {
  const age = got(facts, /report names age (\d+)/), grade = got(facts, /ties transition planning to (.+?)\.$/), early = first(facts, /begin at an age younger than 16/), none = first(facts, /do not require IEP transition planning/);
  return age ? [age.f, `Age ${age.m[1]}`] : grade ? [grade.f, cap(grade.m[1])] : early ? [early, 'Before age 16'] : none && [none, 'By age 16'];
};

/** The fact shown whole, without the opening words the table's own first column or heading (`said`) already gives. */
function sentence(f, state, said) {
  const lead = [`In ${state}, `, `${state} law says that `, `${state} law says `].find((x) => f.claim.startsWith(x)) || '';
  return cap(cap(f.claim.slice(lead.length)).replace(said || /^$/, ''));
}
const WHAT = 'What the official source says';
const TIME = /\b(?:\d+|one|two|three|four|six|nine|twelve|thirty|sixty|ninety)[\s-](?:full )?(?:days?|weeks?|months?|years?)\b/i;
const col = (head, re, words = (m) => m[1]) => ({ head, get: (fs) => { const g = got(fs, re); return g && [g.f, words(g.m)]; } });
const sayAs = (head, said, ...res) => [{ head, get: (fs, S) => { const f = first(fs, ...res) || fs.find((x) => x.stateSpecific !== false) || fs[0]; return [f, sentence(f, S, said)]; } }];
const say = (...res) => sayAs(WHAT, null, ...res);
const deadline = (rows, head = WHAT, said) => [{ head: 'Deadline', get: (fs) => { const r = rows(fs), t = ruleSpan(r); return t && [r[0], t]; } },
  { head, get: (fs, S) => { const [r] = rows(fs); return r && [r, sentence(r, S, said)]; } }];
const AGENCY = [{ head: 'State veterans agency', get: (fs) => { const a = got(fs, /lists the (.+?) as .+? state veterans agency/) || got(fs, /state veterans affairs offices is the (.+?)\.$/); return a && [a.f, a.m[1]]; } },
  { head: 'Phone', get: (fs) => { const p = phone(fs); return p && [p.f, p.m[1]]; } }];

/** Columns per subtopic (English). A column with no answer for a state shows a dash; a row with none shows the fact whole. */
const COLS = {
  'divorce/child-support-guidelines': say(/\b(?:ends?|until|stops?)\b.*\b(?:1[89]|2[0-3])\b/i, /income shares|percent|formula/i),
  'divorce/custody-and-parenting-plans': say(/parenting (?:plan|class|course)/i),
  'divorce/divorce-records': [{ head: WHAT, get: (fs, S) => { const g = got(fs, /^The CDC lists (\$[\d.]+) (?:as the cost of|for) (.+)$/), [c] = say(/\$\d/); return g ? [g.f, `${g.m[1]} for ${g.m[2].replace('a divorce record copy', 'a copy')}`] : c.get(fs, S); } }],
  'divorce/protective-orders': say(/\blasts?\b.*(?:day|month|year)/i, /\bhearing\b.*\bdays?\b/i, /\b(?:fee|cost)\b/i),
  'divorce/residency-and-where-to-file': say(/^(?!Children).*\b(?:lived?|resid\w+|domicil\w+)\b.*\b(?:days?|weeks?|months?|years?)\b/i),
  'executor/creditor-claims-deadlines': deadline(creditor),
  'executor/death-certificates': [col('Price of one certified copy', /(?:certified copy of|death certificate is listed|fee is)\b.*?\$(\d+(?:\.\d\d)?)/, (m) => `$${m[1]}`)],
  'executor/executor-duties': sayAs('What the executor (personal representative) must do', /^The personal representative must /, /^(?!.*safe-deposit)(?:.*inventory.*\b(?:days?|months?)\b|.*\b(?:days?|months?)\b.*inventory)/i, TIME),
  'executor/probate-process': say(TIME),
  'executor/small-estate': say(/\$[\d,]{4,}/, TIME, /affidavit (?:is|can|lets|may)|simplified/i),
  'executor/transfer-on-death-deed': say(/record/i),
  'iep/dispute-resolution': [col('Mediations held', /^([\d,]+) special education mediations were held/), col('School year', /mediations were held in .+? in school year (\d{4}-\d\d)/)],
  'iep/early-intervention-to-iep': [col('Eligible children with an IEP by their third birthday', /reported (\d[\d.]*%) of eligible children/)],
  'iep/evaluation-timeline': [{ head: 'Time to finish the first evaluation', get: (fs) => { const f = evalFact(fs), d = evalDays(f); return f && [f, !d ? 'Own state timeline' : `${evalText(f, d)}${/uses the federal/.test(f.claim) ? ', federal rule' : ''}`]; } }],
  'iep/parent-training-center': [{ head: 'Parent center', get: (fs) => { const a = got(fs, /lists (.+?) as the Parent Training/), b = got(fs, /for .+?, including (.+?)\.$/); return a ? [a.f, a.m[1]] : b && [b.f, `${b.m[1]}, and others`]; } }],
  'iep/transition-planning': [{ head: 'Transition planning starts', get: planning }],
  'va/dd214-and-military-records': AGENCY,
  'va/disabled-veteran-property-tax': say(/\$\d|\d+%|\bpercent\b/),
  'va/free-claim-help': AGENCY,
  'va/state-veterans-affairs-office': AGENCY,
  'va/va-regional-office': [{ head: 'Office city', get: (fs) => { const o = offices(fs); return o.length ? [o[0][0], joinAnd(uniq(o.map(([, m]) => m[2])))] : null; } },
    col('Street address of the first office', /street address of .+? as (.+?)\.$/)],
  'workplace/discrimination-complaint-deadlines': [{ head: 'Time to file a charge with the EEOC', get: (fs) => {
    const rows = fs.map((f) => [f, /has (\d+) days from the date of alleged harm/.exec(f.claim)]).filter(([, m]) => m);
    return uniq(rows.map(([, m]) => m[1])).length === 1 ? [rows[0][0], `${rows[0][1][1]} days`] : null; } }],
  'workplace/meal-and-rest-breaks': [col('Meal period', /meal-period laws lists, for .+?, (.+?)\.?$/, (m) => cap(m[1]))],
  'workplace/minimum-wage': [],
  'workplace/overtime-rules': [{ head: 'Overtime starts', get: (fs) => { const d = got(fs, /starts after (\d+) hours in a day and (\d+) hours in a week/), w = got(fs, /starts after (\d+) hours in a week/);
    return d ? [d.f, `After ${d.m[1]} hours a day or ${d.m[2]} a week`] : w && [w.f, `After ${w.m[1]} hours a week`]; } }],
  'workplace/teen-work-hours-and-permits': [{ head: 'Under 16, school weeks: hours a day / a week', get: (fs) => { const t = teen(fs); return t && [t.f, t.school.join(' / ')]; } },
    { head: 'Under 16, other weeks: hours a day / a week', get: (fs) => { const t = teen(fs); return t && [t.f, t.other.join(' / ')]; } }],
  'workplace/unpaid-wages-and-final-paycheck': [col('Paydays the U.S. Department of Labor lists (biweekly: every two weeks; semimonthly: twice a month)', /marks these pay frequencies for .+?: (.+?)\.$/, (m) => cap(m[1].replace('every two weeks', 'biweekly').replace('twice a month', 'semimonthly')))],
  'tenant/security-deposit-return-deadline': deadline(deposit, 'What the landlord must do', /^The landlord must /),
};

const WAGE_KEY = 'workplace/minimum-wage';
const WAGE = {
  en: { heads: ['Basic minimum wage now', 'Next change'], fed: (s) => `$7.25 federal (state: $${s})`, from: (usd, d) => `$${usd} from ${d}` },
  es: { heads: ['Salario mínimo básico hoy', 'Próximo cambio'], fed: (s) => `$7.25 federal (estatal: $${s})`, from: (usd, d) => `$${usd} (${d})` },
};
/** The wage row reads the dated `rate` data, so it works in both languages. A state rate under $7.25 shows the federal one its claim names. */
function wageRow(facts, today, w, date) {
  const basic = facts.filter((f) => [].concat(f.rate?.kind || [])[0] === 'basic'), now = basic.find((f) => !(f.rate.from > today));
  if (!now) return null;
  const next = basic.filter((f) => f.rate.from > today && f.rate.usd !== now.rate.usd).sort((a, b) => a.rate.from.localeCompare(b.rate.from))[0];
  return { fact: now, cells: [Number(now.rate.usd) < 7.25 ? w.fed(now.rate.usd) : `$${now.rate.usd}`, next ? w.from(next.rate.usd, date(next.rate.from)) : '–'] };
}

/** English subtopics, plus the Spanish wage table: its figures are data, not words read out of an English claim. */
export const hasTable = (key, lang) => key in COLS && (lang === 'en' || (lang === 'es' && key === WAGE_KEY));

/** { heads, rows: [{ code, fact, cells, whole }] }; `whole` marks a row that shows its fact as written. */
export function subtopicTable(key, lang, states, { today, name, date }) {
  const wage = key === WAGE_KEY, cols = COLS[key];
  const rows = states.map(({ code, facts }) => {
    if (wage) { const r = wageRow(facts, today, WAGE[lang], date); if (r) return { code, ...r }; }
    const hit = cols.map((c) => c.get(facts, name(code)));
    if (hit.some(Boolean)) return { code, fact: hit.find(Boolean)[0], cells: hit.map((h) => h?.[1] ?? '–') };
    const fact = facts.find((x) => x.stateSpecific !== false) || facts[0];
    return { code, fact, whole: true, cells: [sentence(fact, name(code))] };
  });
  return { heads: wage ? WAGE[lang].heads : cols.map((c) => c.head), rows };
}

// ---------- the kept state pages (English) ----------

const addSpan = (iso, d) => {
  const t = new Date(`${iso}T12:00:00Z`);
  if (d.unit === 'day') t.setUTCDate(t.getUTCDate() + d.n); else if (d.unit === 'month') t.setUTCMonth(t.getUTCMonth() + d.n); else t.setUTCFullYear(t.getUTCFullYear() + d.n);
  return t.toISOString().slice(0, 10);
};
/** "30 days from March 1, 2027 is March 31, 2027". null unless every span can be counted on a calendar. */
const counted = (rows, from, date) => {
  const ds = [...new Map(rows.flatMap((f) => spans(f.claim)).map((d) => [`${d.n} ${unitWord(d)}`, d])).values()];
  return ds.length && ds.every((d) => d.kind === 'calendar') ? ds.map((d) => `${d.n} ${unitWord(d)} from ${date(from)} is ${date(addSpan(from, d))}`).join('; ') : null;
};
const titled = (n, ...wordings) => (n ? wordings.map((w) => `${w}: ${n}`) : []);

/**
 * What a kept page adds. lead(facts): the facts that answer the search, put first. title(S, facts): wordings with
 * the state's own number, longest first. example(ctx): the counting done once with a plain date. quote(facts): the
 * fact whose source words are shown. tool: a calculator, linked only when number(facts) gives it something to count.
 * shared(ctx): an example that is the same in every state, so it is written once, on the subtopic page.
 */
export const KEPT = {
  'iep/evaluation-timeline': {
    tool: 'deadline-iep-evaluation', number: (fs) => evalDays(evalFact(fs)), quote: (fs) => first(fs, /evaluation timeline as /),
    lead: (fs) => [evalFact(fs)],
    title: (S, fs) => { const f = evalFact(fs), d = evalDays(f); return titled(d && evalText(f, d), `${S} special education evaluation timeline`, `${S} IEP evaluation timeline`, `${S} IEP evaluation`); },
    example: ({ S, facts, day, date }) => {
      const f = evalFact(facts), d = evalDays(f);
      if (!d) return `${S}'s report does not state the number of days. Ask the school in writing which timeline it follows, and keep a copy of the consent form with the date on it.`;
      if (/uses the federal/.test(f.claim)) return `If the school receives your signed consent on ${date(day)}, ${d.n} days later is ${date(addSpan(day, d))}.`;
      // A state's own clock may start at the referral (Connecticut) or at the consent, so the example never says which.
      const start = `Check which day starts the count in ${S}: the written referral or your signed consent.`, r = d.n % 5;
      if (d.kind === 'calendar') return `${evalText(f, d)} from ${date(day)} is ${date(addSpan(day, d))}. ${start}`;
      return `${evalText(f, d)} is ${Math.floor(d.n / 5)} full five-day school weeks${r ? ` and ${r} more day${r > 1 ? 's' : ''}` : ''}. Days without school do not count, so it takes longer than ${d.n} days on the calendar. ${start}`;
    },
  },
  'iep/transition-planning': {
    lead: (fs) => [first(fs, /policies (?:do not )?require/), first(fs, /names age|ties transition/)],
    title: (S, fs) => { const t = planning(fs)?.[1]; return titled(t && t.charAt(0).toLowerCase() + t.slice(1), `IEP transition planning in ${S}`, `${S} IEP transition planning`, `${S} IEP transition`); },
    example: ({ S, facts, day, date }) => {
      const y = Number(day.slice(0, 4)), own = Number(got(facts, /report names age (\d+)/)?.m[1]);
      return own ? `A student born on ${date(`${y - own}-05-15`)} turns ${own}, the age ${S}'s report names, on ${date(`${y}-05-15`)}.` : null;
    },
    shared: ({ day, date }) => { const y = Number(day.slice(0, 4)); return `A student born on ${date(`${y - 16}-05-15`)} turns 16 on ${date(`${y}-05-15`)}. Under the federal rule, the IEP in effect that day must already include transition planning.`; },
  },
  'workplace/teen-work-hours-and-permits': {
    lead: (fs) => [teen(fs)?.f],
    title: (S, fs) => { const t = teen(fs); return titled(t && `${t.school[1]} a ${t.split ? 'school ' : ''}week under 16`, `${S} teen work hours`, `${S} teen hours`); },
    example: ({ facts }) => {
      const t = teen(facts); if (!t) return null;
      const [d, w] = t.school, k = Math.min(5, Math.floor(w / d)), left = w - k * d;
      return `For someone under 16${t.split ? ' in a school week' : ''}, ${k} days of ${d} hours is ${k * d} hours, which ${left ? `leaves ${left} of the ${w} weekly hours` : `reaches the ${w}-hour weekly limit`}.`;
    },
  },
  'va/dd214-and-military-records': {
    lead: () => [],
    title: (S, fs) => titled(phone(fs)?.m[1], `Get your DD214 in ${S}, state veterans agency`, `DD214 in ${S}, state veterans agency`, `DD214 in ${S}, veterans agency`),
    example: () => null,
    shared: ({ facts, day, date }) => (first(facts, /before 90 days have passed/) ? `The National Archives asks you not to follow up on a request before 90 days have passed. For a request sent on ${date(day)}, that is ${date(addSpan(day, { n: 90, unit: 'day' }))}.` : null),
  },
  'va/va-regional-office': {
    lead: (fs) => offices(fs).flatMap(([f, m]) => [fs.find((x) => x.claim.startsWith('VA lists the street address') && x.claim.includes(m[1])), f]),
    title: (S, fs) => titled(joinAnd(uniq(offices(fs).map(([, m]) => m[2]))), `VA regional benefit office in ${S}`, `VA regional office in ${S}`, `${S} VA regional office`),
    example: () => null, // an address has nothing to count
  },
  'executor/creditor-claims-deadlines': {
    tool: 'deadline-creditor-claims', number: (fs) => ruleSpan(creditor(fs)), quote: (fs) => creditor(fs)[0], lead: creditor,
    title: (S, fs) => titled(ruleSpan(creditor(fs)), `${S} creditor claim deadline`, `${S} creditor deadline`, `${S} creditor claims`),
    example: ({ facts, day, date }) => { const n = counted(creditor(facts), day, date); return n && `${n}. Count from the day the rule above names, not from this example's date.`; },
  },
  'tenant/security-deposit-return-deadline': {
    quote: (fs) => deposit(fs)[0], lead: deposit,
    title: (S, fs) => titled(ruleSpan(deposit(fs)), `${S} security deposit return deadline`, `${S} security deposit return`, `${S} security deposit`),
    example: ({ facts, day, date }) => { const n = counted(deposit(facts), day, date); return n && `${n}. Count from the day the law above names, such as the day the tenancy ends.`; },
  },
};

/** The page's facts with the ones that answer the search first; every fact stays. */
export const leadFirst = (kept, facts) => uniq([...kept.lead(facts).filter(Boolean), ...facts]);
/** Every example counts from 1 March of the coming year: a plain date, never a deadline of the reader's. */
export const exampleDay = (today) => `${Number(today.slice(0, 4)) + 1}-03-01`;
