// Reads each compared app's own public page (its US App Store listing through Apple's lookup API, or the
// help page named in its row) and records, in site/data/compare.json, where it was read, when, and which
// of the KeepMyProof proof features its own words mention. GET only; nothing is posted anywhere.
// The comparison pages say "does not mention X" only where this read found no mention of X.
//   node scripts/read-compare-listings.mjs
// Each page is asked once, plainly, with no browser name. One that refuses keeps its last reading and that
// reading's date, and is listed under COULD NOT READ, OPEN BY HAND.
// Exit 2 = NAMED STOP [LISTING_UNREAD] when no page could be read, or an unread row has no earlier reading
// (the file is left unchanged).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'site', 'data', 'compare.json');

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
    const r = await fetch(`https://itunes.apple.com/lookup?id=${row.appStoreId}&country=us`);
    if (!r.ok) throw Error(`HTTP ${r.status}`);
    const x = (await r.json()).results?.[0];
    if (!x?.description) throw Error('the store shows no listing');
    return { label: 'app-store', app: x.trackName, owner: x.sellerName, url: x.trackViewUrl.split('?')[0], text: x.description };
  }
  const r = await fetch(row.sourcePage);
  if (!r.ok) throw Error(`HTTP ${r.status}`);
  return { label: 'help-page', app: row.name, owner: row.owner, url: row.sourcePage, text: plain(await r.text()) };
}

/** Reads every row once. An unread row keeps its last reading and date; `hand` lists it to open by hand. */
export async function readAll(apps, { today, read: get = read, pause = 1200 } = {}) {
  const hand = [], never = [];
  for (const row of apps) {
    try {
      const got = await get(row);
      row.listing = { label: got.label, app: got.app, owner: got.owner, url: got.url, read: today, mentions: mentions(got.text) };
    } catch (e) {
      const url = row.listing?.url ?? row.sourcePage ?? `https://apps.apple.com/us/app/id${row.appStoreId}`;
      hand.push(`- ${url} (${e.message}; ${row.listing ? `last read ${row.listing.read}` : 'never read'})`);
      if (!row.listing) never.push(row.slug);
    }
    await new Promise((r) => setTimeout(r, pause));
  }
  return { hand, never };
}

async function main() {
  const data = JSON.parse(readFileSync(FILE, 'utf8')), today = new Date().toISOString().slice(0, 10);
  const { hand, never } = await readAll(data.apps, { today });
  console.log([`COULD NOT READ, OPEN BY HAND: ${hand.length} address${hand.length === 1 ? '' : 'es'}, not checked in this run`, ...hand].join('\n'));
  if (never.length || hand.length === data.apps.length) { console.error(`NAMED STOP [LISTING_UNREAD] ${never.length ? `no reading at all for ${never.join(', ')}` : 'no page could be read'}`); process.exit(2); }
  writeFileSync(FILE, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`read ${data.apps.length - hand.length} of ${data.apps.length} listings on ${today}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
