// The day a dated figure turns over. The site is built when something is pushed, and a page shows the
// figures in force on its build day (site/build.mjs buildDay, served at /build-day.txt), so a rate that
// starts on 1 January needs a build on 1 January. .github/workflows/rate-day.yml runs this every day:
//   node scripts/rate-day.mjs plan    is any page different today from the day the live site was built?
//                                     If so, writes site/data/rate-day.json: committing it rebuilds the site.
//   node scripts/rate-day.mjs check   waits (bounded, 20 min) for the live site to be built today, then reads
//                                     every page the plan named and compares its figures with today's.
// Most days nothing turns over: 0 pages is a right answer, and the run says so (OUTPUT 0).
// Exit 2 = NAMED STOP: BUILD_DAY_UNREAD, PLAN_MISSING, DEPLOY_NOT_LIVE or OLD_FIGURE_LIVE.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { buildDay, loadFacts, renderAll } from '../site/build.mjs';
import { SITE } from '../site/config.mjs';
import { extractHtmlText } from '../site/lib/html-text.mjs';

const DAY = /^20\d\d-\d\d-\d\d$/;
export const PLAN = new URL('../site/data/rate-day.json', import.meta.url);

/** Pages that read differently on two build days, from the same facts: [{ path, file }] as built on `to`. */
export function turnedPages(facts, from, to) {
  if (from >= to) return [];
  const was = renderAll({ ...facts, today: from }).files, now = renderAll({ ...facts, today: to });
  return now.pages.filter((p) => String(was[p.file]) !== String(now.files[p.file])).map(({ path, file }) => ({ path, file }));
}

/** What a reader sees in the page's body, as one line of text. */
export const pageText = (html) => extractHtmlText(/<main>[\s\S]*<\/main>/.exec(html)?.[0] ?? '', { skipElements: ['script', 'style'], tagJoiner: ' ', skipJoiner: '', commentJoiner: ' ' }).replace(/\s+/g, ' ').trim();

/** Live pages that do not read as they should today: [path, why]. `get` returns { status, text }. */
export async function wrongPages(pages, files, get) {
  const wrong = [];
  for (const p of pages) {
    const r = await get(p.path), want = pageText(files[p.file]);
    if (r.status !== 200) wrong.push([p.path, `HTTP ${r.status}`]);
    else if (!want || pageText(r.text) !== want) wrong.push([p.path, 'does not show today\'s figures']);
  }
  return wrong;
}

class Stop extends Error {}
const stop = (name, why) => { throw new Stop(`NAMED STOP [${name}] ${why}`); };
const live = async (path) => {
  try { const r = await fetch(`${SITE.origin}${path}`, { headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(20000) }); return { status: r.status, text: await r.text() }; }
  catch (e) { return { status: 0, text: String(e?.message || e) }; }
};
const liveDay = async () => { const r = await live('/build-day.txt'), d = r.text.trim(); return r.status === 200 && DAY.test(d) ? d : null; };

async function plan() {
  const today = buildDay(), built = await liveDay();
  if (!built) stop('BUILD_DAY_UNREAD', `${SITE.origin}/build-day.txt did not answer with a day`);
  const pages = turnedPages(loadFacts(), built, today);
  console.log(`live site built ${built}, today ${today}: ${pages.length} pages change`);
  console.log(`OUTPUT ${pages.length} pages_to_rebuild`);
  if (pages.length) writeFileSync(PLAN, `${JSON.stringify({ day: today, built_before: built, run: process.env.GITHUB_RUN_ID || 'local', pages: pages.map((p) => p.path) }, null, 2)}\n`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `pages=${pages.length}\n`);
}

async function check() {
  let saved; try { saved = JSON.parse(readFileSync(PLAN, 'utf8')); } catch { stop('PLAN_MISSING', 'site/data/rate-day.json is not there: run plan first'); }
  if (!saved.pages?.length) stop('PLAN_MISSING', 'the plan names no page');
  let built = await liveDay();
  for (let i = 0; i < 40 && !(built >= saved.day); i++) { await new Promise((r) => setTimeout(r, 30000)); built = await liveDay(); }
  if (!(built >= saved.day)) stop('DEPLOY_NOT_LIVE', `the live site was built ${built || 'on an unread day'}, not ${saved.day}, after 20 minutes`);
  const now = renderAll({ ...loadFacts(), today: built }), pages = now.pages.filter((p) => saved.pages.includes(p.path));
  const wrong = await wrongPages(pages, now.files, live);
  for (const [path, why] of wrong) console.log(`  ${path}: ${why}`);
  console.log(`OUTPUT ${pages.length - wrong.length} pages_showing_todays_figures of ${saved.pages.length}`);
  if (wrong.length || pages.length !== saved.pages.length) stop('OLD_FIGURE_LIVE', `${wrong.length} wrong and ${saved.pages.length - pages.length} no longer built, of ${saved.pages.length} pages`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const run = { plan, check }[process.argv[2]];
  if (!run) { console.error('usage: node scripts/rate-day.mjs plan|check'); process.exit(64); }
  await run().catch((e) => { console.error(e instanceof Stop ? e.message : e); process.exitCode = 2; });
}
