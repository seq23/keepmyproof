// A rule with two periods ("whichever is later", "the earlier of") loses the reader a right, or a deadline,
// when the page states only one of them. Each row below was read on the official page and states both.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { renderAll } from "../site/build.mjs";
import { factKey, officialSource } from "../site/lib/gate.mjs";

const data = path.join(import.meta.dirname, "..", "site", "data");
const read = (p: string) => JSON.parse(readFileSync(path.join(data, p), "utf8"));

function factsOf(node: any): any[] {
  if (Array.isArray(node)) return node.flatMap(factsOf);
  if (!node || typeof node !== "object") return [];
  return node.claim_en ? [node] : Object.values(node).flatMap(factsOf);
}

type Row = { at: string; starts: string; en: RegExp[]; es: RegExp[]; ko: RegExp[] };

const claims = "executor/creditor-claims-deadlines";
const rows: Row[] = [
  { at: claims, starts: "In Arizona, most claims that arise", en: [/(four|4) months after they arise/, /two years after the death/, /later/], es: [/cuatro meses/, /dos años/, /más tarde/], ko: [] },
  { at: claims, starts: "In Idaho, most claims that arise", en: [/4 months after they arise/, /3 years after the death/, /later/], es: [/4 meses/, /3 años/, /más tarde/], ko: [/4개월/, /3년/, /늦은/] },
  { at: claims, starts: "In Montana, most claims that arise", en: [/4 months after they arise/, /1 year after the death/, /later/], es: [/4 meses/, /1 año/, /más tarde/], ko: [/4개월/, /1년/, /늦은/] },
  { at: claims, starts: "In South Carolina, most claims that arise", en: [/eight months after they arise/, /one year after the death/, /later/], es: [/ocho meses/, /un año/, /más tarde/], ko: [] },
  { at: claims, starts: "In Pennsylvania, one year after the death", en: [/good-faith buyer/, /will/, /inheritance/], es: [/buena fe/, /testamento/], ko: [] },
  { at: claims, starts: "In Nevada, creditors generally must file", en: [/30 days after that mailing/, /90 days after the first publication/, /later/], es: [/30 días/, /90 días después de la primera publicación/, /más tarde/], ko: [/30일/, /최초 게재 후 90일/, /늦은/] },
  { at: claims, starts: "In Idaho, a mailed notice tells", en: [/limit counted from the death can end this time sooner/, /4 months/, /60 days/, /later/], es: [/puede hacer que este plazo termine antes/, /4 meses/, /60 días/, /más tarde/], ko: [/더 일찍 끝날/, /4개월/, /60일/, /늦은/] },
  { at: claims, starts: "In Maine, a creditor who gets a mailed notice", en: [/limit counted from the death can end this time sooner/, /4 months/, /60 days/, /later/], es: [/puede hacer que este plazo termine antes/, /4 meses/, /60 días/, /más tarde/], ko: [/더 일찍 끝날/, /4개월/, /60일/, /늦은/] },
  { at: claims, starts: "In Maine, the published notice", en: [/within 4 months/, /limit counted from the death can end this time sooner/], es: [/4 meses/, /puede hacer que este plazo termine antes/], ko: [/4개월/, /더 일찍 끝날/] },
  { at: claims, starts: "In Montana, a creditor must present", en: [/limit counted from the death can end this time sooner/, /4 months/, /30 days/, /later/], es: [/puede hacer que este plazo termine antes/, /4 meses/, /30 días/, /más tarde/], ko: [/더 일찍 끝날/, /4개월/, /30일/, /늦은/] },
  { at: claims, starts: "In Wyoming, a creditor who was mailed", en: [/3 months/, /30 days/, /later/], es: [/3 meses/, /30 días/, /más tarde/], ko: [] },
  { at: claims, starts: "In Maryland, the claim deadline", en: [/earlier/, /6 months/, /2 months/], es: [/6 meses/, /2 meses/], ko: [] },
  { at: claims, starts: "In Missouri, the notice tells", en: [/six months/, /two months/, /later/], es: [/seis meses/, /dos meses/, /más tarde/], ko: [] },
  { at: claims, starts: "In Missouri, a creditor who was mailed", en: [/six months/, /two months/, /later/, /one year after the death/], es: [/seis meses/, /dos meses/, /más tarde/], ko: [] },
  { at: claims, starts: "In Oregon, the general claim deadline", en: [/four months/, /45 days/, /later/], es: [/cuatro meses/, /45 días/, /más tarde/], ko: [] },
  { at: "divorce/child-support-guidelines", starts: "North Carolina child support normally ends at 18", en: [/still in primary or secondary school/, /turns 20/, /whichever comes first/, /unless the court orders/], es: [/escuela primaria o secundaria/, /cumpla 20 años/, /lo que ocurra primero/, /salvo que el tribunal/], ko: [] },
];

// The Spanish and Korean pages show facts only, so a rule the English calculator states needs its own fact there.
const calculatorRows: Row[] = [
  { at: claims, starts: "In Florida, a creditor must file", en: [/3 months/, /30 days/, /later/], es: [/3 meses/, /30 días/, /más tarde/], ko: [/3개월/, /30일/, /늦은/] },
  { at: claims, starts: "In Iowa, most claims against", en: [/four months/, /one month/, /later/], es: [/cuatro meses/, /un mes/, /más tarde/], ko: [] },
  { at: claims, starts: "In Minnesota, for a debt", en: [/four months/, /one month/, /later/], es: [/cuatro meses/, /un mes/, /más tarde/], ko: [] },
  { at: claims, starts: "In North Carolina, a claim from before", en: [/90 days/, /later/], es: [/90 días/, /más tarde/], ko: [] },
  { at: claims, starts: "In Ohio, the Medicaid", en: [/90 days/, /one year after the death/, /later/], es: [/90 días/, /un año/, /más tarde/], ko: [] },
  { at: claims, starts: "In South Carolina, the published notice", en: [/no later than one year after the death/, /60 days/, /earlier/], es: [/en ningún caso más de un año después de la muerte/, /60 días/, /primero/], ko: [] },
  { at: claims, starts: "In Maine, most claims from before the death", en: [/no later than 9 months after the death/], es: [/a más tardar 9 meses después de la muerte/], ko: [/사망 전/, /9개월 이내/] },
  { at: claims, starts: "In Montana, most claims from before the death", en: [/no later than 1 year after the death/], es: [/a más tardar 1 año después de la muerte/], ko: [/사망 전/, /1년 이내/] },
  { at: claims, starts: "In Idaho, most claims from before the death", en: [/no later than 3 years after the death/], es: [/a más tardar 3 años después de la muerte/], ko: [/사망 전/, /3년 이내/] },
  { at: claims, starts: "In Delaware, most debts from before or at the death", en: [/8 months of the death/], es: [/anteriores a la muerte/, /8 meses después de la muerte/], ko: [/사망 전/, /8개월/] },
  { at: claims, starts: "In Arizona, a debt from before the death", en: [/2 years after the death plus/, /whichever comes first/], es: [/2 años después de la muerte/, /lo que ocurra primero/], ko: [] },
  { at: claims, starts: "In Washington, a creditor who was given", en: [/30 days/, /four months/, /later/], es: [/30 días/, /cuatro meses/, /más tarde/], ko: [] },
];
rows.push(...calculatorRows);

for (const row of rows) {
  test(`${row.at}: "${row.starts}" keeps both halves and its quote is verified`, () => {
    const found = factsOf(read(`facts/${row.at}.json`)).filter((f) => f.claim_en.startsWith(row.starts));
    assert.equal(found.length, 1, "one fact starts this way");
    const [fact] = found;
    const [folder, topic] = row.at.split("/");
    const verified = JSON.stringify(read(`verified/${folder}.json`));
    assert.ok(verified.includes(factKey(fact)), "its source and quote are in the verified list");
    for (const re of row.en) assert.match(fact.claim_en, re);
    for (const re of row.es) assert.match(fact.claim_es, re);
    const koFile = `translations/${folder}/${topic}.ko.json`;
    const ko = existsSync(path.join(data, koFile)) ? read(koFile).facts[factKey(fact)] : undefined;
    if (row.ko.length === 0) return;
    assert.ok(ko, "the Korean sentence follows the fact's new key");
    for (const re of row.ko) assert.match(ko, re);
  });
}

test("Idaho is never called Iowa in Korean", () => {
  for (const file of [claims, "executor/small-estate"]) {
    const ko = read(`translations/${file}.ko.json`).facts;
    for (const fact of factsOf(read(`facts/${file}.json`))) {
      const line = ko[factKey(fact)];
      if (line && fact.claim_en.includes("Idaho")) assert.doesNotMatch(line, /아이오와/, fact.claim_en);
    }
  }
});

let rendered: { files: Record<string, string>; pages: any[] } | undefined;
const render = () => (rendered ??= renderAll() as { files: Record<string, string>; pages: any[] });

test("each of those rules is on its built Spanish page, and the English page does not say it twice", () => {
  const { pages, files } = render();
  const escaped = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("'", "&#39;").replaceAll("<", "&lt;");
  const creditor = (lang: string) => pages.filter((p) => p.state && `${p.state.folder}/${p.state.subtopic}` === claims && p.state.lang === lang);
  const shows = (lang: string, text: string) => creditor(lang).filter((p) => files[p.file].includes(text) || files[p.file].includes(escaped(text)));
  for (const row of calculatorRows) {
    const fact = factsOf(read(`facts/${claims}.json`)).find((f) => f.claim_en.startsWith(row.starts));
    assert.equal(shows("es", fact.claim_es).length, 1, `Spanish page: ${row.starts}`);
    assert.equal(shows("en", fact.claim_en).length, 0, `English page repeats the calculator: ${row.starts}`);
  }
});

// The limit is a row of its own (its section is a separate page), so it must travel with the notice row.
test("the limit counted from the death is on the built Spanish and Korean pages, right under the notice rule", () => {
  const { pages, files } = render();
  const facts = factsOf(read(`facts/${claims}.json`));
  const ko = read(`translations/${claims}.ko.json`).facts;
  const escaped = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("'", "&#39;").replaceAll("<", "&lt;");
  for (const [notice, limit] of [["In Maine, a creditor who gets", "In Maine, most claims from before"], ["In Montana, a creditor must present", "In Montana, most claims from before"], ["In Idaho, a mailed notice tells", "In Idaho, most claims from before"]]) {
    const [a, b] = [notice, limit].map((s) => facts.find((f) => f.claim_en.startsWith(s)));
    for (const lang of ["es", "ko"]) {
      const say = (f: any) => escaped(lang === "es" ? f.claim_es : ko[factKey(f)]);
      const built = pages.filter((p) => p.state && `${p.state.folder}/${p.state.subtopic}` === claims && p.state.lang === lang && files[p.file].includes(say(a)));
      assert.equal(built.length, 1, `${lang} page: ${notice}`);
      // The facts list only: the opening answer above it may quote either sentence on its own.
      const page = files[built[0].file], list = page.slice(page.indexOf('<ul class="facts">'));
      const html = list.slice(0, list.indexOf("</ul>"));
      const [from, to] = [html.indexOf(say(a)), html.indexOf(say(b))];
      assert.ok(from >= 0 && to >= 0, `${lang} page lists both sentences: ${limit}`);
      assert.ok(to > from, `${lang} page states the limit after the notice rule: ${limit}`);
      assert.equal(html.slice(from, to).split("</li>").length - 1, 1, `${lang} page: nothing sits between them: ${limit}`);
    }
  }
});

test("Pennsylvania's creditor page is built, in English and Spanish, with the buyer protection", () => {
  const { pages, files } = render();
  const built = pages.filter((p) => p.state && `${p.state.folder}/${p.state.subtopic}` === claims && /pennsylvania$|pensilvania$/.test(p.path.replace(/\/$/, "")));
  assert.deepEqual(built.map((p) => p.state.lang).sort(), ["en", "es"]);
  for (const p of built) {
    const html = files[p.file];
    assert.match(html, p.state.lang === "en" ? /good-faith buyer or lender/ : /comprador o prestamista de buena fe/, p.path);
    assert.match(html, /href="https:\/\/www\.palegis\.us\//, p.path);
    if (p.state.lang === "en") assert.match(html, /not barred until one year after the death/, "the state's own record leads the page");
  }
});

test("only the General Assembly's own host is accepted, not a look-alike", () => {
  assert.equal(officialSource("https://www.palegis.us/statutes"), true);
  assert.equal(officialSource("https://palegis.us/statutes"), true);
  for (const url of ["https://palegis.us.example.com/x", "https://notpalegis.us/x", "https://laws.palegis.us/x", "https://palegis.com/x"]) assert.equal(officialSource(url), false, url);
});

// Support in North Carolina does not stop at 18 for a child still in school, so every built page of that rule says so.
test("North Carolina's child support pages say support can run past 18 for a child still in school", () => {
  const childSupport = "divorce/child-support-guidelines";
  const { pages, files } = render();
  const built = pages.filter((p) => p.state && `${p.state.folder}/${p.state.subtopic}` === childSupport && /north-carolina|carolina-del-norte/.test(p.file));
  assert.deepEqual(built.map((p) => p.state.lang).sort(), ["en", "es", "zh"]);
  const says: Record<string, RegExp[]> = { en: [/primary or secondary school/, /turns 20/], es: [/escuela primaria o secundaria/, /cumpla 20 años/], zh: [/小学或中学/, /年满20岁/] };
  for (const p of built) {
    const page = files[p.file], list = page.slice(page.indexOf('<ul class="facts">'));
    const html = list.slice(0, list.indexOf("</ul>"));
    for (const re of says[p.state.lang]) assert.match(html, re, p.file);
    assert.match(html + page, /href="https:\/\/www\.ncleg\.gov\/[^"]*GS_50-13\.4\.html/, p.file);
  }
});

// The calculator shows each of these notes beside a date counted from the death. That date is for claims from
// before the death; a claim arising at or after it can run longer (15-3-803, 18-C §3-803, 72-3-803, 62-3-803).
test("the calculator's after-the-death limit says which claims it covers, in English and Spanish", () => {
  const records = read("legal-records.json")[claims];
  const inEs = read("legal-records.es.json").words;
  const { files } = render();
  const calculators = ["tools/creditor-claim-period-calculator.html", "es/herramientas/calculadora-plazo-reclamos-acreedores.html"];
  const limits: [string, number, string, string][] = [["ID", 3, "year", "3 años"], ["ME", 9, "month", "9 meses"], ["MT", 1, "year", "1 año"], ["SC", 1, "year", "1 año"]];
  for (const [code, n, unit, span] of limits) {
    const rec = records[code];
    const period = rec.note_periods.find((x: any) => x.note === 0);
    assert.deepEqual(period.parts, [{ n, unit, from: "death" }], `${code} counts from the death`);
    const en: string = rec.notes[0], es: string = inEs[en];
    assert.match(en, new RegExp(`claims from before the death end ${n} ${unit}s? after the death`), code);
    assert.match(en, /aris(e|es|ing) at (or after the death|the death or (later|afterward))\b[^.]*(run longer|more time)/, code);
    assert.match(es, new RegExp(`anteriores a la muerte terminan a más tardar ${span} después de la muerte`), code);
    assert.match(es, /surgen? en la muerte o (después|más tarde)[^.]*(durar más|más tiempo|más largo)/, code);
    for (const file of calculators) for (const note of [en, es]) assert.ok(files[file].includes(note), `${file} shows the ${code} note`);
  }
});

// Four states run a different clock for a debt that arises at the death or later (funeral bills, estate
// contracts), so the state's own page and the calculator must say which debts the familiar window covers.
const scopes: { code: string; page: string; statute: RegExp; en: RegExp[]; es: RegExp[] }[] = [
  { code: "FL", page: "florida", statute: /^https:\/\/www\.leg\.state\.fl\.us\/.*0733/, en: [/cover debts from before the death/, /funeral/, /damage/, /property/], es: [/deudas anteriores a la muerte/, /funerari/, /daños/, /bienes/] },
  { code: "MN", page: "minnesota", statute: /revisor\.mn\.gov\/statutes\/cite\/524\.3-803$/, en: [/debts from before the death/, /at the death or later gets its own 4 months/], es: [/deudas anteriores a la muerte/, /en la muerte o después tiene sus propios 4 meses/] },
  { code: "AZ", page: "arizona", statute: /azleg\.gov\/ars\/14\/03803\.htm$/, en: [/debts from before the death/, /2 years after the death/, /at the death or afterward follows a different rule/], es: [/deudas anteriores a la muerte/, /2 años después de la muerte/, /en la muerte o más tarde sigue otra regla/] },
  { code: "DE", page: "delaware", statute: /delcode\.delaware\.gov\/title12\/c021\/index\.html#2102$/, en: [/from before or at the death/, /after it get 6 months/], es: [/anteriores a la muerte o surgidas en ella/, /después tienen 6 meses/] },
];

for (const scope of scopes) {
  test(`${scope.code}: the built pages and calculator say which debts the after-notice or after-death window covers`, () => {
    const rec = read("legal-records.json")[claims][scope.code];
    const inEs = read("legal-records.es.json").words;
    const en = rec.notes.find((n: string) => scope.en.every((re) => re.test(n)));
    assert.ok(en, "one note states the scope");
    const es: string = inEs[en];
    for (const re of scope.es) assert.match(es, re);
    const source = Object.values<any>(rec.line_sources).find((x) => scope.statute.test(x.source_url));
    assert.ok(source, "the line cites the statute");
    const { pages, files } = render();
    const escaped = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("'", "&#39;").replaceAll("<", "&lt;");
    const says = (file: string, text: string) => files[file].includes(text) || files[file].includes(escaped(text));
    for (const [lang, line] of [["en", en], ["es", es]]) {
      const built = pages.filter((p) => p.state && `${p.state.folder}/${p.state.subtopic}` === claims && p.state.lang === lang && p.file.endsWith(`/${scope.page}.html`));
      assert.equal(built.length, 1, `${lang} ${scope.page} page`);
      if (lang === "en") {
        assert.ok(says(built[0].file, line), `${built[0].file} states the scope`);
        assert.ok(says(built[0].file, source.source_url), `${built[0].file} links the statute`);
      }
    }
    for (const file of ["tools/creditor-claim-period-calculator.html", "es/herramientas/calculadora-plazo-reclamos-acreedores.html"])
      for (const note of [en, es]) assert.ok(says(file, note), `${file} shows the ${scope.code} note`);
  });
}
