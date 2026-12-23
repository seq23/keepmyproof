// Works out which state pages earned visits, from the saved Search Console page rows, and saves the list the
// site build reads (site/lib/indexed-states.mjs has the rule). Never edit the list by hand.
//   node scripts/kept-state-pages.mjs                  data/search-console/pages_90d.json -> site/data/kept-state-pages.json
//   node scripts/kept-state-pages.mjs --from <file>    first refresh pages_90d.json from a Search Console export
//     (tab-separated, "# <property> read <date>" on line 1, rows of url, clicks, views, position under "## pages 90 days")
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const ROWS = new URL('../data/search-console/pages_90d.json', import.meta.url), LIST = new URL('../site/data/kept-state-pages.json', import.meta.url);
const save = (f, o) => writeFileSync(f, JSON.stringify(o, null, 1) + '\n');
const from = process.argv.indexOf('--from');
if (from > 0) {
  const text = readFileSync(process.argv[from + 1], 'utf8');
  const rows = (text.split('## pages 90 days\n')[1] ?? '').split('\n##')[0].trim().split('\n').filter(Boolean).map((l) => {
    const [url, clicks, views, position] = l.split('\t');
    return { path: decodeURI(new URL(url).pathname), clicks: Number(clicks), views: Number(views), position: Number(position) };
  });
  if (!rows.length || rows.some((r) => !Number.isFinite(r.clicks) || !Number.isFinite(r.views))) { console.error('NAMED STOP [PAGE_ROWS_UNREAD] no readable page rows; nothing written'); process.exit(2); }
  save(ROWS, { schema: 'kmp-gsc-pages-90d-v1', read: /read (\S+)/.exec(text)?.[1] ?? null, days: 90,
    note: 'The export stops at 1,000 rows, so a page missing here is not proven to have no views.', rows });
}
if (!existsSync(LIST)) save(LIST, { pages: [] }); // the build reads it, so it must exist first
const { renderAll } = await import('../site/build.mjs'), { earnedPages } = await import('../site/lib/indexed-states.mjs');
const pages = earnedPages(JSON.parse(readFileSync(ROWS, 'utf8')).rows, renderAll().pages.filter((p) => p.state).map((p) => p.path));
if (!pages.length) { console.error('NAMED STOP [NO_PAGE_EARNED] the saved rows match no state page; list not changed'); process.exit(3); }
save(LIST, { note: 'Written by scripts/kept-state-pages.mjs. Do not edit by hand.', pages });
console.log(`OUTPUT kept-state-pages earned=${pages.length}`);
