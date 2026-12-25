/**
 * Every rival price the site prints has the day it was read on the rival's own page (brief K1, 23 Dec 2026).
 * Nothing here turns main red because time passed: from WARN_DAYS the validator warns and names the page to
 * re-read, and past MAX_AGE_DAYS the build takes the figure out of the title, H1 and lead by itself (the dated
 * price lines lower down stay). What does fail: nothing to check, a price with no real date, a date still to
 * come, or an old figure that still reaches a title, H1 or lead.
 */
export const WARN_DAYS = 45;
export const MAX_AGE_DAYS = 60;

/** Whole days from a YYYY-MM-DD read to `today` (also YYYY-MM-DD); NaN when there is no real date. */
export const readAge = (read, today) => (/^\d{4}-\d{2}-\d{2}$/.test(read ?? '') ? (Date.parse(today) - Date.parse(read)) / 86_400_000 : NaN);

/** True when a price read on `read` may no longer stand in a headline. */
export const staleRead = (read, today) => !(readAge(read, today) <= MAX_AGE_DAYS);

/**
 * The dated reads behind the prices: compare.json price claims, every read in alternative-plans.json, and the
 * guide pages that quote rivals (`rivalsRead`). `pages` marks a read that backs a figure in a title, H1 or lead.
 */
export function rivalPriceRows({ compare, plans, landings }) {
  const row = (at, read, url, pages) => ({ at, read, url, ...(pages ? { pages } : {}) });
  const fromCompare = (compare?.apps ?? []).flatMap((a) => (a.claims ?? []).filter((c) => c.topic === 'price').map((c) => row(`compare.json ${a.slug}`, c.read, c.url)));
  const fromPlans = Object.entries(plans?.plans ?? {}).map(([slug, p]) => row(`alternative-plans.json plans.${slug}`, p.checked, p.url, p.counted && [`/alternatives/${slug}`, `/es/alternativas/${slug}`]));
  const fromPromo = Object.entries(plans?.promo ?? {}).filter(([slug]) => !slug.startsWith('_')).flatMap(([slug, p]) => {
    const at = `alternative-plans.json promo.${slug}`;
    return [
      row(at, p.checked, p.versus?.url ?? p.official?.[0]?.url),
      ...(p.official ?? []).map((x) => row(at, x.read, x.url)),
      ...(p.rows ?? []).map((x) => row(at, x.them?.read, x.them?.url)),
      ...(p.section ? [] : [row(at, p.versus?.read, p.versus?.url, [p.path])]),
    ];
  });
  const fromGuides = (landings ?? []).filter((x) => 'rivalsRead' in x).map((x) => row(`guide ${x.id}`, x.rivalsRead, (x.rivalsFrom ?? []).join(' ')));
  return { 'compare.json': fromCompare, 'alternative-plans.json plans': fromPlans, 'alternative-plans.json promo': fromPromo, guides: fromGuides };
}

/** The title, H1 and lead paragraph of a built page: the places a price is read without the date beside it. */
export const headline = (html) => [/<title>([\s\S]*?)<\/title>/, /<h1[^>]*>([\s\S]*?)<\/h1>/, /<p class="definition answer"[^>]*>([\s\S]*?)<\/p>/]
  .map((re) => re.exec(html)?.[1] ?? '').join(' | ');

/**
 * `errors` fail validate; `warnings` never do. `page(path)` gives the built HTML, `ourPrices` the dollar
 * amounts that are our own. `today` is YYYY-MM-DD.
 */
export function rivalPriceReport(sources, { today, page, ourPrices }) {
  const errors = [], warnings = [], ours = new Set(ourPrices.map((n) => `$${n}`));
  for (const [name, rows] of Object.entries(rivalPriceRows(sources))) {
    if (!rows.length) errors.push(`${name}: no rival price found to check`);
    for (const { at, read, url, pages } of rows) {
      const age = readAge(read, today);
      // A day of leeway: the build day is Pacific, and a read can be dated by someone already on the next day.
      if (!(age >= -1)) errors.push(`${at}: read ${read ?? 'never'}; store the day the price was read on ${url ?? "the rival's own page"}`);
      else if (age >= WARN_DAYS) warnings.push(`${at}: read ${read}, ${age} days ago; re-read ${url} and store the price and date (after ${MAX_AGE_DAYS} days it leaves titles, H1s and leads)`);
      if (!pages || !staleRead(read, today)) continue;
      for (const path of pages) {
        const html = page(path);
        if (!html) { errors.push(`${at}: ${path} is not built, so its headline cannot be checked`); continue; }
        const theirs = (headline(html).match(/\$\d+(?:\.\d\d)?/g) ?? []).filter((x) => !ours.has(x));
        if (theirs.length) errors.push(`${path}: ${theirs.join(', ')} in the title, H1 or lead, from a price read ${read ?? 'never'} (${at})`);
      }
    }
  }
  return { errors: [...new Set(errors)], warnings: [...new Set(warnings)] };
}
