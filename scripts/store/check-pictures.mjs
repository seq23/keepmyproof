#!/usr/bin/env node
// Reads every committed store picture with OCR (tesseract) and stops if one states a price or says anything is free
// (Apple 2.3.7). It reads the whole picture, so app text inside the screen counts, not only our headline.
//   node scripts/store/check-pictures.mjs [dir holding app-store/ and play/]   (default: store/)
// It never passes on what it could not read: a missing tesseract or language, a missing or extra picture, a language
// folder it has no reader for, or a picture with too little readable text is a NAMED STOP.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { pictureHits } from './price-words.mjs';

const run = promisify(execFile);
const ROOT = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '../../store'));
const stop = (code, why) => { console.error(`NAMED STOP [${code}] ${why}`); process.exit(1); };
// Per listing language: the tesseract models, and the letters that prove the picture was really read.
const LANGS = {
  en: { ocr: 'eng', script: /[a-z]/gi },
  es: { ocr: 'spa+eng', script: /[a-záéíóúñ]/gi },
  zh: { ocr: 'chi_sim+eng', script: /[\u3400-\u9fff]/g },
  ko: { ocr: 'kor+eng', script: /[\uac00-\ud7af]/g },
};
const MIN_LETTERS = 12;
const num = (n, p) => Array.from({ length: n }, (_, i) => `${p}-${String(i + 1).padStart(2, '0')}.png`);
const SETS = [['app-store', [...num(10, 'iphone'), ...num(10, 'ipad')]], ['play', num(8, 'phone')]];

let have;
try { have = new Set(execFileSync('tesseract', ['--list-langs'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).split(/\s+/)); }
catch (e) { stop('OCR_UNAVAILABLE', `tesseract did not run: ${e.message}`); }
const needed = [...new Set(Object.values(LANGS).flatMap(l => l.ocr.split('+')))];
const missing = needed.filter(l => !have.has(l));
if (missing.length) stop('OCR_UNAVAILABLE', `tesseract has no language data for ${missing.join(', ')}`);

const pictures = [];
for (const [store, names] of SETS) {
  const base = join(ROOT, store);
  if (!existsSync(base)) stop('PICTURE_COUNT', `${store}/ is missing`);
  const dirs = readdirSync(base, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  const unknown = dirs.filter(d => !LANGS[d]);
  if (unknown.length) stop('PICTURE_LANGUAGE', `${store}/${unknown.join(', ')}: no reader for this language; add it to LANGS and its words to price-words.mjs`);
  for (const lang of Object.keys(LANGS)) {
    const dir = join(base, lang), found = existsSync(dir) ? readdirSync(dir).filter(f => /\.(png|jpe?g)$/i.test(f)).sort() : [];
    if (found.join() !== [...names].sort().join()) stop('PICTURE_COUNT', `${store}/${lang} holds ${found.length} pictures, expected ${names.join(' ')}`);
    pictures.push(...names.map(f => ({ lang, label: `${store}/${lang}/${f}`, file: join(dir, f) })));
  }
}

// Two layouts: the page as a whole (3) and scattered text (11), so small words inside the app screen are read too.
async function read({ lang, file, label }) {
  const reads = [];
  for (const psm of ['3', '11']) {
    try { reads.push(pictureHits((await run('tesseract', [file, '-', '-l', LANGS[lang].ocr, '--psm', psm, 'tsv'], { maxBuffer: 16e6, env: { ...process.env, OMP_THREAD_LIMIT: '1' } })).stdout)); }
    catch (e) { stop('PICTURE_UNREAD', `${label}: tesseract failed: ${String(e.stderr || e.message).trim().slice(0, 200)}`); }
  }
  const letters = (reads[0].text.match(LANGS[lang].script) ?? []).length;
  if (letters < MIN_LETTERS) return { label, unread: letters };
  return { label, hits: [...new Set(reads.flatMap(r => r.hits))] };
}

const results = [];
let next = 0;
await Promise.all(Array.from({ length: availableParallelism() }, async () => {
  while (next < pictures.length) results.push(await read(pictures[next++]));
}));
results.sort((a, b) => a.label.localeCompare(b.label));
const unread = results.filter(r => r.unread !== undefined), priced = results.filter(r => r.hits?.length);
for (const r of unread) console.error(`NAMED STOP [PICTURE_UNREAD] ${r.label}: only ${r.unread} letters read`);
for (const r of priced) console.error(`NAMED STOP [PICTURE_STATES_PRICE] ${r.label}: ${r.hits.join(' | ')}`);
if (unread.length || priced.length) process.exit(1);
console.log(`check-pictures: ${results.length} store pictures read, no price and no "free" in any.`);
