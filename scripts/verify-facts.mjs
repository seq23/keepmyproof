// Re-fetches every source in site/data/facts/<folder>/*.json and keeps a fact only if its quote is
// on the page (whitespace-, case- and typography-insensitive) and it passes the offline gate
// (official source, no banned claim word, every number in the claim is in the quote).
// Writes site/data/verified/<folder>.json: the verified fact keys with their check date, and every
// fact or state that was dropped as a NAMED STOP line. The site generator publishes only facts
// whose key is in that manifest, and only states with at least 3 of them.
//   node scripts/verify-facts.mjs [--folder divorce] [--keep-on-fetch-error]
// Sources are read concurrently (10 at once, at most 2 per host: these are government servers). One
// request stops after 30 s; all reading stops after 25 minutes (KMP_FACTS_TIME_LIMIT_MS). A source not
// read by then is a fetch error like any other, and the run exits 3 = NAMED STOP [TIME_LIMIT].
// Exit 0 = manifests written and at least one state page publishable; 2 = NAMED STOP [NO_FACTS] or
// [NOTHING_VERIFIED]. --keep-on-fetch-error (the weekly refresh) keeps a fact's previous check date
// when its source cannot be read, so one flaky government server does not unpublish pages; a page that
// answers and no longer has the quote always drops the fact.
// Each source is asked once, plainly, as what we are. A page that refuses that is never asked again posing
// as a browser (owner's side, 24 Dec 2026): it goes on the list "COULD NOT READ, OPEN BY HAND" with its
// address, and is counted there and nowhere else, never as checked. After someone has opened it and seen
// the quote, they put that day on the fact in site/data/verified/<folder>.json; the next run keeps it.
// A run that reads no source at all writes nothing: NAMED STOP [NOTHING_READ], exit 2 (3 if the time
// limit is why), so an outage never looks like a passed check and never drops or deletes a fact.
import { appendFileSync, readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { factProblems, factKey, quoteOnPage, sourceText, gateState, claimCounts } from '../site/lib/gate.mjs';
import { STATES } from '../site/lib/states.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FOLDERS = ['divorce', 'workplace', 'va', 'executor', 'iep', 'tenant'];
// KMP_FACTS_DIR / KMP_VERIFIED_DIR: preview a research branch's files without touching the repo's.
const FACTS_DIR = process.env.KMP_FACTS_DIR || join(ROOT, 'site', 'data', 'facts'), OUT_DIR = process.env.KMP_VERIFIED_DIR || join(ROOT, 'site', 'data', 'verified');

/** Fetch a source as text: one plain `curl -sL`. PDFs go through pdftotext when installed. */
// Never execFileSync here: it blocks the event loop, so "concurrent" reads ran one at a time and the
// weekly run passed its 40-minute limit (run 50876397695, 21 Dec 2026).
const execFileAsync = promisify(execFile);
async function curl(url, signal) {
  const args = ['-sL', '--max-time', '30', '-o', '-', '-w', '\n%{http_code}', url];
  const { stdout: out } = await execFileAsync('curl', args, { encoding: 'buffer', maxBuffer: 64 << 20, timeout: 40000, signal });
  const cut = out.lastIndexOf(0x0a), code = Number(out.subarray(cut + 1).toString());
  return { code, body: out.subarray(0, cut) };
}
const asText = (body) => (body.subarray(0, 5).toString() === '%PDF-' ? pdfText(body) : sourceText(body.toString('utf8')));
/** Why a response is not the source page itself, or null when it is. A bot wall answers 2xx with a
 * challenge instead of the page (selfhelp.nvcourts.gov, 24 Nov 2026: 202 and a 198-byte meta refresh to
 * /.well-known/sgcaptcha/). Reading that as the page dropped every fact on it and would have unpublished a
 * live state page; it is a failed read, so --keep-on-fetch-error keeps the facts' last check. */
export function notThePage(code, body) {
  if (code < 200 || code >= 300) return `HTTP ${code}`;
  if (code === 202 || code === 204) return `HTTP ${code} (no page yet)`;
  if (body.length <= 100) return 'empty body';
  if (body.subarray(0, 5).toString() === '%PDF-') return null;
  const head = body.subarray(0, 4096).toString('utf8');
  if (/sgcaptcha|\/cdn-cgi\/challenge-platform|_Incapsula_Resource|awswaf|<title>\s*(?:Just a moment|Attention Required)/i.test(head)) return 'bot challenge page';
  if (body.length < 2048 && /http-equiv=["']?refresh/i.test(head)) return 'redirect-only page';
  return null;
}
export async function fetchSourceText(url, { signal } = {}) {
  signal?.throwIfAborted();
  let r;
  try { r = await curl(url, signal); }
  catch (e) { throw Error(`FETCH_FAILED no answer (curl ${e.code ?? String(e.message).slice(0, 40)})`); }
  const why = notThePage(r.code, r.body);
  if (why) throw Error(`FETCH_FAILED ${why.startsWith('HTTP') ? why : `HTTP ${r.code} ${why}`}`);
  return asText(r.body);
}
function pdfText(buf) {
  try { return execFileSync('pdftotext', ['-q', '-', '-'], { input: buf, maxBuffer: 64 << 20, timeout: 30000 }).toString('utf8'); }
  catch { throw Error('PDF_UNREADABLE pdftotext not available or failed'); }
}

/** At most `max` jobs run at once; the rest wait their turn. */
function limit(max) {
  let free = max;
  const waiting = [];
  return async (job) => {
    if (free) free--; else await new Promise((go) => waiting.push(go));
    try { return await job(); } finally { const next = waiting.shift(); if (next) next(); else free++; }
  };
}
/** A page that fills itself in later (selfhelp.nvcourts.gov, 24 Dec 2026) answers 200 with its menu and
 * "Loading...". If our words are not in it, the page was not read; it is not proof the words are gone. */
const stillLoading = (text) => /\bLoading(?:\.{3}|…)/.test(text);
/** True when a source could not be read for a reason of its own, not because the run ran out of time. */
const byHand = (e) => !e.startsWith(TIME_LIMIT);
const TIME_LIMIT = 'FETCH_FAILED TIME_LIMIT not read before the run\'s total time limit';
/** `fetchText` held to `concurrency` reads at once, `perHost` of them on one server, and none once
 * `signal` (the run's total time limit) has fired. A host's queue never holds another host's slot. */
export function politeFetcher(fetchText, { concurrency = 10, perHost = 2, signal } = {}) {
  const all = limit(concurrency), hosts = new Map();
  return (url) => {
    const host = URL.canParse(url) ? new URL(url).host : url;
    if (!hosts.has(host)) hosts.set(host, limit(perHost));
    return hosts.get(host)(() => all(async () => {
      if (signal?.aborted) throw Error(TIME_LIMIT);
      try { return await fetchText(url, { signal }); } catch (e) { throw signal?.aborted ? Error(TIME_LIMIT) : e; }
    }));
  };
}

/** Read every facts file: [{ folder, file, data }]. */
export function readFactsFiles(folders = FOLDERS) {
  const out = [];
  for (const folder of folders) {
    const dir = join(FACTS_DIR, folder);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) out.push({ folder, file: `${folder}/${f}`, data: JSON.parse(readFileSync(join(dir, f), 'utf8')) });
  }
  return out;
}

/**
 * The verification itself, with the fetcher injected (tests pass a fake one).
 * Returns per folder { facts: { key: date }, stops: [line], pages: n, checked: n, byHand: { address: { why, facts: n, last } } }.
 * checked counts only facts whose source was read in this run; last is the oldest date still shown from that address.
 */
export async function verifyFacts(files, { fetchText = fetchSourceText, today = new Date().toISOString().slice(0, 10), previous = {}, keepOnFetchError = false, concurrency = 10, perHost = 2, signal } = {}) {
  const result = {}, pageCache = new Map(), fetcher = politeFetcher(fetchText, { concurrency, perHost, signal });
  const getText = (url) => { if (!pageCache.has(url)) pageCache.set(url, fetcher(url).then((t) => ({ t }), (e) => ({ e: String(e.message || e) }))); return pageCache.get(url); };
  // Warm the cache, every source queued at once; the fetcher holds the limits.
  const urls = [...new Set(files.flatMap(({ data }) => Object.values(data.states || {}).flatMap((s) => (s.facts || []).map((f) => f.source_url)).filter(Boolean)))];
  await Promise.all(urls.map(getText));
  for (const { folder, file, data } of files) {
    const r = (result[folder] ||= { facts: {}, stops: [], pages: 0, checked: 0, byHand: {} });
    const prev = previous[folder]?.facts || {};
    if (data.folder !== folder) r.stops.push(`NAMED STOP [FILE_FOLDER_MISMATCH] ${file}: folder is "${data.folder}"`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.subtopic || '')) { r.stops.push(`NAMED STOP [FILE_SUBTOPIC] ${file}: subtopic "${data.subtopic}" is not kebab-case`); continue; }
    for (const [code, reason] of Object.entries(data.skips || {})) r.stops.push(`NAMED SKIP [RESEARCH_SKIP] ${folder}/${data.subtopic}/${code}: ${reason}`);
    const counts = claimCounts(data);
    for (const [code, entry] of Object.entries(data.states || {})) {
      const where = `${folder}/${data.subtopic}/${code}`;
      if (!STATES[code]) { r.stops.push(`NAMED STOP [UNKNOWN_STATE] ${where}`); continue; }
      let ok = 0;
      for (const [n, f] of (entry.facts || []).entries()) {
        const problems = factProblems(f);
        if (problems.length) { for (const [c, d] of problems) r.stops.push(`NAMED STOP [${c}] ${where}#${n + 1}: ${d}`); continue; }
        const key = factKey(f), got = await getText(f.source_url);
        const page = !got.e && !quoteOnPage(f.quote, got.t) && stillLoading(got.t) ? { e: 'FETCH_FAILED HTTP 200 page still loading' } : got;
        if (page.e) {
          const kept = keepOnFetchError ? prev[key] : undefined;
          if (byHand(page.e)) {
            const h = (r.byHand[f.source_url] ||= { why: page.e.replace('FETCH_FAILED ', ''), facts: 0, last: null });
            h.facts++; if (kept && (!h.last || kept < h.last)) h.last = kept;
          }
          if (kept) { r.facts[key] = kept; ok++; r.stops.push(`NAMED NOTE [FETCH_FAILED_KEPT] ${where}#${n + 1}: ${page.e}${byHand(page.e) ? `; open by hand: ${f.source_url}` : ''} (kept from ${kept})`); }
          else r.stops.push(`NAMED STOP [FETCH_FAILED] ${where}#${n + 1}: ${f.source_url} ${page.e}`);
          continue;
        }
        r.checked++;
        if (!quoteOnPage(f.quote, page.t)) { r.stops.push(`NAMED STOP [QUOTE_NOT_ON_PAGE] ${where}#${n + 1}: ${f.source_url}`); continue; }
        r.facts[key] = today; ok++;
      }
      const g = gateState(entry, r.facts, counts, { today: data.dated_rates ? today : null });
      if (g.facts) r.pages++;
      else r.stops.push(`NAMED STOP [${g.stop[0]}] ${where}: ${g.stop[1]}, state page not published`);
    }
  }
  return result;
}

/** The addresses a person has to open, one line each; the same address under two folders is one address. */
export function handList(results) {
  const all = new Map();
  for (const r of results) for (const [url, h] of Object.entries(r.byHand)) {
    const x = all.get(url); if (!x) { all.set(url, { ...h }); continue; }
    x.facts += h.facts; if (h.last && (!x.last || h.last < x.last)) x.last = h.last;
  }
  const lines = [...all].sort(([a], [b]) => a.localeCompare(b)).map(([url, h]) => `- ${url} (${h.why}; ${h.facts} fact${h.facts === 1 ? '' : 's'}, ${h.last ? `last read ${h.last}` : 'never read, not published'})`);
  return [`COULD NOT READ, OPEN BY HAND: ${all.size} address${all.size === 1 ? '' : 'es'}, not checked in this run`, ...lines];
}

async function main() {
  const args = process.argv.slice(2), only = args.includes('--folder') ? [args[args.indexOf('--folder') + 1]] : FOLDERS;
  const files = readFactsFiles(only);
  if (!files.length) { console.error('NAMED STOP [NO_FACTS] no files under site/data/facts/<folder>/'); process.exit(2); }
  const previous = Object.fromEntries(only.map((f) => [f, existsSync(join(OUT_DIR, `${f}.json`)) ? JSON.parse(readFileSync(join(OUT_DIR, `${f}.json`), 'utf8')) : {}]));
  let reads = 0, unread = 0;
  const reading = async (url, opts) => { const text = await fetchSourceText(url, opts); reads++; return text; };
  const signal = AbortSignal.timeout(Number(process.env.KMP_FACTS_TIME_LIMIT_MS) || 25 * 60_000), started = Date.now();
  const keepOnFetchError = args.includes('--keep-on-fetch-error');
  // Nothing is written until every source has been tried: a run that read none writes nothing.
  const manifests = [];
  // Federal facts the free tools use (site/data/tool-facts.json): same checks, one manifest. Read first,
  // so the run's time limit does not fall on them.
  const toolFile = join(ROOT, 'site', 'data', 'tool-facts.json'), hand = [];
  if (only === FOLDERS && existsSync(toolFile)) {
    const facts = JSON.parse(readFileSync(toolFile, 'utf8')).facts || [], ok = {}, stops = [], byHandTools = {}, get = politeFetcher(reading, { signal });
    const was = existsSync(join(OUT_DIR, 'tools.json')) ? JSON.parse(readFileSync(join(OUT_DIR, 'tools.json'), 'utf8')).facts : {};
    let checked = 0;
    for (const f of facts) {
      const p = factProblems(f), key = factKey(f);
      if (p.length) { stops.push(`NAMED STOP [${p[0][0]}] tools/${f.id}: ${p[0][1]}`); continue; }
      try {
        const text = await get(f.source_url); checked++;
        if (quoteOnPage(f.quote, text)) ok[key] = new Date().toISOString().slice(0, 10); else stops.push(`NAMED STOP [QUOTE_NOT_ON_PAGE] tools/${f.id}`);
      } catch (e) {
        const kept = keepOnFetchError ? was[key] : undefined;
        if (byHand(e.message)) { const h = (byHandTools[f.source_url] ||= { why: e.message.replace('FETCH_FAILED ', ''), facts: 0, last: kept || null }); h.facts++; }
        if (kept) ok[key] = kept;
        stops.push(kept ? `NAMED NOTE [FETCH_FAILED_KEPT] tools/${f.id}: ${e.message}; open by hand: ${f.source_url} (kept from ${kept})` : `NAMED STOP [FETCH_FAILED] tools/${f.id}: ${f.source_url} ${e.message}`);
      }
    }
    manifests.push({ schema: 'kmp-verified-v1', folder: 'tools', facts: ok, stops });
    hand.push({ byHand: byHandTools });
    unread += stops.filter((x) => x.includes('TIME_LIMIT')).length;
    console.log(`tools: ${checked} of ${facts.length} facts checked, ${Object.keys(ok).length} published${stops.length ? `; ${stops.join('; ')}` : ''}`);
  }
  const res = await verifyFacts(files, { fetchText: reading, previous, signal, keepOnFetchError });
  let pages = 0;
  for (const folder of only) {
    const r = res[folder];
    if (!r) { console.log(`NAMED STOP [FOLDER_MISSING] ${folder}: no facts files`); continue; }
    pages += r.pages; hand.push(r);
    const open = Object.values(r.byHand).reduce((n, h) => n + h.facts, 0);
    const facts = Object.fromEntries(Object.entries(r.facts).sort(([a], [b]) => a.localeCompare(b)));
    manifests.push({ schema: 'kmp-verified-v1', folder, facts, stops: r.stops });
    const byCode = {};
    unread += r.stops.filter((x) => x.includes('TIME_LIMIT')).length;
    for (const s of r.stops) { const c = /\[(\w+)\]/.exec(s)[1]; byCode[c] = (byCode[c] || 0) + 1; }
    console.log(`${folder}: ${r.checked} facts checked, ${open} not read (open by hand), ${Object.keys(facts).length} published, ${r.pages} state pages publishable; stops ${JSON.stringify(byCode)}`);
  }
  console.log(`read in ${Math.round((Date.now() - started) / 1000)} s`);
  const list = handList(hand).join('\n');
  console.log(list);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${list}\n`);
  const timeLimit = `NAMED STOP [TIME_LIMIT] ${unread} fact checks had no source read before the time limit`;
  if (!reads) {
    console.error('NAMED STOP [NOTHING_READ] no source could be read, so no manifest was written: nothing is changed or dropped');
    if (unread) console.error(timeLimit);
    process.exit(unread ? 3 : 2);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  for (const m of manifests) writeFileSync(join(OUT_DIR, `${m.folder}.json`), JSON.stringify(m, null, 1) + '\n');
  if (!pages) { console.error('NAMED STOP [NOTHING_VERIFIED] no state page has 3 verified facts'); process.exit(2); }
  if (unread) { console.error(`${timeLimit}; the manifests say which`); process.exitCode = 3; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
