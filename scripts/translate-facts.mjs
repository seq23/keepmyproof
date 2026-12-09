// Translates verified facts into Chinese (divorce) and Korean (executor) for US readers, through the
// one model plan (boss-os chains.json) read by search-loop's free reader: kind 4 (public writing in bulk),
// $0 lanes only (a reported cost or an off-plan model throws PaidCostError and stops the run). Writes
// site/data/translations/<folder>/<subtopic>.<lang>.json, keyed by fact key (launched without a native reader: owner ruling 2 Nov 2026).
// Every translation must keep exactly the numbers of the English claim and pass the banned-word gate,
// or that fact stays untranslated (and the page may not publish in that language: the gate decides).
//   cd ~/GitHub/boss-os && npm run -s vault:run -- node <repo>/scripts/translate-facts.mjs --folder divorce --lang zh
// Exit 2 = NAMED STOP [FREE_MODEL_KEY_MISSING] / [MODEL_PLAN_UNREADABLE] / [NOTHING_TRANSLATED];
// a batch no $0 lane answers is NAMED STOP [NO_FREE_MODEL] for that batch (left untranslated).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFactsFiles } from './verify-facts.mjs';
import { factKey, bannedWord, factProblems, untranslated } from '../site/lib/gate.mjs';
import { freeRead } from 'search-loop/free-reader';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Which models run is the model plan, never this repo: kind 4 = public writing in bulk (verified
// public facts, no personal text). config/llm_routing.json keeps only the $0 policy.
export const PLAN_KIND = 4;
const SETUP_STOPS = new Set(['MODEL_PLAN_UNREADABLE', 'FREE_MODEL_KEY_MISSING', 'UNKNOWN_KIND', 'KIND_NOT_SERVED']);
const LANG = { zh: 'Simplified Chinese (zh-Hans) for Chinese speakers living in the United States', ko: 'Korean for Korean speakers living in the United States' };
const nums = (s) => (String(s).match(/\d+(?:[.,]\d+)*/g) || []).map((n) => n.replace(/,/g, '')).sort().join('|');

// One translation through the plan. Returns { model, out } with the parsed JSON, or null when no
// $0 lane gave usable JSON (two reads). A setup stop (no plan, no key) throws: nothing can run.
// PaidCostError from the reader is never caught here.
export async function ask(messages, { read = freeRead } = {}) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await read({ kind: PLAN_KIND, messages, temperature: 0.2, maxTokens: 4096 });
    if (!r.ok) {
      if (SETUP_STOPS.has(r.stop)) throw Object.assign(new Error(`NAMED STOP [${r.stop}] ${r.reason}`), { exitCode: 2 });
      return null;
    }
    const m = /\{[\s\S]*\}/.exec(r.text || '');
    try { if (m) return { model: r.model, out: JSON.parse(m[0]) }; } catch { /* not JSON: ask once more */ }
  }
  return null;
}

async function main() {
  const a = process.argv.slice(2), folder = a[a.indexOf('--folder') + 1], lang = a[a.indexOf('--lang') + 1];
  if (!LANG[lang] || !folder) { console.error('usage: --folder <folder> --lang zh|ko'); process.exit(1); }
  const verified = JSON.parse(readFileSync(join(ROOT, 'site', 'data', 'verified', `${folder}.json`), 'utf8')).facts;
  const outDir = join(ROOT, 'site', 'data', 'translations', folder); mkdirSync(outDir, { recursive: true });
  let total = 0;
  for (const { data } of readFactsFiles([folder])) {
    const file = join(outDir, `${data.subtopic}.${lang}.json`);
    const prev = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { facts: {} };
    const todo = new Map(), clean = (t) => t && !untranslated(t, lang);
    for (const e of Object.values(data.states || {})) for (const f of e.facts || []) { const k = factKey(f); if (verified[k] && !factProblems(f).length && !clean(prev.facts[k])) todo.set(k, f.claim_en); }
    const facts = Object.fromEntries(Object.entries(prev.facts).filter(([, t]) => !untranslated(t, lang))), models = new Set(prev.models || []);
    let title = prev.title;
    const sys = { role: 'system', content: `You translate short factual sentences from US government sources into natural ${LANG[lang]}. Translate every ordinary word: no English word may remain except official names. Keep every number, dollar amount, date, form number and official agency or court name exactly as written (you may add a short ${lang === 'zh' ? 'Chinese' : 'Korean'} gloss in parentheses after an English proper name). Keep the meaning exact: add nothing, give no advice, never use words meaning "best", "proves", "admissible", "court-ready" or "win your case". Return only JSON.` };
    if (!title || untranslated(title, lang)) {
      title = null;
      const r = await ask([sys, { role: 'user', content: `Translate this page title template. Keep the placeholder {state} exactly once. Frame it for US residents. Return {"title":"..."}.\n${data.title_en}` }]);
      if (r?.out?.title && /\{state\}/.test(r.out.title) && !bannedWord(r.out.title)) { title = r.out.title; models.add(r.model); }
    }
    const items = [...todo.entries()];
    for (let i = 0; i < items.length; i += 25) {
      const batch = items.slice(i, i + 25);
      const r = await ask([sys, { role: 'user', content: `Translate each value. Return {"t":{"<id>":"<translation>",...}} with the same ids.\n${JSON.stringify(Object.fromEntries(batch))}` }]);
      if (!r) { console.log(`NAMED STOP [NO_FREE_MODEL] ${folder}/${data.subtopic}: batch ${i / 25 + 1} untranslated; re-run later`); continue; }
      models.add(r.model);
      for (const [k, en] of batch) { const t = r.out?.t?.[k]; if (typeof t === 'string' && t.trim() && nums(t) === nums(en) && !bannedWord(t) && !untranslated(t, lang)) facts[k] = t.trim(); }
    }
    total += Object.keys(facts).length - Object.keys(prev.facts).length;
    writeFileSync(file, JSON.stringify({ schema: 'kmp-translation-v1', folder, subtopic: data.subtopic, lang, review: 'launched without a native reader (owner ruling 2 Nov 2026)', translated_on: new Date().toISOString().slice(0, 10), models: [...models], title, facts }, null, 1) + '\n');
    console.log(`${folder}/${data.subtopic} ${lang}: ${Object.keys(facts).length} facts translated (${todo.size} new asked), title ${title ? 'ok' : 'MISSING'}`);
  }
  if (!total && !process.argv.includes('--allow-none')) { console.error('NAMED STOP [NOTHING_TRANSLATED]'); process.exit(2); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(e.exitCode || 1); });
