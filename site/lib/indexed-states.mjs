import { readFileSync } from 'node:fs';

// Which single-state pages search engines are asked to list (search recovery, step 6, 22 Dec 2026).
//
// About 2,500 near-alike state pages went up in one push, and Google then stopped showing almost the whole
// site. Two kinds stay in search: the groups below, and every page that already earned visits (a click, or
// EARNS_VIEWS views, in the saved 90-day Search Console file). Every other single-state page stays live, linked
// and readable; it says "noindex,follow", and leaves the sitemaps, llms-full.txt and the hreflang pairs.
//
// TO UNDO IT ALL, change this one line to false:
export const HIDE_THIN_STATE_PAGES = true;

// The one allow-list: language -> folder -> subtopics. Add a subtopic here to put its state pages back.
export const INDEXED_STATE_PAGES = {
  en: {
    iep: ['evaluation-timeline', 'transition-planning'],
    workplace: ['minimum-wage', 'teen-work-hours-and-permits', 'discrimination-complaint-deadlines'],
    va: ['dd214-and-military-records', 'va-regional-office'],
    executor: ['creditor-claims-deadlines'],
    tenant: ['security-deposit-return-deadline'],
  },
  es: { workplace: ['minimum-wage'] },
};

/** Views in the 90-day file that keep a page with no click. */
export const EARNS_VIEWS = 20;

/** The state pages that earned visits, worked out from Search Console page rows. */
export const earnedPages = (rows, statePaths) => {
  const own = new Set(statePaths);
  return rows.filter((r) => own.has(r.path) && (r.clicks > 0 || r.views >= EARNS_VIEWS)).map((r) => r.path).sort();
};

// Written by scripts/kept-state-pages.mjs from data/search-console/pages_90d.json. Never edit it by hand.
export const EARNED = new Set(JSON.parse(readFileSync(new URL('../data/kept-state-pages.json', import.meta.url), 'utf8')).pages);

// Pages inside those groups that are near-copies of a neighbour and that nobody found (search repair, 28 Dec 2026).
// One path a line; remove a line to put that page back in search. A page that earned visits stays in anyway.
export const WEAK = new Set(JSON.parse(readFileSync(new URL('../data/weak-state-pages.json', import.meta.url), 'utf8')).pages);

/** Is this state page one that search engines may list? */
export const stateIndexed = (lang, folder, subtopic, path, hide = HIDE_THIN_STATE_PAGES, weak = WEAK) =>
  !hide || EARNED.has(path) || (!weak.has(path) && !!INDEXED_STATE_PAGES[lang]?.[folder]?.includes(subtopic));
