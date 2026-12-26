import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderAll } from '../site/build.mjs';
import { recordOf, CREDITOR, DEPOSIT, TEEN } from '../site/lib/subtopic-facts.mjs';
import { extractHtmlText } from '../site/lib/html-text.mjs';

// Six wording corrections of 23 Dec 2026, each read on its official page. Built pages, not the data files.
const { files, pages, model } = renderAll() as { files: Record<string, string>; pages: any[]; model: Record<string, any[]> };
const ENTITY: Record<string, string> = { amp: '&', '#39': "'", quot: '"' };
// One pass, so an escaped entity is never decoded twice.
const unescape = (s: string) => s.replace(/&(amp|#39|quot);/g, (_, e: string) => ENTITY[e]);
const page = (path: string) => { assert.ok(files[path], `${path} is built`); return unescape(files[path]); };
const answer = (html: string) => /<p class="definition answer">([\s\S]*?)<\/p>/.exec(html)![1];
const MI_ES = 'es/albacea/plazos-para-que-los-acreedores-reclamen-contra/michigan.html', MI_KO = 'ko/executor/creditor-claims-deadlines/michigan.html';

test('Michigan: 28 days is the time to send notice, and the late creditor has its own deadline, in Spanish and Korean', () => {
  const es = page(MI_ES), ko = page(MI_KO);
  assert.ok(es.includes('debe enviarle el aviso dentro de 28 días'), 'es: the representative sends notice');
  assert.ok(es.includes('Esos 28 días son para enviar el aviso, no para presentar el reclamo.'), 'es: not the time to claim');
  assert.match(answer(es), /dentro de 1 mes tras enviársele el aviso o 4 meses tras la publicación, lo que sea posterior/, 'es: the opening answer keeps the late creditor’s deadline');
  assert.ok(ko.includes('처음 알게 된 날로부터 28일 이내에 그 채권자에게 통지를 보내야 합니다'), 'ko: the representative sends notice');
  assert.match(answer(ko), /통지가 발송된 후 1개월 또는 게재 후 4개월 중 더 늦은 때까지/, 'ko: the opening answer keeps the late creditor’s deadline');
  assert.ok(!es.includes('tiene 28 días desde que') && !ko.includes('28일 동안 청구할 시간'), 'the wrong sentence is gone');
});

test('the creditor calculator ties each Michigan period to the day it runs from', () => {
  for (const path of ['tools/creditor-claim-period-calculator.html', 'es/herramientas/calculadora-plazo-reclamos-acreedores.html']) {
    const data = JSON.parse(/<script[^>]*id="calc-data"[^>]*>([\s\S]*?)<\/script>/.exec(files[path])![1]);
    const periods = data.MI.flatMap((r: any) => r.p.map((p: any) => `${p.n} ${p.unit} from ${p.from}`));
    assert.deepEqual(periods, ['4 month from publication', '1 month from notice_sent', '4 month from publication', '3 year from death', '28 day from pr_learns'], path);
    assert.ok(data.OH.length > 0, `${path}: other states keep their rows`);
  }
});

test('Ohio: the six-month bar names the Medicaid and contingent-claim exceptions in the same sentence', () => {
  const en = page('executor/creditor-claims-deadlines/ohio.html');
  assert.match(en, /barred for good, except Medicaid estate recovery and contingent claims/);
  assert.doesNotMatch(en, /barred for good\./);
  const es = page('es/albacea/plazos-para-que-los-acreedores-reclamen-contra/ohio.html');
  assert.match(es, /queda prohibido para siempre, salvo la recuperación de Medicaid/);
  assert.doesNotMatch(es, /prohibido para siempre\./);
});

test('Minnesota: the condemned-building deadline states its whole condition, in the opening answer too', () => {
  const html = page('tenant/security-deposit-return-deadline/minnesota.html');
  assert.match(answer(html), /legally condemned for reasons not due to your willful, malicious, or irresponsible conduct/);
  assert.match(html, /for reasons not due to willful, malicious, or irresponsible conduct of the tenant/, 'the source words carry it');
});

test('Delaware: the page says which debts section 2103 covers and links that section', () => {
  const html = page('executor/creditor-claims-deadlines/delaware.html');
  assert.match(html, /mortgages \(not the bonds that go with them\) and judgments that would be liens on real estate at the date of death/);
  assert.match(html, /href="https:\/\/delcode\.delaware\.gov\/title12\/c021\/index\.html#2103"/);
  assert.doesNotMatch(html, /covered by section 2103/);
});

test('EEOC table: a “usually” about claims other than age stands in that column', () => {
  const html = page('workplace/discrimination-complaint-deadlines/index.html');
  const cells = (state: string) => [...new RegExp(`>${state}</a></th>([\\s\\S]*?)</tr>`).exec(html)![1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => extractHtmlText(m[1], { skipElements: ['a'], tagJoiner: '', skipJoiner: '' }).trim());
  for (const state of ['Arizona', 'Utah']) {
    const [other, age] = cells(state);
    assert.match(other, /usually/, `${state}: ${other}`);
    assert.doesNotMatch(age, /usually/, `${state}: ${age}`);
  }
  assert.match(cells('North Carolina')[1], /State Personnel Act/, 'a note about age claims stays with them');
});

const HEAD = /Sources checked ([A-Z][a-z]+ \d{1,2}, \d{4})(?: to ([A-Z][a-z]+ \d{1,2}, \d{4}))?\./;
const day = (s: string) => Date.parse(`${s} UTC`);

test('a page top names the first and last day its facts were read, never the first day alone', () => {
  let ranges = 0, single = 0, records = 0;
  for (const p of pages.filter((x) => x.state?.lang === 'en')) {
    const html = page(p.file), head = HEAD.exec(html)!, listed = [...html.split('<ol class="sources">')[1].split('</ol>')[0].matchAll(/<span class="sub">Checked ([^<]+)<\/span>/g)].map((m) => day(m[1]));
    const from = day(head[1]), to = day(head[2] ?? head[1]);
    if (head[2]) { ranges++; assert.ok(from < to, `${p.file}: ${head[0]}`); assert.doesNotMatch(html, /still says it on /, `${p.file}: no one day claimed for every source`); } else single++;
    for (const d of listed) assert.ok(d >= from && d <= to, `${p.file}: a source line outside ${head[0]}`);
    // Only these state pages are built on a record; elsewhere the record feeds the table alone.
    const key = `${p.state.folder}/${p.state.subtopic}`, r: any = [DEPOSIT, CREDITOR, TEEN].includes(key) ? recordOf(key, p.state.code) : null;
    if (r) { records++; assert.ok(to >= day(new Date(`${r.checked}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })), `${p.file}: main rule read ${r.checked}, top says ${head[0]}`); }
  }
  assert.ok(ranges > 0 && single > 0 && records > 0, `${ranges} ranges, ${single} single, ${records} with a record`);
  // Spanish and Korean pages say the same days as their own facts, whatever day the facts refresh last ran.
  const said: Record<string, number> = { es: 0, ko: 0 }, long = (d: string, lang: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(lang, { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  for (const p of pages.filter((x) => x.state && x.state.lang in said)) {
    const { lang, folder, subtopic, code } = p.state, html = page(p.file);
    const days = model[folder].find((s) => s.data.subtopic === subtopic).states.find((s: any) => s.code === code).byLang[lang].map((f: any) => String(f.verifiedOn)).sort();
    const a = long(days[0], lang), b = long(days.at(-1), lang);
    if (a === b) { assert.ok(html.includes(lang === 'es' ? `Fuentes revisadas el ${a}.` : `출처 확인일: ${a}.`), `${p.file}: ${a}`); continue; }
    said[lang]++;
    assert.ok(html.includes(lang === 'es' ? `Fuentes revisadas entre el ${a} y el ${b}.` : `출처 확인일: ${a}~${b}.`), `${p.file}: ${a} to ${b}`);
    assert.ok(html.includes(lang === 'es' ? `Entre el ${a} y el ${b} revisamos` : `${b}까지 각 출처가`), `${p.file}: the answer on where the facts come from says ${b}`);
  }
  assert.ok(said.es > 0 && said.ko > 0, `${said.es} Spanish and ${said.ko} Korean ranges`);
});
