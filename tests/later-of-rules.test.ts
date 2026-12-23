// A rule with two periods ("whichever is later", "the earlier of") loses the reader a right, or a deadline,
// when the page states only one of them. Each row below was read on the official page and states both.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { factKey } from "../site/lib/gate.mjs";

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
  { at: claims, starts: "In Idaho, a mailed notice tells", en: [/4 months/, /60 days/, /later/], es: [/4 meses/, /60 días/, /más tarde/], ko: [/4개월/, /60일/, /늦은/] },
  { at: claims, starts: "In Maine, a creditor who gets a mailed notice", en: [/4 months/, /60 days/, /later/], es: [/4 meses/, /60 días/, /más tarde/], ko: [/4개월/, /60일/, /늦은/] },
  { at: claims, starts: "In Montana, a creditor must present", en: [/4 months/, /30 days/, /later/], es: [/4 meses/, /30 días/, /más tarde/], ko: [/4개월/, /30일/, /늦은/] },
  { at: claims, starts: "In Wyoming, a creditor who was mailed", en: [/3 months/, /30 days/, /later/], es: [/3 meses/, /30 días/, /más tarde/], ko: [] },
  { at: claims, starts: "In Maryland, the claim deadline", en: [/earlier/, /6 months/, /2 months/], es: [/6 meses/, /2 meses/], ko: [] },
  { at: claims, starts: "In Missouri, the notice tells", en: [/six months/, /two months/, /later/], es: [/seis meses/, /dos meses/, /más tarde/], ko: [] },
  { at: claims, starts: "In Missouri, a creditor who was mailed", en: [/six months/, /two months/, /later/, /one year after the death/], es: [/seis meses/, /dos meses/, /más tarde/], ko: [] },
  { at: claims, starts: "In Oregon, the general claim deadline", en: [/four months/, /45 days/, /later/], es: [/cuatro meses/, /45 días/, /más tarde/], ko: [] },
];

for (const row of rows) {
  test(`${row.at}: "${row.starts}" keeps both halves and stays published`, () => {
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
