/**
 * Every rival price the site prints has the day it was read on the rival's own page, and none may be older than
 * MAX_AGE_DAYS (brief K1, 23 Dec 2026; the same rule as ApprovalPrep's rival promo pages). No rows is a failure, not a
 * pass: a check that finds nothing to check has checked nothing. Run by scripts/validate.mjs (rival-price-age).
 */
export const MAX_AGE_DAYS = 60;

/** The dated reads behind the prices: compare.json price claims, every read in alternative-plans.json, and the guide pages that quote rivals (`rivalsRead`). */
export function rivalPriceRows({ compare, plans, landings }) {
  const fromCompare = (compare?.apps ?? []).flatMap((a) => (a.claims ?? []).filter((c) => c.topic === 'price').map((c) => ({ at: `compare.json ${a.slug}`, read: c.read })));
  const fromPlans = Object.entries(plans?.plans ?? {}).map(([slug, p]) => ({ at: `alternative-plans.json plans.${slug}`, read: p.checked }));
  const fromPromo = Object.entries(plans?.promo ?? {}).filter(([slug]) => !slug.startsWith('_')).flatMap(([slug, p]) => [
    p.checked,
    ...(p.official ?? []).map((x) => x.read),
    ...(p.rows ?? []).map((x) => x.them?.read),
    ...(p.section ? [] : [p.versus?.read]),
  ].map((read) => ({ at: `alternative-plans.json promo.${slug}`, read })));
  const fromGuides = (landings ?? []).filter((x) => 'rivalsRead' in x).map((x) => ({ at: `guide ${x.id}`, read: x.rivalsRead }));
  return { 'compare.json': fromCompare, 'alternative-plans.json plans': fromPlans, 'alternative-plans.json promo': fromPromo, guides: fromGuides };
}

/** One line per problem, empty when every price is fresh. `now` is any moment of today. */
export function rivalPriceProblems(sources, now = Date.now()) {
  const today = Date.parse(new Date(now).toISOString().slice(0, 10)), problems = [];
  for (const [name, rows] of Object.entries(rivalPriceRows(sources))) {
    if (!rows.length) problems.push(`${name}: no rival price found to check`);
    for (const { at, read } of rows) {
      const age = /^\d{4}-\d{2}-\d{2}$/.test(read ?? '') ? (today - Date.parse(read)) / 86_400_000 : NaN;
      if (!(age >= 0 && age <= MAX_AGE_DAYS)) problems.push(`${at}: read ${read ?? 'never'}; re-read the rival's own page and store the price and date (limit ${MAX_AGE_DAYS} days)`);
    }
  }
  return [...new Set(problems)];
}
