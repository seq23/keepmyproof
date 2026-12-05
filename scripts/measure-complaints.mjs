// Counts complaints in competitors' most recent US App Store reviews (Apple's public reviews feed)
// and writes site/data/alternatives.json for the "alternative to" pages. Counts only: no review is
// quoted and no reviewer is named. Competitor names appear on the website only, never in store copy
// (scripts/validate.mjs honest-claims). Re-run monthly; each page shows the date and sample size.
//   node scripts/measure-complaints.mjs
// Exit 2 = NAMED STOP [NO_REVIEWS_READ] when no competitor's feed could be read.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const COMPETITORS = [
  { slug: 'keepsafe', name: 'Keepsafe', app: 'Secret Photo Vault: Keepsafe', id: 510873505, kind: 'photo vault' },
  { slug: 'private-photo-vault', name: 'Private Photo Vault', app: 'Private Photo Vault - Pic Safe', id: 417571834, kind: 'photo vault' },
  { slug: 'vaultaire', name: 'Vaultaire', app: 'Photo Vault - Vaultaire', id: 6758529311, kind: 'photo vault' },
  { slug: 'timestamp-it', name: 'Timestamp It', app: 'Timestamp It - Proof Camera', id: 327756085, kind: 'timestamp camera' },
  { slug: 'appclose', name: 'AppClose', app: 'AppClose', id: 1019290876, kind: 'co-parenting app' },
  { slug: 'ourfamilywizard', name: 'OurFamilyWizard', app: 'OurFamilyWizard Co-Parent App', id: 497405393, kind: 'co-parenting app' },
  { slug: 'talkingparents', name: 'TalkingParents', app: 'TalkingParents: Co-Parent App', id: 1092220726, kind: 'co-parenting app' },
];
// What was lost, named next to the loss word (review of #66, 21 Nov 2026: a bare "lost|gone" counted
// "BUGS ARE GONE" and "the price has gone up"). A review counts as data loss only when a loss word and a
// thing a person keeps in the app sit in the same clause, at most four words apart, in either order.
const LOSS = String.raw`(?:lost|lose|losing|loses|gone|disappeared|disappear|vanished|deleted|erased|wiped(?: out)?|missing)`;
const GAP = String.raw`(?:[^\s.!?;]+\s+){0,4}?`;
export const KEPT = {
  files: String.raw`(?:photos?|pictures?|pics|videos?|files?|documents?|images?|media|memories|everything|data|vault)`,
  messages: String.raw`(?:messages?|texts?|threads?|conversations?|chats?|records?|transcripts?|journal|entries)`,
};
const near = (noun) => new RegExp(String.raw`\b${LOSS}\s+${GAP}${noun}\b|\b${noun}\s+${GAP}${LOSS}\b`, 'gi');
// Not a loss: relief ("I thought I lost everything"), a negation or a worry ("can't be deleted", "from being
// deleted", "make sure my videos are not lost", "end up losing"), the person's own act ("I erased some videos
// by accident", "I deleted the app"), or an imperative ("Lose the videos when you load the app").
const RELIEF = /\bthought (?:i|we) (?:had )?(?:lost|lose)\b/i;
const NOT_A_LOSS = /\b(?:not|never|n't|cannot|can't|won't|wouldn't|from being|end up|afraid of|worried about|concerned about)\s+(?:\S+\s+){0,2}$|\b(?:i|we)\s+(?:\S+\s+)?$/i;
const IMPERATIVE = /(?:^|[.!?]\s+)$/;
const lostKind = (kind) => ({ test: (raw) => { const t = raw.replace(/[\u2018\u2019]/g, "'"); return !RELIEF.test(t) && [...t.matchAll(near(KEPT[kind]))].some((m) => {
  const before = t.slice(Math.max(0, m.index - 40), m.index), loss = new RegExp(String.raw`^${LOSS}\b`, 'i').test(m[0]);
  const at = loss ? before : t.slice(Math.max(0, m.index + m[0].search(new RegExp(String.raw`\b${LOSS}\b`, 'i')) - 40), m.index + m[0].search(new RegExp(String.raw`\b${LOSS}\b`, 'i')));
  if (NOT_A_LOSS.test(at)) return false;
  if (loss && IMPERATIVE.test(before) && /^lose\b/i.test(m[0])) return false;
  return true;
}); } });
export const THEMES = {
  lost_files: lostKind('files'),
  lost_messages: lostKind('messages'),
  price: /\b(?:subscription|subscribe|subscribed|expensive|overpriced|price|pricing|charged|charging|refund|paywall)\b/i,
};
export const MIN_SAMPLE = 20;

/** lost = a review that names lost photos/files OR lost messages (counted once). */
export function countThemes(reviews) {
  const counts = Object.fromEntries([...Object.keys(THEMES), 'lost'].map((k) => [k, 0]));
  for (const r of reviews) {
    const t = `${r.title}. ${r.body}`.replace(/\s+/g, ' ');
    let anyLost = false;
    for (const [k, re] of Object.entries(THEMES)) if (re.test(t)) { counts[k]++; if (k.startsWith('lost_')) anyLost = true; }
    if (anyLost) counts.lost++;
  }
  return counts;
}

/**
 * Up to 3 pages of an app's most recent reviews. A refused page (not 2xx) or an EMPTY FIRST PAGE is a feed
 * that was not read, never "0 recent reviews": 1 Dec 2026 every one of the 7 feeds came back with nothing,
 * the old code counted that as 0 reviews each (SAMPLE_TOO_SMALL) and the month went unmeasured. Each page
 * is tried 3 times with a pause; still nothing → throws, and main() names it FEED_UNREAD with the reason.
 */
export async function reviewsOf(id, { fetchImpl = fetch, pause = (ms) => new Promise((r) => setTimeout(r, ms)), tries = 3 } = {}) {
  const out = [];
  for (let page = 1; page <= 3; page++) {
    let list = null, why = '';
    for (let t = 1; t <= tries && !list; t++) {
      if (t > 1) await pause(5000 * t);
      try {
        const r = await fetchImpl(`https://itunes.apple.com/us/rss/customerreviews/page=${page}/id=${id}/sortby=mostrecent/json`, { signal: AbortSignal.timeout(20000) });
        if (!r.ok) { why = `Apple answered ${r.status}`; continue; }
        const entries = (await r.json())?.feed?.entry || [];
        const got = (Array.isArray(entries) ? entries : [entries]).filter((e) => e['im:rating']);
        if (got.length || page > 1) list = got; else why = 'the feed answered with no reviews';
      } catch (e) { why = String(e?.message ?? e).slice(0, 80); }
    }
    if (!list) {
      if (page === 1) throw new Error(`${why} (${tries} tries)`);
      break; // a later page that will not load: keep the pages already read
    }
    if (!list.length) break;
    out.push(...list.map((e) => ({ title: e.title?.label || '', body: e.content?.label || '' })));
  }
  return out;
}

/** Apps whose feed was not read this month keep last month's measured row (its own dated sample), so a
 * page that was live never vanishes because Apple's feed blinked. Pure. */
export function keepUnread(rows, prevApps = [], unreadSlugs = []) {
  const have = new Set(rows.map((r) => r.slug));
  return [...rows, ...prevApps.filter((a) => unreadSlugs.includes(a.slug) && !have.has(a.slug))];
}

/**
 * Each app's first_measured is written once, the first time it is measured (the day its page first goes
 * live), and carried over on every later run; measured is the newest run. The page's published date is
 * first_measured and its updated date is measured.
 */
export function carryFirstMeasured(rows, prevApps = [], today) {
  const first = Object.fromEntries(prevApps.map((a) => [a.slug, a.first_measured ?? a.measured]));
  return rows.map((r) => ({ ...r, first_measured: first[r.slug] ?? today }));
}

async function main() {
  const today = new Date().toISOString().slice(0, 10), rows = [], stops = [], unread = [];
  for (const c of COMPETITORS) {
    let reviews = [];
    try { reviews = await reviewsOf(c.id); } catch (e) { stops.push(`NAMED STOP [FEED_UNREAD] ${c.name}: ${e.message}`); unread.push(c.slug); continue; }
    if (reviews.length < MIN_SAMPLE) { stops.push(`NAMED STOP [SAMPLE_TOO_SMALL] ${c.name}: ${reviews.length} recent reviews (< ${MIN_SAMPLE}); no page`); continue; }
    rows.push({ ...c, measured: today, sample: reviews.length, counts: countThemes(reviews),
      store_url: `https://apps.apple.com/us/app/id${c.id}`, feed_url: `https://itunes.apple.com/us/rss/customerreviews/id=${c.id}/sortby=mostrecent/json` });
  }
  for (const s of stops) console.log(s);
  if (!rows.length) { console.error('NAMED STOP [NO_REVIEWS_READ] no competitor feed could be read'); process.exit(2); }
  const file = join(ROOT, 'site', 'data', 'alternatives.json');
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  rows.splice(0, rows.length, ...keepUnread(carryFirstMeasured(rows, prev?.apps, today), prev?.apps, unread));
  writeFileSync(file, JSON.stringify({ schema: 'kmp-alternatives-v1', method: 'Apple public reviews feed, US store, up to the 150 most recent reviews per app; a review counts as lost data only when it names what was lost (photos, videos or files; or messages and records) within four words of a loss word such as lost, gone or deleted, so \"bugs are gone\" or \"the price has gone up\" do not count; a price complaint names the subscription, price, charges or a refund. Rules: scripts/measure-complaints.mjs.', apps: rows, stops }, null, 1) + '\n');
  for (const r of rows) console.log(`${r.name}: ${r.sample} reviews, lost ${r.counts.lost} (files ${r.counts.lost_files}, messages ${r.counts.lost_messages}), price ${r.counts.price}`);
  if (prev) console.log(`previous run: ${prev.apps.map((a) => a.measured).join(',')}`);
  console.log(`RESULT measured ${rows.filter((r) => r.measured === today).length} of ${COMPETITORS.length} apps; ${stops.filter((x) => x.includes('SAMPLE_TOO_SMALL')).length} too few reviews; ${unread.length} feed(s) not read, kept at last month's numbers`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
