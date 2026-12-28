// Listing repair, 28 Dec 2026: pages Google already lists carry the links that help it find the others.
// /questions/ puts every question page two clicks from home, and the English custody pages link the
// OurFamilyWizard promo code page. Words are not pinned: only which page links to which.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderAll, questionHub } from '../site/build.mjs';

const { files, pages } = renderAll();
const main = (file: string) => /<main\b[\s\S]*<\/main>/.exec(files[file])![0];
const links = (html: string) => [...html.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
const HUB = '/questions/', PROMO = '/ourfamilywizard-promo-code';

test('every question page is one click from /questions/, and /questions/ is one click from home', () => {
  const asked = pages.filter((p) => p.path.startsWith(HUB) && p.path !== HUB && p.index);
  assert.ok(asked.length >= 30, `only ${asked.length} question pages are built`);
  const listed = links(main('questions/index.html'));
  assert.deepEqual(asked.filter((p) => !listed.includes(p.path)).map((p) => p.path), []);
  assert.ok(links(main('index.html')).includes(HUB), 'the English home page links the hub');
  assert.ok(files['sitemap-questions.xml'].includes(`${HUB}</loc>`), 'the hub is in the sitemap');
});

test('every link on /questions/ goes to a page the build makes', () => {
  const built = new Set(pages.map((p) => p.path));
  const inside = links(main('questions/index.html')).filter((l) => l.startsWith('/'));
  assert.ok(inside.length > 30);
  assert.deepEqual(inside.filter((l) => !built.has(l)), []);
});

test('each subject ends its list with its checklist link, so it is as tall as the question links', () => {
  const lists = [...main('questions/index.html').matchAll(/<ul class="more">([\s\S]*?)<\/ul>/g)].map((m) => links(m[1]));
  assert.ok(lists.length >= 5);
  for (const list of lists) assert.ok(!list.at(-1)!.startsWith(HUB), `${list.at(-1)} is a question, not the subject's page`);
  assert.doesNotMatch(main('questions/index.html'), /<p><a href=/);
});

test('a new question page that no heading names is still listed', () => {
  const made: Record<string, string> = {};
  const path = '/questions/a-page-the-engine-wrote-today/';
  const fake = { 'new.html': '<html lang="en"><main><h1>A page written today?</h1><script type="application/ld+json">{"datePublished":"2027-01-09"}</script></main></html>' };
  let added: { updated?: string } = {};
  questionHub((p: { html: string; updated?: string }) => { made.hub = p.html; added = p; }, fake, [{ path, file: 'new.html', index: true }], {});
  assert.ok(made.hub.includes(`<a href="${path}">`), 'the new page is linked');
  assert.equal(added.updated, '2027-01-09', 'the hub takes the date of the newest page it lists');
});

test('the English custody state pages and the co-parenting log tool link the OurFamilyWizard promo code page', () => {
  assert.ok(pages.some((p) => p.path === PROMO && p.index), 'the promo page is built and in search');
  const custody = pages.filter((p) => p.state?.subtopic === 'custody-and-parenting-plans');
  const english = custody.filter((p) => p.state!.lang === 'en');
  assert.ok(english.length > 0);
  for (const p of english) assert.ok(links(main(p.file)).includes(PROMO), `${p.path} does not link ${PROMO}`);
  for (const p of custody.filter((p) => p.state!.lang !== 'en')) assert.ok(!links(main(p.file)).includes(PROMO), `${p.path} is not English`);
  assert.ok(links(main('tools/co-parenting-log-printable.html')).includes(PROMO));
  assert.ok(!links(main('es/herramientas/registro-de-crianza-para-imprimir.html')).includes(PROMO));
});

// A safety detail, so its wording is pinned: hiding moves the one picture, and "delete the original" would destroy it.
test('the hidden-folder page links Apple and never says an original stays behind to delete', () => {
  const page = main('questions/empty-hidden-folder-iphone-screenshot/index.html');
  assert.ok(new Set(links(page)).has('https://support.apple.com/en-us/104987'));
  assert.doesNotMatch(page, /delete the original camera roll copy|original file remains/i);
});
