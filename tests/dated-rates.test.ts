// Minimum-wage pages: every amount is a dated, sourced rate, and a page never shows a rate that is no
// longer (or not yet) the rate as if it were (the 2027 Spanish wage refresh, 21 Nov 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderAll, loadFacts, buildDay, rateTurn } from '../site/build.mjs';
import { factKey, factProblems } from '../site/lib/gate.mjs';
import { extractHtmlText } from '../site/lib/html-text.mjs';
import { SITE } from '../site/config.mjs';

const visible = (s: string) => extractHtmlText(s, { skipElements: ['script', 'style', 'head'], tagJoiner: ' ', skipJoiner: '', commentJoiner: ' ' }).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const graph = (s: string) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(s)![1])['@graph'] as any[];

// Invented sources on example.gov: a national table read on 2 Nov 2026, and the state's own notice of a 2027 rate.
const base = (o: Record<string, any>): Record<string, any> => ({ source_name: 'Fixture Labor Office', checked: '2026-11-02', ...o });
const table = base({ claim_en: 'The federal table lists a basic state minimum wage of $16.90 per hour for Oregon.', claim_es: 'La tabla federal indica un salario mínimo estatal básico de $16.90 por hora en Oregón.', source_url: 'https://us.example.gov/table', quote: 'Oregon Basic Minimum Rate (per hour): $16.90', rate: { kind: 'basic', usd: '16.90' } });
const notice = base({ claim_en: "From January 1, 2027, Oregon's minimum wage is $17.40 per hour, its labor office says.", claim_es: 'A partir del 1 de enero de 2027, el salario mínimo de Oregón es de $17.40 por hora, según su oficina de trabajo.', source_url: 'https://or.example.gov/notice', quote: 'Beginning January 1, 2027, the minimum wage will increase to $17.40 per hour', checked: '2026-11-21', rate: { kind: 'basic', usd: '17.40', from: '2027-01-01' } });
const office = base({ claim_en: 'The Oregon Bureau of Labor and Industries enforces wage rules in the state.', claim_es: 'La Oficina de Trabajo e Industrias de Oregón hace cumplir las reglas de salario en el estado.', source_url: 'https://or.example.gov/office', quote: 'The Bureau enforces wage rules' });
const overtime = base({ claim_en: 'Oregon requires overtime pay after 40 hours in a week.', claim_es: 'Oregón exige pago de horas extra después de 40 horas en una semana.', source_url: 'https://or.example.gov/ot', quote: 'overtime pay after 40 hours in a week' });
function input(facts: any[], today: string) {
  const data = { folder: 'workplace', subtopic: 'minimum-wage', dated_rates: true, title_en: 'Minimum wage in {state}', title_es: 'Salario mínimo en {state_es}',
    title_rate_en: '{state} minimum wage {year}: ${usd} an hour', title_rate_es: 'Salario mínimo en {state_es} {year}: ${usd} la hora', states: { OR: { facts, official_links: [] } } };
  const verified = Object.fromEntries(facts.map((f) => [factKey(f), '2026-11-21']));
  return { facts: { divorce: [], workplace: [data], va: [], executor: [], iep: [] }, verified: { workplace: verified }, translations: {}, toolFacts: [], today };
}
const page = (r: { files: Record<string, string>; pages: any[] }, l: 'en' | 'es') => r.files[r.pages.find((p) => p.state?.code === 'OR' && p.state.lang === l)?.file];

test('a rate read before a newer dated rate takes effect never shows after that day; before it, the coming rate is in the answer and the title', () => {
  const before = renderAll(input([table, notice, office, overtime], '2026-12-01'));
  for (const l of ['en', 'es'] as const) {
    const s = page(before, l), answer = /<p class="definition answer">(.*?)<\/p>/.exec(s)![1];
    assert.ok(answer.includes('$16.90') && answer.includes('$17.40'), `${l}: the answer gives the rate in force and the coming one`);
    assert.match(/<title>(.*?)<\/title>/.exec(s)![1], /2027: \$17\.40/, `${l}: the title names the coming rate`);
  }
  const after = renderAll(input([table, notice, office, overtime], '2027-01-04'));
  for (const l of ['en', 'es'] as const) {
    const s = page(after, l);
    assert.ok(s, `${l} page still publishes`);
    assert.ok(!s.includes('16.90'), `${l}: the stale $16.90 is gone from the page, the schema and the description`);
    assert.ok(visible(s).includes('$17.40'), `${l}: the rate in force is shown`);
  }
});

test('a dollar amount with no rate tag, or a rate whose amount is not in its claims and quote, never publishes', () => {
  const { stop, ...untagged } = { ...overtime, claim_en: 'Oregon pays a $5.00 meal allowance.', claim_es: 'Oregón paga $5.00 por comida.', quote: 'a $5.00 meal allowance', stop: 0 };
  const r = renderAll(input([notice, office, overtime, untagged], '2026-12-01'));
  assert.ok(page(r, 'en'), 'the page publishes without the untagged fact');
  assert.ok(!visible(page(r, 'en')).includes('$5.00'), 'the untagged amount is not shown');
  const wrong = { ...notice, rate: { ...notice.rate, usd: '17.45' } };
  assert.deepEqual(factProblems(wrong).map((p) => p[0]), ['RATE_NOT_STATED', 'RATE_NOT_STATED', 'RATE_NOT_STATED']);
  const undated = { ...notice, claim_en: "Oregon's minimum wage is $17.40 per hour.", claim_es: 'El salario mínimo de Oregón es de $17.40 por hora.' };
  assert.ok(factProblems(undated).some((p) => p[0] === 'RATE_UNDATED_CLAIM'), 'a dated rate whose claim does not name its year is refused');
});

const answerOf = (s: string) => visible(/<p class="definition answer">(.*?)<\/p>/.exec(s)![1]);
const descOf = (s: string) => /<meta name="description" content="(.*?)"/.exec(s)![1];

test('the build day is the Pacific day: the new year starts at 08:00 UTC, not at midnight UTC', () => {
  assert.equal(buildDay(new Date('2027-01-01T07:59:00Z')), '2026-12-31');
  assert.equal(buildDay(new Date('2027-01-01T08:00:00Z')), '2027-01-01');
});

test('the two-date line starts 90 days before a change, stops the day it takes effect, and never appears for an unchanged figure', () => {
  const rows = (next: string) => [{ claim: 'now', rate: { kind: 'basic', usd: '16.90', from: '2026-01-01' } }, { claim: 'next', rate: { kind: 'basic', usd: next, from: '2027-01-01' } }];
  const turn = (today: string, next = '17.40') => rateTurn(rows(next), 'en', today, 'X');
  assert.equal(turn('2026-10-02'), null, '91 days before');
  assert.ok(turn('2026-10-03'), '90 days before');
  assert.ok(turn('2026-12-31'), 'the last day');
  assert.equal(turn('2027-01-01'), null, 'the day it takes effect');
  assert.equal(turn('2026-12-31', '16.90'), null, 'same figure');
});

const wageBuilds = new Map<string, ReturnType<typeof renderAll>>();
function wageBuild(today: string) {
  const cached = wageBuilds.get(today);
  if (cached) return cached;
  const built = renderAll({ ...loadFacts(), today });
  const pages = built.pages.filter((p: any) => p.state?.subtopic === 'minimum-wage');
  const files = Object.fromEntries(pages.map((p: any) => [p.file, built.files[p.file]]));
  const wage = { ...built, pages, files };
  wageBuilds.set(today, wage);
  return wage;
}

// A page built on 31 December may still be up on 1 January, so its opening words must be true on both
// days; a page built on 1 January leads with the new figure alone.
test('California, real data: on 31 December the answer and description give both figures with their dates; on 1 January they lead with $17.40', () => {
  const both = {
    en: 'California basic minimum wage: $16.90 an hour through December 31, 2026; $17.40 from January 1, 2027.',
    es: 'Salario mínimo básico en California: $16.90 por hora hasta el 31 de diciembre de 2026; $17.40 desde el 1 de enero de 2027.',
  };
  const ends = { en: 'The $16.90 figure applies through December 31, 2026.', es: 'La cifra de $16.90 rige hasta el 31 de diciembre de 2026.' };
  for (const l of ['en', 'es'] as const) {
    const eve = realPage('2026-12-31', 'CA', l);
    assert.ok(answerOf(eve).startsWith(both[l]), `${l}: ${answerOf(eve)}`);
    assert.ok(descOf(eve).startsWith(both[l]) && descOf(eve).length <= 160, `${l}: ${descOf(eve)}`);
    assert.ok(visible(/<ul class="facts">([\s\S]*?)<\/ul>/.exec(eve)![1]).includes(ends[l]), `${l}: the listed $16.90 says its last day`);
    const day = realPage('2027-01-01', 'CA', l);
    assert.match(answerOf(day), /^[^$]*(2027[^$]*)?\$17\.40/, `${l}: ${answerOf(day)}`);
    assert.ok(descOf(day).includes('$17.40'), `${l}: ${descOf(day)}`);
    assert.ok(!day.includes('16.90'), `${l}: no old figure after the change`);
  }
});

// Every state: a page whose rate changes on 1 January never describes itself by the old figure alone.
test('every state with a 2027 figure names it, with the old one, in the 31 December answer and description, in both languages', () => {
  const real = loadFacts(), { files, pages } = wageBuild('2026-12-31');
  const data = real.facts.workplace.find((d: any) => d.subtopic === 'minimum-wage');
  let changing = 0;
  for (const p of pages.filter((p: any) => p.state?.subtopic === 'minimum-wage') as any[]) {
    const basic = data.states[p.state.code].facts.filter((f: any) => f.rate && [].concat(f.rate.kind)[0] === 'basic');
    const next = basic.find((f: any) => f.rate.from === '2027-01-01'), now = basic.find((f: any) => !(f.rate.from > '2026-12-31'));
    if (!next || !now || next.rate.usd === now.rate.usd) continue;
    changing++;
    for (const text of [answerOf(files[p.file]), descOf(files[p.file])]) assert.ok(text.includes(`$${next.rate.usd}`) && /2027/.test(text) && /\$[\d.]+.*\$[\d.]+/.test(text), `${p.path}: ${text}`);
    // Nothing else in the opening answer states a figure that ends that night without saying when.
    const answer = answerOf(files[p.file]), lead = answer.slice(0, answer.indexOf(`$${next.rate.usd}`));
    assert.ok(!answer.slice(lead.length).includes(`$${now.rate.usd}`), `${p.path}: ${answer}`);
  }
  assert.ok(changing >= 24, `only ${changing} pages change`);
});

// A subtraction is ours, so it is shown as ours and rests on the dated basic rate from the same source.
test('an amount worked out by subtraction shows all three amounts, says it is ours, and starts from the same source and day', () => {
  const data = loadFacts().facts.workplace.find((d: any) => d.subtopic === 'minimum-wage');
  let n = 0;
  for (const [code, s] of Object.entries(data.states) as any[]) for (const f of s.facts.filter((x: any) => x.rate?.less)) {
    n++;
    assert.deepEqual(factProblems(f), [], code);
    assert.ok(s.facts.some((b: any) => b.rate?.kind === 'basic' && b.rate.usd === f.rate.less.of && b.rate.from === f.rate.from && b.source_url === f.source_url), `${code}: $${f.rate.less.of} is not that source's basic rate`);
    const bad = (o: any) => factProblems({ ...f, ...o }).length > 0;
    assert.ok(bad({ rate: { ...f.rate, usd: '12.75' } }), 'a wrong sum');
    assert.ok(bad({ rate: { ...f.rate, less: undefined } }), 'an amount the quote does not print');
    assert.ok(bad({ rate: { ...f.rate, usd: '12.60', less: { of: '15.65', by: '3.05' } } }), 'a step the quote does not give');
    assert.ok(bad({ claim_en: f.claim_en.replace('By our subtraction', 'The poster says') }), 'said as the source\'s own');
  }
  assert.equal(n, 1);
});

// The real data, on a November build, on both sides of the new year and on the first Monday refresh of 2027.
for (const today of ['2026-11-23', '2026-12-31', '2027-01-01', '2027-01-04']) {
  test(`minimum-wage pages (${today}): every amount traces to its cited quote, each page has its English/Spanish twin, and the twins carry the same dates`, () => {
    const real = loadFacts(), { files, pages } = wageBuild(today);
    const data = real.facts.workplace.find((d: any) => d.subtopic === 'minimum-wage');
    const states = pages.filter((p: any) => p.state?.subtopic === 'minimum-wage');
    assert.ok(states.filter((p: any) => p.state.lang === 'es').length >= 48, 'the Spanish wage pages publish');
    for (const p of states as any[]) {
      const s = files[p.file], st = data.states[p.state.code];
      // An amount we worked out is in no quote; the subtraction test above holds it to the amounts that are.
      const quotes = st.facts.map((f: any) => `${f.quote}${f.rate?.less ? ` $${f.rate.usd}` : ''}`).join(' ');
      const shown = /<ul class="facts">([\s\S]*?)<\/ul>/.exec(s)![1] + /<p class="definition answer">(.*?)<\/p>/.exec(s)![1] + /<title>(.*?)<\/title>/.exec(s)![1];
      for (const [amount] of shown.matchAll(/\$\d[\d,]*(?:\.\d+)?/g)) assert.ok(quotes.includes(amount.replace(/\.$/, '')) || quotes.includes(amount.replace(/\.00$/, '')), `${p.path}: ${amount} is in no quote`);
      // Twins: the other language exists, links back, and shows the same checked date as its schema.
      const twinLang = p.state.lang === 'en' ? 'es' : 'en', twinPath = p.alt[twinLang];
      assert.ok(twinPath, `${p.path}: no ${twinLang} twin`);
      const twin = pages.find((x: any) => x.path === twinPath)!;
      assert.ok(twin, `${p.path}: ${twinPath} is not built`);
      // A reader can always switch back. Search engines are told about the pair only when both sides are in search.
      assert.ok(files[twin.file].includes(`class="lang" href="${p.path}"`), `${twinPath} links a reader back to ${p.path}`);
      assert.equal(files[twin.file].includes(`hreflang="${p.state.lang}" href="${SITE.origin}${p.path}"`), p.index && twin.index, `${twinPath} names ${p.path} to search engines exactly when both are in search`);
      const modified = graph(s).find((n: any) => n['@type'] === 'Article').dateModified;
      assert.equal(p.updated, modified, `${p.path}: the sitemap date is the schema date`);
      assert.equal(twin.updated, p.updated, `${p.path} and ${twinPath}: same checked date`);
    }
  });
}

// The pages the 22 Dec 2026 review named, on the real data, either side of the change.
const realPage = (today: string, code: string, lang = 'en') => {
  const r = wageBuild(today);
  const p = r.pages.find((x: any) => x.state?.subtopic === 'minimum-wage' && x.state.code === code && x.state.lang === lang)!;
  return r.files[p.file];
};
const listOf = (h: string) => visible(/<ul class="facts">([\s\S]*?)<\/ul>/.exec(h)![1]);

test('Arizona: $15.65 and the tipped $12.65 replace $15.15 and $12.15 on 1 January, from the state\'s 2027 poster', () => {
  for (const [lang, lead] of [['en', 'Arizona basic minimum wage: $15.15 an hour through December 31, 2026; $15.65 from January 1, 2027.'], ['es', 'Salario mínimo básico en Arizona: $15.15 por hora hasta el 31 de diciembre de 2026; $15.65 desde el 1 de enero de 2027.']] as const) {
    const eve = realPage('2026-12-31', 'AZ', lang), day = realPage('2027-01-01', 'AZ', lang);
    assert.ok(answerOf(eve).startsWith(lead), answerOf(eve));
    assert.match(answerOf(day), /^[^$]*\$15\.65/);
    for (const h of [eve, day]) {
      assert.match(listOf(h), lang === 'en' ? /\$15\.65[^$]*\$3\.00[^$]*\$12\.65/ : /\$15\.65[^$]*\$3\.00[^$]*\$12\.65/);
      assert.ok(h.includes('href="https://www.azica.gov/posters-employers-must-display"'), 'the poster page is linked');
    }
    assert.ok(!/15\.15|12\.15/.test(day), 'no 2026 figure after the change');
  }
});

test('Vermont: $14.91 and the tipped $7.46 replace $14.42 and $7.21 on 1 January', () => {
  const eve = realPage('2026-12-31', 'VT'), day = realPage('2027-01-01', 'VT');
  assert.ok(answerOf(eve).startsWith('Vermont basic minimum wage: $14.42 an hour through December 31, 2026; $14.91 from January 1, 2027.'), answerOf(eve));
  assert.match(listOf(day), /\$14\.91/);
  assert.match(listOf(day), /\$7\.46/);
  // The only place a 2026 figure may stay is the state's own "rises from X to Y".
  assert.ok(!/14\.42|7\.21/.test(visible(day).replace(/rises from \$[\d.]+ to/g, '')), 'no 2026 figure as a current rate');
});

// $2.13 (the federal tipped cash wage) and Ohio's $7.25 have no sourced end: the sentence that dates a
// row's other figure must not sweep them in.
test('an end date names only the figures a source ends: never $2.13, never Ohio’s $7.25', () => {
  for (const code of ['NE', 'VA', 'OH']) for (const lang of ['en', 'es'] as const) {
    const list = listOf(realPage('2026-12-31', code, lang));
    const ends = list.match(lang === 'en' ? /The \$[\d.]+(?: and \$[\d.]+)* figures? appl(?:y|ies) through/g : /Las? cifras? de \$[\d.]+(?: y \$[\d.]+)* rigen? hasta/g) || [];
    assert.ok(ends.length, `${code} ${lang}: some figure on this page does end`);
    for (const e of ends) assert.ok(!/\$2\.13|\$7\.25/.test(e), `${code} ${lang}: ${e}`);
    assert.ok(!/(This applies|Esto rige)/.test(list), `${code} ${lang}: a date that does not name its figure`);
  }
});

test('where a city or county can set a higher minimum, the page says so with the state’s own source, in both languages', () => {
  const data = loadFacts().facts.workplace.find((d: any) => d.subtopic === 'minimum-wage');
  for (const code of ['AZ', 'CA', 'CO', 'IL', 'ME', 'MD', 'MN', 'NM', 'WA']) for (const lang of ['en', 'es'] as const) {
    const local = data.states[code].facts.find((f: any) => f.checked === '2026-12-22' && !f.rate && /local|cit|count|municip|St\. Paul/i.test(f.claim_en) && !/dol\.gov/.test(f.source_url));
    assert.ok(local, `${code}: no local-minimum fact from the state`);
    const h = realPage('2026-12-31', code, lang);
    assert.ok(listOf(h).includes(local[`claim_${lang}`]), `${code} ${lang}: ${local[`claim_${lang}`]}`);
    assert.ok(h.includes(`href="${local.source_url.replace(/&/g, '&amp;')}"`), `${code} ${lang}: its source is linked`);
  }
});

// A page that lists a figure never answers without one (Maine, Minnesota and Washington in Spanish did,
// when new facts opened with the same eight words as old ones).
test('every minimum-wage page that lists an amount states one in its answer, before, on and after the change', () => {
  for (const today of ['2026-12-22', '2026-12-31', '2027-01-01', '2027-01-04']) {
    const { files, pages } = wageBuild(today);
    const wage = pages.filter((p: any) => p.state?.subtopic === 'minimum-wage') as any[];
    assert.equal(wage.length, 102, `${today}: 50 states and DC in two languages`);
    for (const p of wage) if (/\$\d/.test(listOf(files[p.file]))) assert.match(answerOf(files[p.file]), /\$\d/, `${today} ${p.path}`);
  }
});
