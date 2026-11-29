// Reads each compared app's own public page (its US App Store listing through Apple's lookup API, or the
// help page named in its row) and records, in site/data/compare.json, where it was read, when, and which
// of the KeepMyProof proof features its own words mention. GET only; nothing is posted anywhere.
// The comparison pages say "does not mention X" only where this read found no mention of X.
//   node scripts/read-compare-listings.mjs
// Exit 2 = NAMED STOP [LISTING_UNREAD] when any row's page could not be read (the file is left unchanged).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'site', 'data', 'compare.json');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; listing-check)' };

/** What the comparison rows can say is missing. A plain word test on the app's own text, never a guess at meaning. */
export const MENTIONS = {
  pdf: /\bpdfs?\b/i,
  checklist: /check-?lists?\b/i,
  fingerprint: /\b(sha-?256|hash(es|ed)?|checksums?|fingerprint (of|for) (each|every) file)\b/i,
};
export const mentions = (text) => Object.fromEntries(Object.entries(MENTIONS).map(([k, re]) => [k, re.test(text)]));
const plain = (html) => html.replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

async function read(row) {
  if (row.appStoreId) {
    const r = await fetch(`https://itunes.apple.com/lookup?id=${row.appStoreId}&country=us`, { headers: UA });
    const x = r.ok ? (await r.json()).results?.[0] : null;
    if (!x?.description) throw Error(`no listing for ${row.slug}`);
    return { label: 'app-store', app: x.trackName, owner: x.sellerName, url: x.trackViewUrl.split('?')[0], text: x.description };
  }
  const r = await fetch(row.sourcePage, { headers: UA });
  if (!r.ok) throw Error(`${row.sourcePage} ${r.status}`);
  return { label: 'help-page', app: row.name, owner: row.owner, url: row.sourcePage, text: plain(await r.text()) };
}

async function main() {
  const data = JSON.parse(readFileSync(FILE, 'utf8')), today = new Date().toISOString().slice(0, 10), failed = [];
  for (const row of data.apps) {
    try {
      const got = await read(row);
      row.listing = { label: got.label, app: got.app, owner: got.owner, url: got.url, read: today, mentions: mentions(got.text) };
    } catch (e) { failed.push(`${row.slug}: ${e.message}`); }
    await new Promise((r) => setTimeout(r, 1200));
  }
  if (failed.length) { console.error(`NAMED STOP [LISTING_UNREAD] ${failed.join('; ')}`); process.exit(2); }
  writeFileSync(FILE, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`read ${data.apps.length} listings on ${today}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
