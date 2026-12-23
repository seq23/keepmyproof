// Which single-state pages search engines are asked to list (search recovery, step 6, 22 Dec 2026).
//
// About 2,500 near-alike state pages went up in one push, and Google then stopped showing almost the whole
// site. Only the groups below stay in search. Every other single-state page stays live, linked and readable;
// it says "noindex,follow", and leaves the sitemaps, llms-full.txt and the hreflang pairs.
//
// TO UNDO IT ALL, change this one line to false:
export const HIDE_THIN_STATE_PAGES = true;

// The one allow-list: language -> folder -> subtopics. Add a subtopic here to put its state pages back.
export const INDEXED_STATE_PAGES = {
  en: {
    iep: ['evaluation-timeline', 'transition-planning'],
    workplace: ['minimum-wage', 'teen-work-hours-and-permits'],
    va: ['dd214-and-military-records', 'va-regional-office'],
    executor: ['creditor-claims-deadlines'],
    tenant: ['security-deposit-return-deadline'],
  },
  es: { workplace: ['minimum-wage'] },
};

/** Is this subtopic's state page, in this language, one that search engines may list? */
export const stateIndexed = (lang, folder, subtopic, hide = HIDE_THIN_STATE_PAGES) =>
  !hide || !!INDEXED_STATE_PAGES[lang]?.[folder]?.includes(subtopic);
