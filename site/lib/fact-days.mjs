// The day each fact's value last changed (site/data/fact-days.json), which is what dates a page.
// A re-check moves only the printed "Checked" day (site/data/verified/), never a page's date.
// A value is what a page shows: the claim and the source it names. scripts/fact-days.mjs records days.
import { createHash } from 'node:crypto';
import { factKey } from './gate.mjs';

export const valueKey = (f, claim) => createHash('sha256')
  .update(`${String(f.source_url).trim()}\n${String(f.source_name).trim()}\n${String(claim).trim()}`).digest('hex').slice(0, 20);

/** Every value in the facts files and the translations of them, as record keys. */
export function valuesOf({ facts, translations = {} }) {
  const out = new Set();
  for (const [k, files] of Object.entries(facts)) {
    for (const data of files) {
      const all = Object.values(data.states || {}).flatMap((e) => e.facts || []);
      for (const f of all) for (const claim of [f.claim_en, f.claim_es]) if (claim) out.add(valueKey(f, claim));
      for (const [name, tr] of Object.entries(translations[k] || {})) {
        if (!name.startsWith(`${data.subtopic}.`)) continue;
        for (const f of all) if (tr.facts?.[factKey(f)]) out.add(valueKey(f, tr.facts[factKey(f)]));
      }
    }
  }
  return out;
}

const dayAfter = (iso) => new Date(Date.parse(`${iso}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);

/**
 * The first and last day one state page's words changed: its facts' recorded days, and the day a
 * dated pay rate started or ended (the words change then with no file edit).
 * A fact with no recorded day adds nothing: a check day or today is never used in its place.
 */
export function pageDays(shown, verifiedFacts, today) {
  const changed = shown.map((f) => f.changedOn).filter(Boolean).sort();
  const turns = verifiedFacts.flatMap((f) => [
    f.rate?.from && f.rate.from <= today ? f.rate.from : null,
    f.rate?.until && f.rate.until < today ? dayAfter(f.rate.until) : null,
  ]).filter(Boolean);
  return { first: changed[0], last: [...changed, ...turns].sort().at(-1) };
}
