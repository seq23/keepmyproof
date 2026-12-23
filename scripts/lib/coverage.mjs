// Which pages the Search Console job inspects, and how it counts them (scripts/search-console.mjs).
// Two groups: pages in the sitemap, and pages that left it but may still be live (the state pages that say
// noindex). The second group keeps its record, so we can see whether Google lets those pages go.

/** This run's pages: `perGroup` from each group, never-inspected first, then oldest. Removes no record. */
export function coverageQueue(known, sitemap, perGroup) {
  const listed = new Set(sitemap), at = (u) => String(known[u]?.inspected_at || '');
  const oldest = (urls) => urls.slice().sort((a, b) => at(a).localeCompare(at(b))).slice(0, perGroup);
  return [...oldest(sitemap), ...oldest(Object.keys(known).filter((u) => !listed.has(u)))];
}

/** Was the page removed or moved? No answer, or a server error, is not proof of that. */
export const isGone = (status) => status === 404 || status === 410 || (status >= 300 && status < 400);

/**
 * Inspects this run's pages and updates `known` in place. A page that left the sitemap keeps its record while it
 * is live; only a removed or redirected page loses it. `inspect(url)` gives Google's answer, or null when it fails.
 */
export async function refreshCoverage({ known, sitemap, perGroup, parallel, deadline, now, inspect, liveStatus }) {
  const listed = new Set(sitemap), queue = coverageQueue(known, sitemap, perGroup);
  const n = { asked: queue.length, done: 0, failed: 0, skipped: 0, gone: 0 };
  let i = 0;
  await Promise.all(Array.from({ length: parallel }, async () => {
    while (i < queue.length) {
      const u = queue[i++];
      if (Date.now() > deadline) { n.skipped++; continue; }
      if (!listed.has(u) && isGone(await liveStatus(u))) { delete known[u]; n.gone++; continue; }
      const s = await inspect(u);
      if (!s) { n.failed++; continue; }
      known[u] = { verdict: s.verdict || 'UNKNOWN', state: s.coverageState || 'unknown', last_crawl: s.lastCrawlTime || null, inspected_at: now, ...(listed.has(u) ? {} : { group: 'hidden' }) };
      n.done++;
    }
  }));
  return n;
}

/** Counts per group. Hidden pages never mix into the sitemap's numbers. */
export function coverageCounts(known, sitemap) {
  const listed = new Set(sitemap), groups = { sitemap: { inspected: 0, states: {} }, hidden: { inspected: 0, states: {} } };
  for (const [u, v] of Object.entries(known)) {
    const g = groups[listed.has(u) ? 'sitemap' : 'hidden'];
    g.inspected++; g.states[v.state] = (g.states[v.state] || 0) + 1;
  }
  return { ...groups.sitemap, hidden: groups.hidden };
}
