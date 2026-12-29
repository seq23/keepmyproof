// Builds keepmyproof.com as static files (Cloudflare Pages project "keepmyproof", root dir `site`,
// build command `node build.mjs`, output `dist`). Plain Node, no dependencies, no network.
// Folder names and checklists come from ../topics.json; Terms and Privacy from ../store/<lang>.md;
// folder hubs from data/hubs.json; state pages from data/facts/<folder>/*.json, publishing only facts
// whose key is in data/verified/<folder>.json (scripts/verify-facts.mjs) and only states with at
// least 3 of them; "alternative to" pages from data/alternatives.json (scripts/measure-complaints.mjs);
// search-loop question pages from questions/ after the legal and VA gate below.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, PAGES } from './config.mjs';
import { OPERATING_SYSTEMS, storeLine, storeStatus, entityProfiles } from './lib/stores.mjs';
import { COPY, COMPARE, PROMO } from './copy.mjs';
import { folderNames } from './lib/folders.mjs';
import { CC, FOLDERS, FACTS_PAGE, ALT } from './cluster-copy.mjs';
import { COPY_CJK, CC_CJK, STATES_CJK, HUBS_CJK, LANG_NAME, HREFLANG, koSearchWords, koFormalOnce } from './copy-cjk.mjs';
import { STATES, STATE_CODES, slugify } from './lib/states.mjs';
import { gateState, bannedWord, htmlText, officialSource, claimCounts, factKey, enoughFacts, untranslated, zhSpacing } from './lib/gate.mjs';
import { valueKey, pageDays } from './lib/fact-days.mjs';
import { checklistPdf } from './pdf.mjs';
import { stateIndexed } from './lib/indexed-states.mjs';
import { repeatsPhrase, shortenNames, leansBack } from './lib/names.mjs';
import { TOOLS, EVENTS, calcData } from './tools.mjs';
import { subtopicTable, hasTable, keptPage, sharedExample, exampleDay } from './lib/subtopic-facts.mjs';
import { GUIDES, GUIDE_COPY } from './guides.mjs';
import { VAULT_HUB, LANDINGS, LIMITS } from './landings.mjs';
import { CJK_COPY } from './landings-cjk.mjs';
import { AMAZON_BOOKS, AMAZON_INDEX } from './amazon.mjs';
import { DISCLAIMER } from './disclaimer.mjs';
import { staleRead } from './lib/rival-prices.mjs';
import { placeAsks, playLink, ASK_END } from './ask.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const LANGS = ['en', 'es'];
const ALL_LANGS = ['en', 'es', 'zh', 'ko'];
for (const l of ['zh', 'ko']) { COPY[l] = COPY_CJK[l]; CC[l] = CC_CJK[l]; }
// Chinese state pages for divorce, Korean for executor (owner's yes, 2 Nov 2026); hubs and PDFs in both.
export const STATE_LANGS = { divorce: ['zh'], executor: ['ko'] };
for (const F of Object.values(FOLDERS)) for (const l of ['zh', 'ko']) { F.pdf[l] = `/checklists/${l}-${F.pdf.en.split('/').pop()}`; F.path[l] = `/${l}${F.path.en}`; }
const stateName = (code, l) => STATES[code][l] ?? STATES_CJK[l][code];
const stateSlug = (code, l) => STATES[code].slug[l] ?? STATES[code].slug.en;
/** Answer length: 40–60 words in English and Spanish; the same reading length in Chinese characters and Korean words. */
const RANGE = { en: [40, 60], es: [40, 60], zh: [60, 170], ko: [22, 55] };
const measure = (l, s) => (l === 'zh' ? String(s).replace(/[\s\p{P}]/gu, '').length : words(s));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (path) => SITE.origin + path;
const pathOf = (id, lang) => { const p = PAGES.find((x) => x.id === id); return p[lang] ?? (id === 'home' ? PAGES.find((x) => x.id === 'checklists')[lang] : null) ?? p.en; };
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const live = () => Boolean(SITE.stores.googlePlay || SITE.stores.appStore);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const ENTITY = JSON.parse(readFileSync(join(HERE, 'data', 'entity.json'), 'utf8'));
const SHORT_TITLES = JSON.parse(readFileSync(join(HERE, 'data', 'short-titles.json'), 'utf8'));

export function launchFolders(topics) {
  const folders = topics.topics.filter((t) => t.release === 'launch').sort((a, b) => a.folder_order - b.folder_order);
  if (folders.length !== topics.launch_folder_count) throw Error(`NAMED STOP [TOPICS_MISMATCH] ${folders.length} launch folders, topics.json says ${topics.launch_folder_count}`);
  return folders;
}

/** Terms and Privacy paragraphs from the store drafts (the one source the app store listing shares). */
export function legalSections(markdown) {
  const sections = markdown.split(/^## /m).slice(1).map((s) => {
    const [head, ...rest] = s.split('\n');
    return { head, paras: rest.join('\n').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean) };
  });
  const find = (re) => sections.find((s) => re.test(s.head))?.paras;
  const privacy = find(/privacy|privacidad/i), terms = find(/terms|términos/i);
  if (!privacy?.length || !terms?.length) throw Error('NAMED STOP [LEGAL_TEXT_MISSING] store/*.md has no Terms or Privacy section');
  return { privacy, terms };
}

// The KeepMyProof brand (approved 6 Nov 2026, design system https://claude.ai/artifact/MEf4smnGyZ6yHs3yYHdZKX):
// archive ground, graphite text, lockbox green for what you act on, brass only for the seal and date stamps,
// light and dark following the phone. Noto Serif 700 headings, Noto Sans body, Noto Sans Mono dates, self-hosted
// (Latin subset; nothing is fetched from a font service). Chinese and Korean fall back to the system CJK fonts,
// sans for headings too, as in the app.
const FONT_RANGE = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const CSS = `@font-face{font-family:"Noto Serif";font-weight:700;font-style:normal;font-display:swap;src:url(/noto-serif-700.woff2) format("woff2");unicode-range:${FONT_RANGE}}
@font-face{font-family:"Noto Sans";font-weight:100 900;font-style:normal;font-display:swap;src:url(/noto-sans.woff2) format("woff2");unicode-range:${FONT_RANGE}}
@font-face{font-family:"Noto Sans Mono";font-weight:500;font-style:normal;font-display:swap;src:url(/noto-sans-mono-500.woff2) format("woff2");unicode-range:${FONT_RANGE}}
:root{--bg:#F3F4F1;--fg:#1E2326;--mut:#5B6266;--card:#FFFFFF;--line:#D9DDD8;--ok:#0B6E4F;--onok:#FFFFFF;--okbg:#E3F1EA;--brass:#D9A441;--brassink:#7A5512;--brassbg:#F6EBD3;--red:#B42318;
--gold:var(--brass);--golddeep:var(--ok);--goldbg:var(--brassbg);
--serif:"Noto Serif","Noto Serif SC","Noto Serif KR",Georgia,serif;--sans:"Noto Sans","Noto Sans SC","Noto Sans KR","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Apple SD Gothic Neo","Malgun Gothic",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;--mono:"Noto Sans Mono",ui-monospace,Menlo,Consolas,monospace;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#121615;--fg:#EEF0EC;--mut:#A9B0AC;--card:#1B201F;--line:#2E3533;--ok:#4FC197;--onok:#0B1F17;--okbg:#16291F;--brass:#E2B65E;--brassink:#F0CF8A;--brassbg:#33290F;--red:#FF8A80;color-scheme:dark}}
:lang(zh),:lang(ko){--serif:var(--sans)}:lang(zh) .lbl,:lang(ko) .lbl{letter-spacing:0;font-family:var(--sans)}:lang(ko){word-break:keep-all}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.6 var(--sans);overflow-x:hidden;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%}
a{color:var(--ok);text-underline-offset:3px}a:focus-visible,summary:focus-visible,.btn:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--fg);outline-offset:2px}
main,header,footer{max-width:720px;margin:0 auto;padding:0 16px}
header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;min-height:64px;gap:4px 12px;border-bottom:1px solid var(--line);margin-bottom:4px}
.mark{display:inline-flex;align-items:center;min-height:44px;text-decoration:none}.mark img{display:block;height:32px;width:auto}
header nav{display:flex;flex-wrap:wrap;gap:0 8px}
.nav a,.lang{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;font-weight:600}
h1{font:700 30px/1.2 var(--serif);margin:20px 0 12px;letter-spacing:-.005em}h2{font:700 21px/1.33 var(--serif);margin:36px 0 10px}h3{font:600 18px/1.35 var(--sans);margin:0 0 6px}
h3 a{display:inline-flex;align-items:center;min-height:44px}
p{margin:0 0 12px}ul{margin:6px 0 12px;padding-left:22px}li{margin:0 0 6px}
.definition{font-size:18px;line-height:1.55}.lbl{font:500 12px/1.4 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--mut);margin:0}
.sub{font-size:15px;color:var(--mut)}.fine{font-size:12px;line-height:1.4}time{font-family:var(--mono);font-size:.92em}
.soon{background:var(--brassbg);color:var(--fg);border:1.5px solid var(--brass);border-radius:12px;padding:12px 16px;min-height:44px;margin:16px 0;font-weight:600}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;border-radius:12px;border:1.5px solid var(--ok);color:var(--ok);background:var(--card);font:600 16px/1.25 var(--sans);text-decoration:none;padding:8px 20px;margin:4px 8px 4px 0;cursor:pointer;text-align:center;max-width:100%}
.btn.primary{background:var(--ok);color:var(--onok)}
.box{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;margin:0 0 12px;overflow-wrap:anywhere}
.box ul{margin-bottom:0}.grid{display:grid;gap:12px}@media (min-width:640px){.grid.two{grid-template-columns:1fr 1fr}}
.more{list-style:none;padding:0;margin:8px 0 0;border-top:1px solid var(--line)}.more li{margin:0}.more a{display:flex;align-items:center;min-height:44px;font-weight:600}
.price{font:700 18px/1.4 var(--serif)}
details{background:var(--card);border:1px solid var(--line);border-radius:12px;margin:0 0 10px}
summary{cursor:pointer;min-height:48px;display:flex;align-items:center;padding:8px 16px;font-weight:600}
details p{padding:0 16px 14px;margin:0}
footer{border-top:1px solid var(--line);margin-top:40px;padding-top:16px;padding-bottom:40px;font-size:15px;color:var(--mut)}
footer nav{display:flex;flex-wrap:wrap;gap:0 16px}footer nav a{display:inline-flex;align-items:center;min-height:44px}
@media (min-width:900px){h1{font-size:36px}main,header,footer{max-width:760px}.grid{grid-template-columns:1fr 1fr}}`;
const CSS_EXTRA = `.crumbs{display:flex;flex-wrap:wrap;align-items:center;column-gap:6px;font-size:15px;color:var(--mut);margin:8px 0 0}.crumbs a{color:var(--mut);display:inline-flex;align-items:center;min-height:44px}
.answer{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--ok);border-radius:12px;padding:12px 16px}
.facts li{margin:0 0 10px}.links{columns:2;column-gap:24px}@media (max-width:560px){.links{columns:1}}.links a{display:inline-block;min-height:32px;padding:6px 0}
.fact{font-size:15px;color:var(--mut)}.cmp{width:100%;border-collapse:collapse;font-size:15px}.cmp th,.cmp td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
input,select,textarea{font:inherit;color:var(--fg);background:var(--card);border:1px solid var(--line);border-radius:6px;min-height:44px;padding:6px 8px;max-width:100%}
label{display:inline-block;margin:0 8px 8px 0}
.pill img{border-radius:5px;margin-right:8px;flex:none}.pill{display:inline-flex;align-items:center;min-height:36px;padding:4px 14px;margin:14px 0 0;border-radius:999px;border:1.5px solid var(--ok);background:var(--okbg);color:var(--ok);font-weight:600;font-size:15px;text-decoration:none}
.offer{font-size:19px;margin:0 0 10px}.vline{font-weight:600}.hero{margin:4px 0 8px}.hero .btn{margin-top:0}
.chips{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:4px 0 12px}.chips li{margin:0}
.chips a{display:inline-flex;align-items:center;min-height:44px;padding:4px 12px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--fg);font-size:14px;text-decoration:none}
.stores{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}.store{display:inline-flex;align-items:center;min-height:32px;padding:2px 12px;border:1px solid var(--brass);border-radius:999px;background:var(--card);font-size:14px;font-weight:600}.store small{font:500 12px var(--mono);color:var(--mut);margin-left:6px;text-transform:uppercase;letter-spacing:.04em}
.states{margin:0 0 12px}.states tbody th{font-weight:600}.states a{display:inline-block;padding:4px 0}.states .src{display:block;font-size:14px;overflow-wrap:anywhere}
@media (max-width:560px){.long,.long thead,.long tbody{display:block}.long tr{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);border-top:0}.long thead tr{border-top:1px solid var(--line)}.long th,.long td{border:0}.long tr>:last-child{grid-column:1/-1;padding-top:0}.long td[data-h]::before{content:attr(data-h) ": ";color:var(--mut)}}
@media (max-width:560px){.stack thead{display:none}.stack th,.stack td{grid-column:1/-1}.stack td{padding-top:0}.stack tbody tr:first-child{border-top:1px solid var(--line)}}
.mainnav{display:flex}.mainnav a{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;font-weight:600}
.ask{border:1px solid var(--line);border-radius:12px;background:var(--card);padding:12px 14px;margin:14px 0;overflow-wrap:anywhere}.ask p{margin:0}.ask-line{font-weight:600;margin:0 0 8px!important}.ask .sub{margin-top:4px}@media print{.ask{display:none}}`;
const STYLE = CSS + CSS_EXTRA;
/** The approved logo (light and dark files, byte-identical to the design system); its alt keeps the header link's text "KeepMyProof". */
const LOGO = '<picture><source srcset="/logo-dark.svg" media="(prefers-color-scheme: dark)"><img src="/logo.svg" alt="KeepMyProof" width="199" height="32"></picture>';

function fmtDate(lang, iso = SITE.updated) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString({ es: 'es-US', zh: 'zh-CN', ko: 'ko-KR' }[lang] || 'en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** "What to gather and where to get it" (data/gather.json, English only). `changed` dates the page it sits on. */
const loadGather = () => readJson(join(HERE, 'data', 'gather.json'));
const gatherCites = (g) => g.items.flatMap((i) => i.sources).map((x) => ({ name: x.label, url: x.url }));
function gatherHtml(g, itemLink = () => '') {
  const source = (x) => `<a href="${esc(x.url)}" rel="noopener">${esc(x.label)}</a>`;
  const item = (i) => `<h3>${esc(i.name)}</h3><p>${i.text.map(esc).join(' ')}</p><p class="sub">Source: ${i.sources.map(source).join(' · ')}</p>${itemLink(i)}`;
  return `<h2 id="gather">${esc(g.h)}</h2>${g.items.map(item).join('')}${g.note ? `<p>${esc(g.note)}</p>` : ''}<p class="sub">Sources checked ${fmtDate('en', g.checked)}.</p><p>${esc(g.keep)}</p>`;
}

/** The one store switch: SITE.stores. Until a URL is set, "coming soon" and no link, badge or offer. */
function storeBlock(lang, path) {
  const c = COPY[lang], s = SITE.stores;
  const links = [s.googlePlay && `<a class="btn primary" href="${esc(playLink(path, 'top'))}">${c.googlePlay}</a>`, s.appStore && `<a class="btn" href="${esc(s.appStore)}">${c.appStore}</a>`].filter(Boolean);
  // A store still to come is named under the button, so an iPhone visitor is not left with only the Play link.
  return links.length ? `<p class="lbl">${c.getIt}</p><p data-ask="top">${links.join('')}</p>${storeStatus().soon.length ? `<p class="sub">${esc(storeLine(lang))}</p>` : ''}`
    : `<div class="soon"><p style="margin:0">${esc(c.comingSoon)}</p>${c.vaultBar ? `<p class="stores">${c.vaultBar.stores.map((x) => `<span class="store">${esc(x)}<small>${esc(c.vaultBar.soonTag)}</small></span>`).join('')}</p>` : ''}</div>`;
}

/**
 * SoftwareApplication with no rating ever. Offers carry the approved list prices from config.mjs (never typed here),
 * the same prices the home page shows under "What it costs" (search-readiness c3). Before launch each Offer says it is
 * coming soon and points at that price section, with no install link and no availability claim; install links and the
 * store as the Offer url arrive only with the one store switch.
 */
function appSchema(lang) {
  const c = COPY[lang], s = SITE.stores;
  const os = [s.googlePlay && 'Android', s.appStore && 'iOS'].filter(Boolean);
  const node = { '@type': 'SoftwareApplication', '@id': `${SITE.origin}/#app`, name: SITE.name, applicationCategory: 'UtilitiesApplication', operatingSystem: OPERATING_SYSTEMS,
    description: c.factSentence(SITE.freeItems), inLanguage: LANGS, publisher: { '@id': `${SITE.origin}/#organization` }, url: `${SITE.origin}/` };
  const store = s.googlePlay || s.appStore;
  const terms = os.length ? { url: store } : { url: `${SITE.origin}/#price`, description: c.comingSoon ?? COPY.en.comingSoon };
  node.offers = [{ '@type': 'Offer', name: c.free, price: '0', priceCurrency: 'USD', ...terms },
    { '@type': 'Offer', name: `${c.plus} (lifetime)`, price: SITE.prices.lifetimeUSD, priceCurrency: 'USD', ...terms }];
  if (os.length) node.installUrl = [s.googlePlay, s.appStore].filter(Boolean);
  return node;
}
const faqSchema = (lang, faq) => ({ '@type': 'FAQPage', inLanguage: lang, mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = (lang, faq) => `<h2>${esc(CC[lang].faqH)}</h2><div class="faq">${faq.map(([q, a, link]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}${link ? ` <a href="${esc(link.url)}" rel="noopener">${esc(link.label)}</a>` : ''}</p></details>`).join('')}</div>`;
const article = (lang, path, headline, desc, published, modified, citations = []) => ({ '@type': 'Article', headline: headline.slice(0, 110), description: desc, inLanguage: lang, url: url(path),
  mainEntityOfPage: { '@id': `${url(path)}#webpage` }, datePublished: published, dateModified: modified, author: { '@id': `${SITE.origin}/#organization` }, publisher: { '@id': `${SITE.origin}/#organization` },
  ...(citations.length ? { citation: citations.map((x) => ({ '@type': 'CreativeWork', name: x.name, url: x.url })) } : {}) });

/**
 * Search-readiness b1/b2/b10 (Boss OS checklist): every title 30–65 characters and naming KeepMyProof, every
 * meta description 120–160 characters. A page passes a list of title candidates, longest wording first; the first
 * that fits wins. A description too short is completed with the page's own extra sentences, then the fact sentence.
 */
const SUFFIX = ' | KeepMyProof';
const withSite = (t) => (/KeepMyProof/.test(t) ? t : `${t}${SUFFIX}`);
export function fitTitle(candidates, pads = []) {
  const given = [].concat(candidates).filter(Boolean).map((t) => String(t).replace(SUFFIX, ''));
  // Last resort: the same wording without its trailing clause (after a colon, a bracket or a comma).
  const clauses = given.flatMap((t) => [/:\s/, /\s[(（]/, /,\s/, /：/].map((re) => { const i = t.search(re); return i > 0 ? t.slice(0, i) : null; })).filter(Boolean);
  const all = [...given, ...clauses].map(withSite);
  const ok = all.find((t) => t.length >= 30 && t.length <= 65);
  if (ok) return ok;
  for (const t of all) for (const p of pads) { const x = t.replace(SUFFIX, `${p}${SUFFIX}`); if (x.length >= 30 && x.length <= 65) return x; }
  return all.filter((t) => t.length <= 65).sort((a, b) => b.length - a.length)[0] ?? all.sort((a, b) => a.length - b.length)[0];
}
export function fitDesc(desc, extras = []) {
  let d = String(desc).trim();
  const cjk = (s) => /[\u3000-\u9fff\uac00-\ud7af]/.test(s);
  for (const x of extras.filter(Boolean)) { if (d.length >= 120) break; const y = `${d}${cjk(d) ? '' : ' '}${String(x).trim()}`; d = y; }
  if (d.length > 160) {
    const cut = d.slice(0, 159), sentence = cut.match(/^[\s\S]*[.!?。！？](?=\s|$)/)?.[0];
    d = sentence && sentence.length >= 120 ? sentence : `${cut.replace(cjk(cut) ? /.$/ : /\s+\S*$/, '')}…`;
  }
  return d;
}

/**
 * One HTML page. alt = { en, es } paths of the page and its translation (null when it has none);
 * crumbs = [{ name, path }] after Home. Every page carries the disclaimer and the one fact sentence.
 */
const TITLE_PADS = { en: [' | Private papers app'], es: [' | App privada de papeles'], zh: [' | 私密文件手机应用', ' | 私密文件应用'], ko: [' | 비공개 서류 휴대폰 앱', ' | 비공개 서류 앱'] };
/**
 * Search-readiness c5: no Offer price in the JSON-LD that the visible page does not show. A node keeps its offers only
 * when every paid price is in the page's visible text (today the home and facts pages, which carry "What it costs");
 * everywhere else the app node stays, without offers, so no page claims a price it does not print.
 */
import { extractHtmlText } from './lib/html-text.mjs';
const visibleText = (h) => extractHtmlText(h, { skipElements: ['script', 'style'], tagJoiner: ' ', skipJoiner: ' ' });
export function offersShown(node, body) {
  if (!node?.offers) return node;
  const text = visibleText(body);
  if (node.offers.every((o) => Number(o.price) === 0 || text.includes(o.price))) return node;
  const { offers, ...rest } = node;
  return rest;
}

// Every Chinese page is tidied as it leaves shell(), the one place all of its text passes: model
// translations and joined copy left spaces between Chinese characters ("弗吉尼亚州 的…", "。 来源").
function shell(page) { const html = shellHtml(page); return page.lang === 'zh' ? zhSpacing(html) : html; }
const PROMO_FOOT = [['/ourfamilywizard-promo-code', 'OurFamilyWizard promo code'], ['/keepsafe-promo-code', 'Keepsafe promo code'], ['/vaultaire-promo-code', 'Vaultaire promo code']];
// `alt`: the page's translations, linked for readers. `hreflang`: the ones search engines are told about (null: none).
function shellHtml({ lang, path, alt, hreflang = alt, title: titles, desc: rawDesc, descMore = [], body, schema = [], crumbs = [], index = true, speakable = false, updated = SITE.updated }) {
  const c = COPY[lang];
  body = placeAsks(body, { lang, path, c, esc, soon: live() ? '' : storeBlock(lang, path) });
  const title = fitTitle(titles, TITLE_PADS[lang]), desc = fitDesc(rawDesc, [...descMore, c.factSentence(SITE.freeItems)]);
  const altLinks = hreflang ? ALL_LANGS.filter((l) => hreflang[l]).map((l) => `<link rel="alternate" hreflang="${HREFLANG[l]}" href="${url(hreflang[l])}">`).join('') + (hreflang.en ? `<link rel="alternate" hreflang="x-default" href="${url(hreflang.en)}">` : '') : '';
  // Language links: the page's own translations; every language's home is always reachable (zh/ko home = /zh/, /ko/).
  const langLinks = ALL_LANGS.filter((l) => l !== lang).map((l) => `<a class="lang" href="${alt?.[l] || pathOf('home', l)}" hreflang="${HREFLANG[l]}" lang="${HREFLANG[l]}">${LANG_NAME[l]}</a>`).join('');
  const graph = [
    { '@type': 'Organization', '@id': `${SITE.origin}/#organization`, name: SITE.name, url: `${SITE.origin}/`, logo: `${SITE.origin}/icon-512.png`, email: SITE.supportEmail, sameAs: entityProfiles(ENTITY.sameAs),
      parentOrganization: { '@type': 'Organization', '@id': SITE.parentOrg.id, name: SITE.parentOrg.name, legalName: SITE.parentOrg.legalName, url: SITE.parentOrg.url } },
    { '@type': 'WebPage', '@id': `${url(path)}#webpage`, url: url(path), name: title, description: desc, inLanguage: lang, dateModified: updated,
      isPartOf: { '@id': `${SITE.origin}/#website` }, publisher: { '@id': `${SITE.origin}/#organization` },
      ...(speakable ? { speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.definition', '.answer', '.faq'] } } : {}) },
    ...schema.map((n) => offersShown(n, body)),
  ];
  if (crumbs.length) graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ name: c.nav.home, path: pathOf('home', lang) }, ...crumbs].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: url(x.path) })) });
  const crumbHtml = crumbs.length > 1 ? `<nav class="crumbs" aria-label="Breadcrumb"><a href="${pathOf('home', lang)}">${esc(c.nav.home)}</a>${crumbs.slice(0, -1).map((x) => ` › <a href="${x.path}">${esc(x.name)}</a>`).join('')}</nav>` : '';
  const foot = ['home', 'about', 'checklists', 'tools', 'guides', 'facts', 'alternatives', 'terms', 'privacy', 'disclaimer', 'support'].map((p) => `<a href="${pathOf(p, lang)}"${p === 'about' ? ' rel="author"' : ''}>${c.nav[p]}</a>`).join('');
  // Our promo pages, in every English footer: Google knew none of them (Search Console, 28 Dec 2026: "unknown to Google", no referring page).
  const promoFoot = lang === 'en' && !['disclaimer', 'terms', 'privacy'].some((p) => path === pathOf(p, 'en')) ? PROMO_FOOT.map(([href, name]) => `<a href="${href}">${name}</a>`).join('') : '';
  const vaultFoot = c.vault ? `<a href="${VAULT_HUB.path[lang]}">${esc(c.vault.nav)}</a>` : '';
  return `<!doctype html><html lang="${HREFLANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url(path)}">${altLinks}
${index ? '' : '<meta name="robots" content="noindex,follow">'}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${url(path)}"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="${c.locale}">
<meta property="og:image" content="${SITE.origin}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="KeepMyProof">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${SITE.origin}/og.png">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" href="/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#F3F4F1" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#121615" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/noto-sans.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/noto-serif-700.woff2" as="font" type="font/woff2" crossorigin>
<style>${STYLE}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script></head>
<body><header><a class="mark" href="${pathOf('home', lang)}">${LOGO}</a>
${c.vaultBar ? `<nav class="mainnav" aria-label="${esc(c.vaultBar.nav)}"><a href="${VAULT_HREF[lang]}">${esc(c.vaultBar.nav)}</a></nav>` : ''}<nav aria-label="Language">${langLinks}</nav></header>
<main>${crumbHtml}${body}</main>
<footer><nav aria-label="${esc(c.nav.home)}">${foot}${vaultFoot}${promoFoot}${langLinks}</nav>
<p>${esc(c.disclaimer)}</p><p class="fact">${esc(c.factSentence(SITE.freeItems))}${live() ? '' : ` ${esc(c.comingSoon)}`}</p><p>${esc(c.madeBy)} <a href="${SITE.parentOrg.url}" rel="nofollow">${SITE.parentOrg.name}</a>. ${esc(c.updated)} <time datetime="${updated}">${fmtDate(lang, updated)}</time>.</p></footer>
</body></html>
`;
}

// The fixed pages (PAGES in config.mjs) go through shell() too.
function page({ lang, id, title, desc, body, schema = [], updated }) {
  const p = PAGES.find((x) => x.id === id);
  return shell({ lang, path: p[lang], alt: Object.fromEntries(ALL_LANGS.filter((l) => p[l]).map((l) => [l, p[l]])), title, desc, body, schema, updated, index: p.index, speakable: id === 'home' || id === 'facts',
    crumbs: id === 'home' ? [] : [{ name: COPY[lang].nav[id], path: p[lang] }] });
}

// Where the vault links point. /vault (the vault hub) replaces these when it is built; zh/ko read the English page.
const VAULT_HREF = VAULT_HUB.path;
const VAULT_CHIPS = { en: ['/vault', '/hide-pictures-from-camera-roll', '/keep-custody-screenshots-private'],
  es: ['/es/boveda', '/es/ocultar-fotos-del-carrete', '/es/capturas-de-custodia-privadas'], zh: ['/zh/vault', '/zh/hide-pictures-from-camera-roll', '/zh/keep-custody-screenshots-private'], ko: ['/ko/vault', '/ko/hide-pictures-from-camera-roll', '/ko/keep-custody-screenshots-private'] };
/** The vault badge, line, buttons and chips at the top of a home page (owner, 6 Nov 2026). primary = the main button [label, href] or null. */
function vaultHero(lang, primary) {
  const v = COPY[lang].vaultBar; if (!v) return '';
  const chips = VAULT_CHIPS[lang] || VAULT_CHIPS.en;
  return `<p class="vline">${esc(v.line)}</p><p class="hero">${primary ? `<a class="btn" href="${primary[1]}">${esc(primary[0])}</a>` : ''}<a class="btn" href="${VAULT_HREF[lang]}">${esc(v.see)}</a></p>
<ul class="chips">${v.chips.map((t, i) => `<li><a href="${chips[i]}">${esc(t)}</a></li>`).join('')}</ul>`;
}
// The badge carries the brand's own mark (the app tile: brass seal ring on lockbox green), never an emoji.
const vaultBadge = (lang) => { const v = COPY[lang].vaultBar; return v ? `<a class="pill" href="${VAULT_HREF[lang]}"><img src="/icon-192.png" alt="" role="presentation" width="20" height="20">${esc(v.badge)}</a>` : ''; };

// The price and the button on the first screen (walk of 22 Dec 2026: the button sat at 1,177 px on a 390 px phone).
const firstScreen = (lang, path) => `<p class="offer"><strong>${esc(COPY[lang].offer(SITE.freeItems, SITE.prices))}</strong></p>${storeBlock(lang, path)}`;
// Pages about doing something on an iPhone say plainly that our iPhone app is not out. Gone the day SITE.stores.appStore is set.
const iphoneNotice = (lang) => (SITE.stores.appStore || !SITE.stores.googlePlay ? '' : `<p class="box" data-iphone-app>${esc(COPY[lang].iphoneNotOut)}</p>`);

const list = (xs) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

/** The vault feature line (owner yes, 6 Nov 2026: a feature, not the lead): below the papers story, EN and ES only (the guides exist in those two). */
function vaultSection(lang) {
  const v = COPY[lang].vault; if (!v) return '';
  const g = (id) => GUIDES.find((x) => x.id === id);
  const links = [[VAULT_HUB[lang].h1, VAULT_HUB.path[lang]], [VAULT_GUIDE[lang].h1, guidePath(VAULT_GUIDE, lang)], [v.altLabel, `${lang === 'en' ? '/alternatives/' : '/es/alternativas/'}private-photo-vault`],
    ...['hide-screenshots-iphone', 'hide-documents-iphone', 'hide-screenshots-android', 'hide-documents-android', 'keep-texts-private'].map((id) => [g(id)[lang].h1, guidePath(g(id), lang)])];
  return `<h2>${esc(v.h)}</h2><p class="answer">${esc(v.answer)}</p><p>${esc(v.iphone)}</p><ul class="more">${links.map(([t, href]) => `<li><a href="${href}">${esc(t)} ›</a></li>`).join('')}</ul>`;
}

const HOME_UPDATED = { en: '2026-12-28', es: '2026-12-22' };
/** The English pages whose readers are choosing between the same apps, and the promo pages each one links to. */
const VAULT_PROMO = ['keepsafe', 'vaultaire'], CUSTODY_PROMO = ['ourfamilywizard'];
const RELATED_PROMO = {
  'private-photo-vault-app': VAULT_PROMO, 'hide-photos-iphone': VAULT_PROMO, 'hide-photos-android': VAULT_PROMO, 'secret-photo-vault': VAULT_PROMO, 'hide-pictures-camera-roll': VAULT_PROMO,
  'custody-screenshots-private': CUSTODY_PROMO, 'custody-log': CUSTODY_PROMO, 'prepare-for-divorce': CUSTODY_PROMO, 'screenshots-evidence': CUSTODY_PROMO,
};
/** The line English custody pages carry for a parent weighing a paid co-parenting app, and the day they gained it. */
const COPARENT_ASK_ADDED = '2026-12-28';
const COPARENT_ASK = '<p data-promo-link>Looking at paid co-parenting apps too? Before you pay for one, see what we found when we looked for an <a href="/ourfamilywizard-promo-code">OurFamilyWizard promo code</a>: its prices and the discounts it lists itself.</p>';
/** The promo pages alternativePages() builds, for the home page, /vault and the related pages to link; `only` picks some. */
function promoLinks(only) {
  const file = join(HERE, 'data', 'alternative-plans.json'), promo = existsSync(file) ? readJson(file).promo || {} : {};
  return Object.entries(promo).filter(([slug, p]) => !slug.startsWith('_') && !p.section && (!only || only.includes(slug))).map(([, p]) => [PROMO.en.codeLink(p.name), p.path]);
}
/** The home page's way to the pages that compare one payment with a monthly one (English only, as those pages are). */
const moneySection = () => `<h2>${esc(PROMO.en.moneyH)}</h2>${linkList([...promoLinks(), [LANDINGS.find((x) => x.id === 'private-photo-vault-app').en.h1, '/private-photo-vault-app'], [PROMO.en.altLink('TalkingParents'), '/alternatives/talkingparents']])}`;
function home(lang, folders, hubs) {
  const c = COPY[lang], n = SITE.freeItems, faq = c.faq(n);
  const folderHtml = folders.map((f) => `<div class="box"><h3>${hubs[f.id] ? `<a href="${hubPath(hubs, f.id, lang)}">${esc(f.display_name[lang])}</a>` : esc(f.display_name[lang])}</h3><ul>${f.checklist_items.map((i) => `<li>${esc(i.name[lang])}</li>`).join('')}</ul>${
    f.id === 'va-disability-papers' ? `<p class="sub">${esc(c.vaNote)} <a href="${SITE.vaHelp}" rel="noopener">${esc(c.vaLink)}</a></p>` : ''}${
    c.folderMore?.[f.id] ? `<ul class="more">${c.folderMore[f.id].map(([t, href]) => `<li><a href="${href}">${esc(t)}</a></li>`).join('')}</ul>` : ''}</div>`).join('');
  const body = `${vaultBadge(lang)}<h1>${esc(c.h1)}</h1>${firstScreen(lang, pathOf('home', lang))}<p class="definition">${esc(c.definition)}</p>${c.useAs ? `<p>${esc(c.useAs)}</p>` : ''}${vaultHero(lang, [`${c.nav.checklists} ›`, pathOf('checklists', lang)])}
<h2>${esc(c.foldersH)}</h2><p class="sub">${esc(c.foldersSub)} <a href="${pathOf('checklists', lang)}">${esc(c.nav.checklists)}</a></p><div class="grid">${folderHtml}</div>${lang === 'en' ? '\n<p><a href="/questions/">Read the questions people ask about their papers</a></p>' : ''}
<h2>${esc(c.privateH)}</h2>${list(c.privateList)}
${vaultSection(lang)}
<h2>${esc(c.datesH)}</h2>${list(c.datesList)}
<h2>${esc(c.backupH)}</h2>${list(c.backupList)}
<h2 id="price">${esc(c.priceH)}</h2><div class="grid two"><div class="box"><h3>${esc(c.free)}</h3>${list(c.freeList(n))}</div>
<div class="box"><h3>${esc(c.plus)}</h3>${list(c.plusList)}<p class="price">${esc(c.plusPrice(SITE.prices))}</p></div></div>${c.priceNotes(n).map((p) => `<p class="sub">${esc(p)}</p>`).join('')}
${lang === 'en' ? moneySection() : ''}
<h2>${esc(c.faqH)}</h2><div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
  const schema = [
    { '@type': 'WebSite', '@id': `${SITE.origin}/#website`, url: `${SITE.origin}/`, name: SITE.name, inLanguage: LANGS, publisher: { '@id': `${SITE.origin}/#organization` } },
    faqSchema(lang, faq), appSchema(lang),
  ];
  return page({ lang, id: 'home', title: c.homeTitle, desc: c.homeDesc(n), body, schema, updated: HOME_UPDATED[lang] });
}

/** Who runs the site, by its legal name (owner ruling 29 Nov 2026), and where to write. withEntity=false where the page text already names it. */
const operatorLine = (c, withEntity = true) => `<p>${withEntity ? `${esc(c.madeBy)} ${esc(c.legalEntity)}. ` : ''}${esc(c.mailLabel)} ${esc(SITE.parentOrg.mail)}</p>`;

function legal(lang, id, paras) {
  const c = COPY[lang], key = id === 'terms' ? 'terms' : 'privacy';
  const body = `<p><a href="${pathOf('home', lang)}">${esc(c.back)}</a></p><h1>${esc(c[`${key}H1`])}</h1><p class="sub">${esc(c.updated)} <time datetime="${SITE.updated}">${fmtDate(lang)}</time></p>
${paras.map((p) => `<p>${esc(p)}</p>`).join('\n')}${key === 'privacy' && c.heardLine ? `\n<p>${esc(c.heardLine)}</p>` : ''}
${key === 'terms' ? `\n<p><a href="${pathOf('disclaimer', lang)}">${esc(c.nav.disclaimer)} ›</a></p>` : ''}
<p>${esc(c.contactLine)} <a href="mailto:${SITE.supportEmail}">${SITE.supportEmail}</a>.</p>
${operatorLine(c, key !== 'terms')}`;
  return page({ lang, id, title: c[`${key}Title`], desc: c[`${key}Desc`], body });
}

/** The disclaimer (site/disclaimer.mjs): the answer first, then one section per trip wire, then where to get real help. */
function disclaimer(lang) {
  const c = COPY[lang], d = DISCLAIMER[lang];
  const links = (xs) => `<ul class="more">${xs.map(([t, href]) => `<li><a href="${esc(href)}"${href.startsWith('http') ? ' rel="noopener"' : ''}>${esc(t)} ›</a></li>`).join('')}</ul>`;
  const body = `<h1>${esc(d.h1)}</h1><p class="definition answer">${esc(d.answer)}</p><p class="sub">${esc(c.updated)} <time datetime="${DISCLAIMER_UPDATED}">${fmtDate(lang, DISCLAIMER_UPDATED)}</time></p>
${d.sections.map(([h, t, yes, no, xs]) => `<h2>${esc(h)}</h2><p>${esc(t)}</p>${yes ? `<div class="grid two"><div class="box"><h3>${esc(d.doH)}</h3>${list(yes)}</div><div class="box"><h3>${esc(d.neverH)}</h3>${list(no)}</div></div>` : ''}${xs?.length ? links(xs) : ''}`).join('\n')}
<h2>${esc(d.helpH)}</h2>${links(d.help)}
<p>${esc(c.contactLine)} <a href="mailto:${SITE.supportEmail}">${SITE.supportEmail}</a>.</p>
${operatorLine(c)}`;
  return page({ lang, id: 'disclaimer', title: [d.title], desc: d.desc, body });
}
const DISCLAIMER_UPDATED = '2026-11-13';

function support(lang) {
  const c = COPY[lang];
  const body = `<p><a href="${pathOf('home', lang)}">${esc(c.back)}</a></p><h1>${esc(c.supportH1)}</h1><p>${esc(c.supportIntro)}</p>
<p class="lbl">${esc(c.supportEmailLabel)}</p><p><a class="btn" href="mailto:${SITE.supportEmail}">${SITE.supportEmail}</a></p>
${c.supportTopics.map(([h, t]) => `<div class="box"><h3>${esc(h)}</h3><p>${esc(t)}</p></div>`).join('')}`;
  return page({ lang, id: 'support', title: c.supportTitle, desc: c.supportDesc, body });
}

function about(lang) {
  const c = COPY[lang], a = c.about;
  const body = `<h1>${esc(a.h1)}</h1><p class="definition answer">${esc(a.answer)}</p>
${a.sections.map(([h, t, xs]) => `<h2>${esc(h)}</h2><p>${esc(t)}</p>${xs ? list(xs) : ''}`).join('\n')}
<p>${esc(c.contactLine)} <a href="mailto:${SITE.supportEmail}">${SITE.supportEmail}</a>. <a href="${SITE.parentOrg.url}" rel="nofollow">${esc(SITE.parentOrg.name)}</a> · <a href="${ENTITY.sameAs[0]}" rel="noopener">${esc(a.source)}</a></p>
${operatorLine(c)}
${faqHtml(lang, a.faq)}`;
  return page({ lang, id: 'about', title: a.title, desc: a.desc, body, schema: [{ '@type': 'AboutPage', name: a.h1, about: { '@id': `${SITE.origin}/#organization` } }, faqSchema(lang, a.faq)] });
}

function notFound() {
  const e = COPY.en, s = COPY.es;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(e.notFoundTitle)}</title><meta name="robots" content="noindex"><link rel="icon" href="/favicon.ico"><style>${STYLE}</style></head>
<body><main><h1>${esc(e.notFoundH1)}</h1><p>${esc(e.notFoundBody)}</p><p><a class="btn" href="/">${esc(e.back)}</a></p>
<h2 lang="es">${esc(s.notFoundH1)}</h2><p lang="es">${esc(s.notFoundBody)}</p><p><a class="btn" href="/es/" lang="es">${esc(s.back)}</a></p></main></body></html>
`;
}

// ---------- folder clusters: hub ↔ subtopic ↔ state ↔ neighbouring states ----------

const hubPath = (hubs, topicId, lang) => (lang === 'en' ? '/' : `/${lang}/`) + hubFor(hubs, topicId, lang).slug;
const hubFor = (hubs, topicId, lang) => hubs[topicId][lang] ?? HUBS_CJK[topicId][lang];
const fill = (s, code, l = 'en') => String(s).replace(/\{state_es\}/g, stateName(code, l === 'en' ? 'es' : l)).replace(/\{state\}/g, stateName(code, l === 'es' ? 'es' : l));
function subtopicLabel(t, lang) {
  const s = String(t).replace(/^\{state(?:_es)?\}(?:'s)?\s*(?:的|에서|의|에)?\s*/, '').replace(/\s+(?:in|en|de|for|para|del)\s+\{state(?:_es)?\}/g, '')
    .replace(/\{state(?:_es)?\}\s*(?:的|의)?/g, lang === 'es' ? 'cada estado' : lang === 'en' ? 'each state' : '').replace(/\s*[(（]\s*[)）]/g, '').replace(/\s*[:,：]\s*$/, '').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const folderName = (topic, l) => topic.display_name[l];
const checklistItems = (topic, l) => topic.checklist_items.map((i) => i.name[l]);

// The sample's filler test and the name shortener live in lib/names.mjs (Unicode words, as the sample reads them).
export { repeatsPhrase };

/**
 * A 40–60 word answer from only the facts that keep the page clean: facts in order, each kept when
 * `ok(answer)` still holds with it; a fact that leans on the one before it ("The same table…") only
 * follows that fact. Then the fixed true tails, as quotableAnswer. null when no clean answer fits.
 */
export function answerFrom(claims, tails, lang, ok, shorten = (xs) => xs) {
  const [lo, hi] = RANGE[lang], sep = lang === 'zh' ? '' : ' ', m = (xs) => measure(lang, xs.join(sep));
  const text = (idx, ts = []) => [...shorten(idx.map((i) => claims[i])), ...ts].join(sep);
  const idx = [];
  for (let i = 0; i < claims.length; i++) {
    if (leansBack(claims[i]) && !idx.includes(i - 1)) continue;
    const next = [...idx, i];
    if (m(shorten(next.map((j) => claims[j]))) <= hi && ok(text(next))) idx.push(i);
  }
  const ts = [];
  for (const t of [...tails].sort((a, b) => measure(lang, b) - measure(lang, a))) {
    if (m([text(idx), ...ts].filter(Boolean)) >= lo) break;
    if (m([text(idx), ...ts, t].filter(Boolean)) <= hi) ts.push(t);
  }
  const out = text(idx, ts), n = measure(lang, out);
  return n >= lo && n <= hi && ok(out) ? out : null;
}

/** A 40–60 word answer: the page's own facts first, then fixed true sentences to reach 40. */
export function quotableAnswer(claims, tails, lang = 'en') {
  const [lo, hi] = RANGE[lang], sep = lang === 'zh' ? '' : ' ', m = (xs) => measure(lang, xs.join(sep));
  const out = [];
  for (const cl of claims) if (m([...out, cl]) <= hi) out.push(cl);
  for (const t of [...tails].sort((a, b) => measure(lang, b) - measure(lang, a))) {
    if (m(out) >= lo) break;
    if (m([...out, t]) <= hi) out.push(t);
  }
  const s = out.join(sep);
  return m(out) >= lo && m(out) <= hi ? s : null;
}

/** Read facts files, verified manifests and the Chinese/Korean translations from disk. */
export function loadFacts() {
  const facts = {}, verified = {}, translations = {};
  for (const k of Object.keys(FOLDERS)) {
    const dir = join(process.env.KMP_FACTS_DIR || join(HERE, 'data', 'facts'), k);
    facts[k] = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => readJson(join(dir, f))) : [];
    const v = join(process.env.KMP_VERIFIED_DIR || join(HERE, 'data', 'verified'), `${k}.json`);
    verified[k] = existsSync(v) ? readJson(v).facts || {} : {};
    const t = join(HERE, 'data', 'translations', k);
    translations[k] = existsSync(t) ? Object.fromEntries(readdirSync(t).filter((f) => f.endsWith('.json')).map((f) => { const d = readJson(join(t, f)); return [`${d.subtopic}.${d.lang}`, d]; })) : {};
  }
  const tf = join(HERE, 'data', 'tool-facts.json'), tv = join(process.env.KMP_VERIFIED_DIR || join(HERE, 'data', 'verified'), 'tools.json');
  const toolVerified = existsSync(tv) ? readJson(tv).facts || {} : {};
  const toolFacts = existsSync(tf) ? readJson(tf).facts.filter((f) => toolVerified[factKey(f)]).map((f) => ({ ...f, verifiedOn: toolVerified[factKey(f)] })) : [];
  const df = join(HERE, 'data', 'fact-days.json'), days = existsSync(df) ? readJson(df).days : {};
  return { facts, verified, translations, toolFacts, days, gather: loadGather() };
}

/** Which state pages publish, per language: verified facts only, ≥3 with ≥2 state-specific, no banned word. */
// The build day: which dated pay rates a page shows (lib/gate.mjs datedRates). The daily
// rate-day job (scripts/rate-day.mjs) rebuilds the site on the day a rate starts or ends.
// Pacific time: the last US mainland zone to reach a new day, so a 1 January rate never shows as
// today's while it is still 31 December anywhere from California east.
export const buildDay = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);
export function clusterModel({ facts, verified, translations = {}, days = {}, today = buildDay() }) {
  const model = {}, stops = [], planned = {};
  for (const [k, files] of Object.entries(facts)) {
    const subs = [], usedEs = new Set(), plan = (planned[k] = []);
    for (const data of files) {
      if (!data?.subtopic || !data.title_en || !data.title_es) { stops.push(`NAMED STOP [FILE_SHAPE] ${k}/${data?.subtopic}: needs subtopic, title_en and title_es`); continue; }
      const STOP = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'o', 'en', 'su', 'sus', 'para', 'con', 'a', 'por', 'un', 'una']);
      const w = slugify(subtopicLabel(data.title_es, 'es').replace(/\bcada estado\b/g, '')).split('-').slice(0, 7);
      while (w.length > 1 && STOP.has(w[w.length - 1])) w.pop();
      let es = w.join('-') || data.subtopic;
      if (usedEs.has(es)) es = `${es}-${data.subtopic}`;
      usedEs.add(es);
      plan.push({ slug: { en: data.subtopic, es, zh: data.subtopic, ko: data.subtopic }, codes: Object.keys(data.states || {}).filter((c) => STATES[c]) });
      const titles = { en: data.title_en, es: data.title_es }, langs = ['en', 'es'];
      for (const l of STATE_LANGS[k] || []) {
        const tr = translations[k]?.[`${data.subtopic}.${l}`];
        if (tr?.title && /\{state\}/.test(tr.title) && !untranslated(tr.title, l)) { titles[l] = tr.title; langs.push(l); }
        else stops.push(`NAMED STOP [NOT_TRANSLATED] ${k}/${data.subtopic} ${l}: no translation file (scripts/translate-facts.mjs); ${l} pages not published`);
      }
      const states = [], counts = claimCounts(data);
      for (const code of STATE_CODES) {
        const entry = data.states?.[code];
        if (!entry) continue;
        const g = gateState(entry, verified[k] || {}, counts, { today: data.dated_rates ? today : null });
        if (g.stop) { stops.push(`NAMED STOP [${g.stop[0]}] ${k}/${data.subtopic}/${code}: ${g.stop[1]}; not published`); continue; }
        const b = bannedWord([fill(data.title_en, code), fill(data.title_es, code, 'es'), ...g.facts.flatMap((f) => [f.claim_en, f.claim_es])].join(' '));
        if (b) { stops.push(`NAMED STOP [BANNED_WORD] ${k}/${data.subtopic}/${code}: "${b}"; not published`); continue; }
        const shown = (f, claim) => ({ ...f, claim, changedOn: days[valueKey(f, claim)] });
        const byLang = { en: g.facts.map((f) => shown(f, f.claim_en)), es: g.facts.map((f) => shown(f, f.claim_es)) };
        for (const l of langs.slice(2)) {
          const tr = translations[k][`${data.subtopic}.${l}`].facts || {};
          let fl = g.facts.filter((f) => tr[factKey(f)] && !untranslated(tr[factKey(f)], l)).map((f) => ({ ...shown(f, tr[factKey(f)]), claim: l === 'ko' ? koSearchWords(tr[factKey(f)]) : tr[factKey(f)] }));
          if (l === 'ko') { const cs = koFormalOnce(fl.map((f) => f.claim), titles[l]); fl = fl.map((f, i) => ({ ...f, claim: cs[i] })); }
          const stop = enoughFacts(fl) || (bannedWord(fl.map((f) => f.claim).join(' ') + fill(titles[l], code, l)) ? ['BANNED_WORD', l] : null);
          if (stop) stops.push(`NAMED SKIP [${l.toUpperCase()}_${stop[0]}] ${k}/${data.subtopic}/${code}: ${stop[1]}`);
          else byLang[l] = fl;
        }
        const verifiedFacts = entry.facts.filter((f) => (verified[k] || {})[factKey(f)]);
        const moved = Object.fromEntries(Object.entries(byLang).map(([l, fs]) => [l, pageDays(fs, verifiedFacts, today)]));
        const valueDays = verifiedFacts.flatMap((f) => [f.claim_en, f.claim_es].map((claim) => days[valueKey(f, claim)]));
        states.push({ code, byLang, moved, valueDays, facts: g.facts, links: (entry.official_links || []).filter((x) => officialSource(x.url)) });
      }
      if (states.length) subs.push({ data, titles, slug: { en: data.subtopic, es, zh: data.subtopic, ko: data.subtopic }, label: Object.fromEntries(Object.entries(titles).map(([l, t]) => [l, subtopicLabel(t, l)])), states });
    }
    if (!subs.length && files.length) stops.push(`NAMED STOP [FOLDER_NO_STATE_PAGES] ${k}: no state page passes the gate yet`);
    model[k] = subs;
  }
  return { model, stops, today, planned };
}

/** A state page the facts files name but the gate holds back (a source reworded, a quote gone, a
 * translation short) answers 301 to its subtopic's all-states page, or the folder's, never 404: a page
 * Google has shown keeps its standing (Search Readiness a8; keepmyproof.com/divorce/custody-and-parenting-plans/oregon
 * 404ed with impressions on 24 Nov 2026 after Oregon's court moved its mediation text). */
export function withheldRedirects(planned, pages) {
  const built = new Set(pages.map((p) => p.path)), lines = [];
  for (const [k, subs] of Object.entries(planned)) {
    const F = FOLDERS[k];
    if (!F) continue;
    for (const s of subs) for (const l of ['en', 'es', ...(STATE_LANGS[k] || [])]) {
      if (!F.path[l] || !s.slug[l]) continue;
      const sub = `${F.path[l]}${s.slug[l]}/`, to = built.has(sub) ? sub : built.has(F.path[l]) ? F.path[l] : null;
      if (!to) continue;
      for (const code of s.codes) {
        const from = `${F.path[l]}${s.slug[l]}/${stateSlug(code, l)}`;
        if (!built.has(from)) lines.push(`${from} ${to} 301`);
      }
    }
  }
  // Cloudflare Pages reads at most 2,000 static redirects.
  if (lines.length > 1500) throw Error(`NAMED STOP [WITHHELD_REDIRECTS] ${lines.length} withheld state pages; the facts refresh dropped too much to redirect, look before publishing`);
  return lines;
}

/** Facts grouped by source, in first-seen order, so each source is named once under the facts, which point to it by number (naming it after every fact was template filler). */
export function bySource(facts) {
  const out = new Map();
  for (const f of facts) {
    if (!out.has(f.source_url)) out.set(f.source_url, { name: f.source_name, url: f.source_url, claims: [], verifiedOn: f.verifiedOn });
    const g = out.get(f.source_url);
    g.claims.push(f.claim); if (String(f.verifiedOn) < String(g.verifiedOn)) g.verifiedOn = f.verifiedOn;
  }
  return [...out.values()];
}

/** The search title of a page with dated rates ("California minimum wage 2027: $17.40 an hour"): the next
 * basic rate when it starts within 90 days (people search the new rate from late autumn), else the one in
 * force, with the last year that rate is dated for when that is this year or later. */
export function rateTitle(data, facts, code, l, today) {
  const t = data[`title_rate_${l}`], basic = facts.filter((f) => [].concat(f.rate?.kind || [])[0] === 'basic');
  if (!t || !basic.length) return [];
  const soon = new Date(Date.parse(today) + 90 * 864e5).toISOString().slice(0, 10);
  const next = basic.filter((f) => f.rate.from > today && f.rate.from <= soon).sort((a, b) => a.rate.from.localeCompare(b.rate.from))[0];
  const r = (next || basic[0]).rate, year = (r.until || r.from || '').slice(0, 4);
  const yearOk = year && year >= today.slice(0, 4);
  return [fill(t, code, l).replace(/\{usd\}/g, r.usd).replace(/ ?\{year\}/g, yearOk ? ` ${year}` : '')];
}

// The ends sentence names the figures that stop: a row can hold a figure that changes (the combined minimum)
// beside one no source dates ($2.13 cash for tipped work, Ohio's $7.25), and that one gets no end date.
const figs = (u, and) => u.map((x) => `$${x}`).join(` ${and} `);
const TURN = {
  en: {
    lead: (S, a, last, b, from) => `${S} basic minimum wage: $${a} an hour through ${last}${b ? `; $${b} from ${from}` : ''}.`,
    ends: (u, last) => (u.length > 1 ? `The ${figs(u, 'and')} figures apply through ${last}.` : `The ${figs(u)} figure applies through ${last}.`),
  },
  es: {
    lead: (S, a, last, b, from) => `Salario mínimo básico en ${S}: $${a} por hora hasta el ${last}${b ? `; $${b} desde el ${from}` : ''}.`,
    ends: (u, last) => (u.length > 1 ? `Las cifras de ${figs(u, 'y')} rigen hasta el ${last}.` : `La cifra de ${figs(u)} rige hasta el ${last}.`),
  },
};
// Around a change-over (90 days ahead) a page says which figures stop and when. Two sources give an end: a
// coming rate of the same kind with a different amount, or the row's own `until` (a state whose law raises the
// wage each 1 January while no official page with the new figure has been read yet: there is no coming rate).
export function rateTurn(facts, l, today, state) {
  const words = TURN[l], kinds = (f) => [].concat(f.rate?.kind || []);
  const soon = new Date(Date.parse(today) + 90 * 864e5).toISOString().slice(0, 10);
  const inForce = (f) => f.rate && !(f.rate.from > today);
  const coming = facts.filter((f) => f.rate?.from > today && f.rate.from <= soon).sort((x, y) => x.rate.from.localeCompare(y.rate.from));
  const day = (iso, back) => new Date(Date.parse(iso) - back * 864e5).toISOString().slice(0, 10);
  const stops = (f) => (f.rate.until >= today && day(f.rate.until, -1) <= soon ? f.rate.until : null);
  const a = facts.findIndex((f) => inForce(f) && kinds(f)[0] === 'basic');
  if (!words || a < 0) return null;
  const now = facts[a].rate.usd, b = facts.findIndex((f) => coming.includes(f) && kinds(f)[0] === 'basic');
  const next = b < 0 ? null : facts[b];
  const last = next ? (next.rate.usd !== now ? day(next.rate.from, 1) : null) : stops(facts[a]);
  if (!last) return null;
  const ends = new Map();
  facts.forEach((f, i) => {
    if (!inForce(f)) return;
    const stated = kinds(f).map((k) => [k, k === kinds(f)[0] ? f.rate.usd : k === 'basic' && f.claim.includes(`$${now}`) ? now : null]);
    const done = stated.map(([k, usd]) => {
      const n = coming.find((c) => kinds(c)[0] === k);
      const to = n && n.rate.usd !== usd ? day(n.rate.from, 1) : stops(f);
      return usd && to ? { usd, to } : null;
    }).filter(Boolean);
    if (done.length) ends.set(i, words.ends([...new Set(done.map((x) => x.usd))], fmtDate(l, done.map((x) => x.to).sort()[0])));
  });
  return {
    lead: words.lead(state, now, fmtDate(l, last), next?.rate.usd, next && fmtDate(l, next.rate.from)),
    pair: new Set(next ? [a, b] : [a]), ends,
  };
}

// Words of the state tables and the kept state pages (lib/subtopic-facts.mjs). Spanish has the wage table only.
const TABLE_COPY = {
  en: { h: 'State by state', state: 'State', checked: (a, b) => `The link under each fact opens its official source. ${a === b ? `Each source was checked on ${a}.` : `Sources were checked between ${a} and ${b}.`}`, example: 'A worked example', law: 'In the source’s own words', calc: 'Count your own dates' },
  es: { h: 'Estado por estado', state: 'Estado', checked: (a, b) => `El enlace bajo cada dato abre su fuente oficial. ${a === b ? `Cada fuente se revisó el ${a}.` : `Las fuentes se revisaron entre el ${a} y el ${b}.`}` },
};
const hostOf = (u) => new URL(u).hostname.replace(/^www\./, '');
/** Every state in one table: its name (linked to its page), its one fact, and the official page the fact is on. */
function stateTable(key, l, states, hrefOf, today) {
  const t = TABLE_COPY[l], date = (iso) => fmtDate(l, iso);
  const { heads, rows, note, noteSource } = subtopicTable(key, l, states, { today, date });
  // Three columns with a sentence in the last one do not fit a phone: there the sentence takes its own line.
  const long = heads.length > 1 && rows.some((r) => r.fact && r.cells.at(-1).length > 24);
  const days = rows.map((r) => r.fact?.verifiedOn).filter(Boolean).sort();
  return `<h2>${esc(t.h)}</h2>${note ? `<p>${esc(note)}${noteSource ? ` <a href="${esc(noteSource.source_url)}" rel="noopener">${esc(noteSource.source_name)}</a>` : ''}</p>` : ''}<table class="cmp states${long ? ' long' : ''}"><thead><tr>${[t.state, ...heads].map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row"><a href="${hrefOf(r.code)}">${esc(stateName(r.code, l))}</a></th>${
    r.cells.map((x, i) => `<td${!r.fact && heads.length > 1 ? ` colspan="${heads.length}"` : ''}${long && r.fact && i === r.cells.length - 1 ? ` data-h="${esc(heads[i])}"` : ''}>${esc(x)}${r.fact && i === r.cells.length - 1 ? ` <a class="src" href="${esc(r.fact.source_url)}" rel="noopener" aria-label="${esc(r.fact.source_name)}">${esc(hostOf(r.fact.source_url))}</a>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>${
    days.length ? `<p class="sub">${esc(t.checked(date(days[0]), date(days.at(-1))))}</p>` : ''}`;
}

/** Only real land neighbours that have a page in this language (never padded with other states). */
function neighbours(code, published) {
  const set = new Set(published);
  return STATES[code].neighbours.filter((n) => set.has(n));
}

function clusterPages(topics, hubs, cm, add, stops, gather, today = buildDay()) {
  const folders = launchFolders(topics);
  for (const [k, F] of Object.entries(FOLDERS)) {
    const topic = folders.find((t) => t.id === F.topic), subs = cm[k] || [];
    if (!topic || !hubs[F.topic]) throw Error(`NAMED STOP [FOLDER_UNMAPPED] ${k}: topics.json or hubs.json has no ${F.topic}`);
    const va = k === 'va', hub = (l) => hubFor(hubs, F.topic, l);
    const P = {
      hub: (l) => hubPath(hubs, F.topic, l), index: (l) => F.path[l], sub: (s, l) => `${F.path[l]}${s.slug[l]}/`,
      state: (s, code, l) => `${F.path[l]}${s.slug[l]}/${stateSlug(code, l)}`,
    };
    // Which languages each page exists in (so every hreflang points at a page that exists, both ways).
    const subLangs = (s) => ALL_LANGS.filter((l) => s.states.some((x) => x.byLang[l]));
    const stLangs = (st) => ALL_LANGS.filter((l) => st.byLang[l]);
    const altOf = (langs, fn) => Object.fromEntries(langs.map((l) => [l, fn(l)]));
    const folderLangs = ALL_LANGS.filter((l) => subs.some((s) => subLangs(s).includes(l)));
    const vaBlock = (l) => (va ? `<p class="sub">${esc(COPY[l].vaNote)} <a href="${SITE.vaHelp}" rel="noopener">${esc(COPY[l].vaLink)}</a></p>` : '');
    const usTag = (l) => CC[l].usTag ?? (l === 'es' ? ' · Estados Unidos' : '');
    // Drop a language from a state page when its facts cannot make a quotable answer (before any link is drawn).
    for (const s of subs) for (const st of s.states) for (const l of Object.keys(st.byLang)) {
      if (!quotableAnswer(st.byLang[l].map((f) => f.claim), [...CC[l].tails(stateName(st.code, l)), ...(va ? [CC[l].vaTail] : [])], l)) {
        delete st.byLang[l]; stops.push(`NAMED STOP [ANSWER_LENGTH] ${k}/${s.data.subtopic}/${st.code} ${l}: facts cannot make a quotable answer; not published`);
      }
    }
    // A subtopic may say which of the folder's papers matter for it (keep_<lang> in its facts file).
    // The folder's keep paragraph and checklist are written out on the hub and the subtopic page. A state page
    // links to them (`brief`) instead of repeating them: 51 copies of the same block in each subtopic made
    // its state pages more than half identical to each other (q1 template filler).
    const keep = (l, s, brief = false) => { const c = CC[l], own = s?.data?.[`keep_${l}`]; return `<h2>${esc(c.keepH)}</h2>${own ? `<p>${esc(own)}</p>` : ''}${brief ? '' : `<p>${esc(c.keepBody)}</p>${list(checklistItems(topic, l))}`}
<p><a class="btn" href="${F.pdf[l]}">${esc(c.checklistCta)}</a></p><p class="sub">${esc(c.checklistNote)}</p>${vaBlock(l)}`; };

    // Hub in all four languages. Published: the folder's own first day; updated: the last day a fact under it changed.
    // It shows no pay rate, so a rate that starts or ends changes none of its words and leaves its date alone.
    if (!F.published) throw Error(`NAMED STOP [NO_PUBLISHED_DATE] folder ${k}`);
    const hubUpdated = [F.published, ...subs.flatMap((s) => s.states.flatMap((x) => x.valueDays))].filter(Boolean).sort().at(-1);
    const hubAlt = altOf(ALL_LANGS, P.hub);
    for (const l of ALL_LANGS) {
      const h = hub(l), c = CC[l], path = P.hub(l), n = measure(l, h.answer), [lo, hi] = RANGE[l];
      if (n < lo || n > hi) throw Error(`NAMED STOP [ANSWER_LENGTH] hub ${k} ${l}: ${n} (allowed ${lo}-${hi})`);
      const own = subs.filter((s) => subLangs(s).includes(l));
      const g = l === 'en' ? gather[F.topic] : null;
      const updated = g ? [hubUpdated, g.changed].sort().at(-1) : hubUpdated;
      const asked = h.faq.filter((f) => f[2]).map((f) => ({ name: f[2].label, url: f[2].url }));
      const cites = g ? [...new Map([...asked, ...gatherCites(g)].map((x) => [x.url, x])).values()] : asked;
      const body = `<p class="lbl">${esc(folderName(topic, l))}${esc(usTag(l))}</p><h1>${esc(h.h1)}</h1><p class="definition answer">${esc(h.answer)}</p><p class="sub">${esc(c.notAdvice)}</p>
<p><a class="btn" href="${F.pdf[l]}">${esc(c.checklistCta)}</a></p><p class="sub">${esc(c.checklistNote)}</p>
${list(checklistItems(topic, l))}
${g ? `${gatherHtml(g)}\n` : ''}${hubGuide(k, l)}${own.length ? `<h2>${esc(h.statesH)}</h2><ul>${own.map((s) => `<li><a href="${P.sub(s, l)}">${esc(s.label[l])}</a></li>`).join('')}</ul><p><a href="${P.index(l)}">${esc(c.byState(folderName(topic, l)))}</a></p>` : ''}
<h2>${esc(c.keepH)}</h2><p>${esc(c.keepBody)}</p>${vaBlock(l)}
${faqHtml(l, h.faq)}<p class="sub">${esc(c.notAdvice)}</p>`;
      add({ path, alt: hubAlt, group: k, updated, html: shell({ lang: l, path, alt: hubAlt, title: h.title, desc: h.desc, body, speakable: true, updated,
        crumbs: [{ name: h.h1, path }], schema: [article(l, path, h.title, h.desc, F.published, updated, cites), faqSchema(l, h.faq), appSchema(l)] }) });
    }
    if (!subs.length) continue;

    // State index (the folder path itself), in every language that has state pages.
    const idxAlt = altOf(folderLangs, P.index);
    for (const l of folderLangs) {
      const c = CC[l], path = P.index(l), codes = [...new Set(subs.flatMap((s) => s.states.filter((x) => x.byLang[l]).map((x) => x.code)))];
      // One box per subtopic linking to its own page, where every state is listed. A box per state repeated each
      // subtopic title once per state, and a state list per subtopic repeated the same 51 names (template filler).
      const rows = subs.map((s) => [s, s.states.filter((x) => x.byLang[l]).length]).filter(([, n]) => n).map(([s, n]) => `<div class="box"><h3><a href="${P.sub(s, l)}">${esc(s.label[l])}</a></h3><p><a href="${P.sub(s, l)}">${esc(c.allStates)} (${n}) ›</a></p></div>`).join('');
      const desc = c.byStateDesc(folderName(topic, l), codes.length - (codes.includes('DC') ? 1 : 0), codes.includes('DC'));
      const body = `<p class="lbl">${esc(folderName(topic, l))}</p><h1>${esc(c.byState(folderName(topic, l)))}</h1><p class="definition answer">${esc(desc)}</p><p>${esc(c.statesIntro)}</p>
<p><a href="${P.hub(l)}">${esc(c.hubLink(hub(l).h1))}</a> · <a href="${F.pdf[l]}">${esc(c.checklistCta)}</a></p><div class="grid two">${rows}</div>`;
      add({ path, alt: idxAlt, group: k, html: shell({ lang: l, path, alt: idxAlt, title: `${c.byState(folderName(topic, l))} | KeepMyProof`, desc: desc.slice(0, 160), body,
        crumbs: [{ name: hub(l).h1, path: P.hub(l) }, { name: c.allStates, path }] }) });
    }

    for (const s of subs) {
      const key = `${k}/${s.data.subtopic}`;
      // Subtopic page: every state for this subtopic, as one table where the facts can be read into one.
      const sl = subLangs(s), subAlt = altOf(sl, (l) => P.sub(s, l));
      for (const l of sl) {
        const c = CC[l], path = P.sub(s, l), pub = s.states.filter((x) => x.byLang[l]).map((x) => x.code), n = pub.length - (pub.includes('DC') ? 1 : 0);
        const intro = c.subtopicIntro(s.label[l], n, pub.includes('DC'));
        const answer = quotableAnswer([intro], c.tails({ en: 'your state', es: 'su estado', zh: '您所在的州', ko: '거주하는 주' }[l]), l) || intro;
        const shared = l === 'en' && sharedExample(key, { facts: s.states.flatMap((x) => x.byLang.en || []), day: exampleDay(today), date: (iso) => fmtDate('en', iso) });
        const h1 = c.subH1 ? c.subH1(s.label[l]) : `${s.label[l]}${l === 'es' ? ' en Estados Unidos' : ''}`;
        const title = [`${l === 'en' ? `${s.label[l]}, state by state` : h1}`, ...((SHORT_TITLES[`${k}/${s.data.subtopic}`] || {})[l] || []).map((t) => t.replace('{state}', l === 'en' ? 'every state' : 'Estados Unidos'))];
        const body = `<p class="lbl">${esc(folderName(topic, l))}${esc(usTag(l))}</p><h1>${esc(h1)}</h1><p class="definition answer">${esc(answer)}</p><p class="sub">${esc(c.notAdvice)}</p>
${hasTable(key, l) ? stateTable(key, l, s.states.filter((x) => x.byLang[l]).map((x) => ({ code: x.code, facts: x.byLang[l] })), (code) => P.state(s, code, l), today)
    : `<ul class="links">${pub.map((code) => `<li><a href="${P.state(s, code, l)}">${esc(stateName(code, l))}</a></li>`).join('')}</ul>`}${shared ? `<h2>${esc(TABLE_COPY.en.example)}</h2><p>${esc(shared)}</p>` : ''}
<p><a href="${P.hub(l)}">${esc(c.hubLink(hub(l).h1))}</a> · <a href="${P.index(l)}">${esc(c.byState(folderName(topic, l)))}</a></p>${keep(l, s)}`;
        const desc = answer.length > 160 ? answer.slice(0, 157).replace(/\s+\S*$/, '') + '…' : answer;
        const moved = s.states.flatMap((x) => (x.moved[l] ? [x.moved[l]] : []));
        const subPub = [F.published, moved.map((x) => x.first).filter(Boolean).sort()[0]].filter(Boolean).sort().at(-1);
        const subUpd = [F.published, ...moved.map((x) => x.last)].filter(Boolean).sort().at(-1);
        add({ path, alt: subAlt, group: k, updated: subUpd, html: shell({ lang: l, path, alt: subAlt, title, desc, body, updated: subUpd,
          crumbs: [{ name: hub(l).h1, path: P.hub(l) }, { name: s.label[l], path }], schema: [article(l, path, title, desc, subPub, subUpd)] }) });
      }
      // State pages.
      for (const st of s.states) {
        const code = st.code, langs = stLangs(st), alt = altOf(langs, (l) => P.state(s, code, l));
        for (const l of langs) {
          // A kept page (lib/subtopic-facts.mjs) opens with the fact that answers the search, and says it in its title.
          const day = exampleDay(today), date = (iso) => fmtDate(l, iso), kept = l === 'en' ? keptPage(key, code, stateName(code, l), st.byLang[l], { day, date }) : null;
          const facts = kept ? kept.facts : st.byLang[l], dates = facts.map((f) => f.verifiedOn).sort(), first = dates[0], last = dates[dates.length - 1];
          const c = CC[l], S = stateName(code, l), path = P.state(s, code, l), turn = rateTurn(facts, l, today, S);
          const asks = l === 'en' && k === 'divorce' && s.data.subtopic === 'custody-and-parenting-plans';
          const pub = [F.published, st.moved[l].first].filter(Boolean).sort().at(-1);
          const mod = [pub, st.moved[l].last, asks ? COPARENT_ASK_ADDED : null].filter(Boolean).sort().at(-1);
          const claims = facts.map((f, i) => (turn?.ends.has(i) ? `${f.claim} ${turn.ends.get(i)}` : f.claim));
          // What the opening answer is built from: around a rate change, the two-date line comes first.
          const said = turn ? [turn.lead, ...facts.filter((f, i) => !turn.pair.has(i) && !turn.ends.has(i)).map((f) => f.claim)] : kept?.answer || claims;
          const tl = [...c.tails(S), ...(va ? [c.vaTail] : [])];
          const h1 = fill(s.titles[l], code, l), title = [...rateTitle(s.data, facts, code, l, today), ...(kept?.title || []), h1, ...((SHORT_TITLES[`${k}/${s.data.subtopic}`] || {})[l] || []).map((t) => fill(t, code, l))];
          const tailDesc = { en: ` From official ${S} sources.`, es: ` Fuentes oficiales de ${S}, Estados Unidos.`, zh: `（美国${S}官方来源）`, ko: ` (미국 ${S} 공식 출처)` }[l];
          let desc = `${said[0]}${tailDesc}`;
          if (turn) desc = desc.length > 160 ? turn.lead : desc; // never clipped: the second figure would go
          // A legal deadline is never clipped mid-condition: too long for the description, it is described instead.
          else if (kept?.whole && desc.length > 160) desc = `${h1}: every rule and condition, with the official source, read on ${date(facts[0].verifiedOn)}.`;
          else if (desc.length > 160) {
            const clipped = claims[0].slice(0, 155 - tailDesc.length);
            desc = `${l === 'zh' ? clipped : clipped.replace(/\s+\S*$/, '')}…${tailDesc}`;
          }
          const names = [...new Set(facts.map((f) => f.source_name))]; const srcs = bySource(facts);
          // Facts read on different days: the page names the first and last day, never the first alone.
          const oneDay = first === last, headDates = oneDay ? c.sourcesChecked(date(first)) : c.sourcesCheckedRange(date(first), date(last));
          // The FAQ names each publisher once; the full source titles are already in the
          // numbered sources list (four "U.S. Department of Education, IDEA regulations, 34 CFR"
          // titles in both places was the template-filler repeat on iep/dispute-resolution).
          const publishers = [...new Set(names.map((n) => n.split(/,\s|:\s/)[0].trim()))];
          const hosts = [...new Set(srcs.map((g) => new URL(g.url).hostname.replace(/^www\./, '')))];
          const faqOf = (who) => c.faq({ state: S, names: who.join('; '), date: oneDay ? date(first) : null, from: date(first), to: date(last), va });
          const inSearch = (o, l2 = l) => stateIndexed(l2, k, o.data.subtopic, P.state(o, code, l2)), index = inSearch(s);
          // A page out of search has no hreflang, and no page in search names it as a translation: a pair needs both sides.
          const hreflang = index ? altOf(langs.filter((l2) => inSearch(s, l2)), (l2) => alt[l2]) : null;
          // Pages in search are linked first.
          const others = subs.filter((o) => o !== s && o.states.some((x) => x.code === code && x.byLang[l])).sort((a, b) => inSearch(b) - inSearch(a));
          const near = neighbours(code, s.states.filter((x) => x.byLang[l]).map((x) => x.code));
          // Each source's checked date is shown once: on its line only when the sources were checked
          // on different days (the same "Checked <date>" after every source was a repeated phrase).
          const oneDate = srcs.every((g) => g.verifiedOn === srcs[0].verifiedOn);
          // An official link that is already a numbered source is not listed twice.
          const extra = st.links.filter((x) => !srcs.some((g) => g.url === x.url));
          const subShort = s.label[l].split(/[:：]/)[0].trim();
          // The kept page's own parts: the counting done once, the calculator, and the source's words, quoted once.
          const example = kept?.example, law = kept?.quote && !bannedWord(kept.quote.quote) ? kept.quote : null;
          const tool = kept?.tool ? TOOLS.find((t) => t.id === kept.tool) : null, T = TABLE_COPY.en;
          const own = [example && `<h2>${esc(T.example)}</h2><p>${esc(example)}</p>`, tool && `<p><a class="btn" href="${pathOf('tools', l)}${pathOf('tools', l).endsWith('/') ? '' : '/'}${tool.slug[l]}">${esc(T.calc)}</a></p>`,
            law && `<h2>${esc(T.law)}</h2><blockquote class="box">“${esc(law.quote)}” <a href="${esc(law.source_url)}" rel="noopener">${esc(law.source_name)}</a></blockquote>`].filter(Boolean).join('');
          // A neighbour's own figure beside its name, where the subtopic has a short one (no bare list of names).
          const nearFact = Object.fromEntries((kept ? s.states.filter((x) => near.includes(x.code)) : []).map((x) => [x.code, keptPage(key, x.code, stateName(x.code, l), x.byLang[l], { day, date })?.near]));
          const render = (answer, shown, faq, links = extra) => `<p class="lbl">${esc(c.stateLabel(folderName(topic, l), S))}</p><h1>${esc(h1)}</h1>
<p class="definition answer">${esc(answer)}</p><p class="sub">${esc(c.notAdvice)} ${esc(headDates)}</p>
<h2>${esc(c.sourcesH)}</h2><ul class="facts">${facts.map((f, i) => { const n = srcs.findIndex((g) => g.url === f.source_url) + 1; return `<li>${esc(shown[i])} <a href="${esc(f.source_url)}" rel="noopener" aria-label="${esc(f.source_name)}">[${n}]</a></li>`; }).join('')}</ul>
<p class="sub">${esc(c.sourcesList)}</p><ol class="sources">${srcs.map((g) => `<li><a href="${esc(g.url)}" rel="noopener">${esc(g.name)}</a>${oneDate ? '' : `. <span class="sub">${esc(c.checked(fmtDate(l, g.verifiedOn)))}</span>`}</li>`).join('')}</ol>
${own}${links.length ? `<h2>${esc(c.linksH)}</h2><ul>${links.map((x) => `<li><a href="${esc(x.url)}" rel="noopener">${esc(x[`label_${l}`] || x.label_en || x.url)}</a></li>`).join('')}</ul>` : ''}
${keep(l, s, true)}${asks ? COPARENT_ASK : ''}
<h2>${esc(c.moreHere(S))}</h2><ul>${others.map((o) => `<li><a href="${P.state(o, code, l)}">${esc(fill(o.titles[l], code, l))}</a></li>`).join('')}<li><a href="${P.hub(l)}">${esc(c.hubLink(hub(l).h1))}</a></li><li><a href="${P.sub(s, l)}">${esc(subShort)}${l === 'zh' ? '：' : ': '}${esc(c.allStates.toLowerCase())}</a></li></ul>
${near.length ? `<h2>${esc(c.nearby)}</h2><ul class="links">${near.map((n) => `<li><a href="${P.state(s, n, l)}">${esc(stateName(n, l))}</a>${nearFact[n] ? `: ${esc(nearFact[n])}` : ''}</li>`).join('')}</ul>` : ''}
${kept ? '' : `${faqHtml(l, faq)}<p class="sub">${esc(c.notAdvice)}</p>`}`;
          // What the Monday sample reads: the breadcrumb trail inside <main>, then the body.
          const crumbText = `${COPY[l].nav.home} ${hub(l).h1} ${s.label[l]}`;
          const repeats = (body) => repeatsPhrase(`${crumbText} ${htmlText(body)}`);
          // The answer is built from the page's own facts, which the sourced list then states again,
          // so a long name in several facts can become template filler (an 8-word phrase more than
          // three times, the weekly sample's test). Remedies, gentlest first, stopping at the first
          // page that does not repeat; pages without the repeat keep their full answer:
          //   1. the full answer;  2. each long name in full once per block, then a short form (in the
          //   answer, an agency the H1 already names in full takes its acronym at once);
          //   3. the answer takes only the facts that keep the page clean;  4. the FAQ names the
          //   sources by their web address;  5. an agency home-page link the sources already give is not
          //   repeated;  6. a fact's closing "in <state>" after the first says "in the state".
          //   Every fact stays listed with its official source.
          const quotes = facts.map((f) => f.quote);
          const shortList = shortenNames(claims, l, quotes);
          const greedy = (shown, faq, links) => answerFrom(said, tl, l, (pick) => !repeats(render(pick, shown, faq, links)), (xs) => shortenNames(xs, l, quotes));
          // An official link to the home page of an agency the sources list already names and links.
          const host = (u) => new URL(u).hostname.replace(/^www\./, '');
          const fewer = extra.filter((x) => !srcs.some((g) => host(g.url) === host(x.url) && String(x[`label_${l}`] || x.label_en || '').startsWith(g.name)));
          const stateList = shortenNames(claims, l, quotes, S);
          // A legal rule longer than the answer limit opens the page whole: never dropped for a sentence that fits.
          const opening = (xs) => (kept?.whole && measure(l, kept.whole) > RANGE[l][1] ? kept.whole : quotableAnswer(xs, tl, l));
          const full = opening(said);
          const ladder = [
            () => [full, claims, faqOf(publishers)],
            () => [opening(shortenNames(said, l, quotes)), shortList, faqOf(publishers)],
            () => [opening(shortenNames(said, l, quotes, '', h1)), shortList, faqOf(publishers)],
            () => [greedy(shortList, faqOf(publishers)), shortList, faqOf(publishers)],
            () => [greedy(shortList, faqOf(hosts)), shortList, faqOf(hosts)],
            () => [greedy(shortList, faqOf(hosts), fewer), shortList, faqOf(hosts), fewer],
            () => [greedy(stateList, faqOf(hosts), fewer), stateList, faqOf(hosts), fewer],
          ];
          let parts, body;
          for (const step of ladder) { const p = step(); if (!p[0]) continue; parts = p; body = render(...p); if (!repeats(body)) break; }
          if (repeats(body)) stops.push(`NAMED NOTE [REPEATED_PHRASE] ${k}/${s.data.subtopic}/${code} ${l}: an 8-word phrase still repeats 4+ times`);
          const faq = parts[2];
          add({ path, alt, hreflang, index, group: k, updated: mod, state: { folder: k, subtopic: s.data.subtopic, code, lang: l, facts: facts.length }, html: shell({ lang: l, path, alt, hreflang, index, updated: mod, title, desc, body, speakable: true,
            crumbs: [{ name: hub(l).h1, path: P.hub(l) }, { name: s.label[l], path: P.sub(s, l) }, { name: S, path }],
            schema: [article(l, path, h1, desc, pub, mod, facts.map((f) => ({ name: f.source_name, url: f.source_url }))), ...(kept ? [] : [faqSchema(l, faq)]), appSchema(l)] }) });
        }
      }
    }
  }
}

// ---------- checklists, facts, alternatives ----------

function checklistFiles(topics, hubs, add, files, gather) {
  const folders = launchFolders(topics), p = PAGES.find((x) => x.id === 'checklists');
  const alt = Object.fromEntries(ALL_LANGS.map((l) => [l, p[l]]));
  for (const l of ALL_LANGS) {
    const c = CC[l], cp = COPY[l];
    for (const F of Object.values(FOLDERS)) {
      const t = folders.find((x) => x.id === F.topic);
      files[F.pdf[l].slice(1)] = checklistPdf({ lang: l, title: hubFor(hubs, F.topic, l).h1, intro: c.pdfIntro, items: checklistItems(t, l), dateLabel: c.pdfDate,
        footer: [cp.disclaimer, cp.factSentence(SITE.freeItems), `${SITE.origin.replace('https://', '')}${hubPath(hubs, F.topic, l)}`] });
    }
    const path = p[l];
    const cjk = l === 'zh' || l === 'ko';
    const g = l === 'en' ? gather.checklists : null;
    const updated = g ? { updated: [SITE.updated, g.changed].sort().at(-1) } : {};
    // A list whose folder page says where to get each paper links straight to that section.
    const deeper = (i) => { const F = FOLDERS[i.folder], more = gather[F.topic]; return more ? `<p><a href="${hubPath(hubs, F.topic, l)}#gather">${esc(more.h)}</a></p>` : ''; };
    const body = `${cjk ? vaultBadge(l) : ''}<h1>${esc(c.checklistsH1)}</h1><p class="definition answer">${esc(c.checklistsAnswer)}</p>${cjk ? vaultHero(l, null) : ''}<p class="sub">${esc(c.notAdvice)}</p>
${g ? gatherHtml(g, deeper) : ''}<div class="grid two">${Object.values(FOLDERS).map((F) => { const t = folders.find((x) => x.id === F.topic); return `<div class="box"><h3>${esc(folderName(t, l))}</h3>${list(checklistItems(t, l))}<p><a class="btn" href="${F.pdf[l]}">${esc(c.pdfLink)}</a></p><p><a href="${hubPath(hubs, F.topic, l)}">${esc(c.hubLink(hubFor(hubs, F.topic, l).h1))}</a></p></div>`; }).join('')}</div>
${l === 'zh' || l === 'ko' ? `<p class="fact">${esc(cp.factSentence(SITE.freeItems))}</p>` : ''}`;
    add({ path, alt, group: 'core', ...updated, html: shell({ lang: l, path, alt, title: c.checklistsTitle, desc: c.checklistsDesc, body, ...updated, speakable: l === 'zh' || l === 'ko',
      crumbs: l === 'zh' || l === 'ko' ? [] : [{ name: cp.nav.checklists, path }],
      schema: Object.values(FOLDERS).map((F) => ({ '@type': 'DigitalDocument', name: hubFor(hubs, F.topic, l).h1, url: url(F.pdf[l]), encodingFormat: 'application/pdf', inLanguage: HREFLANG[l], isAccessibleForFree: true })) }) });
  }
}

function factsPage(add) {
  for (const l of LANGS) {
    const c = CC[l], cp = COPY[l], path = pathOf('facts', l), rows = FACTS_PAGE[l](SITE.freeItems, SITE.prices, live());
    const faq = rows.map(([h, xs]) => [l === 'en' ? `${h}?`.replace(/^What it is\?$/, 'What is KeepMyProof?') : `${h}`, xs.join(' ')]);
    const body = `<h1>${esc(c.factsH1)}</h1><p class="definition answer">${esc(cp.factSentence(SITE.freeItems))}</p><p class="sub">${esc(c.notAdvice)}</p>
${rows.map(([h, xs]) => `<h2>${esc(h)}</h2>${list(xs)}`).join('')}
<p>${esc(cp.contactLine)} <a href="mailto:${SITE.supportEmail}">${SITE.supportEmail}</a>.</p>`;
    add({ path, alt: { en: pathOf('facts', 'en'), es: pathOf('facts', 'es') }, group: 'core', html: page({ lang: l, id: 'facts', title: c.factsTitle, desc: c.factsDesc, body, schema: [appSchema(l), faqSchema(l, faq).mainEntity && { '@type': 'AboutPage', name: c.factsH1, about: { '@id': `${SITE.origin}/#app` } }] }) });
  }
}

function alternativePages(add, today) {
  const file = join(HERE, 'data', 'alternatives.json');
  if (!existsSync(file)) return ['NAMED STOP [ALTERNATIVES_UNMEASURED] run scripts/measure-complaints.mjs'];
  const data = readJson(file), apps = data.apps || [];
  const planFile = join(HERE, 'data', 'alternative-plans.json'), planData = existsSync(planFile) ? readJson(planFile) : {}, plans = planData.plans || {}, promo = planData.promo || {};
  for (const l of LANGS) {
    const a = ALT[l], c = CC[l], idx = pathOf('alternatives', l), pre = l === 'en' ? '/alternatives/' : '/es/alternativas/';
    for (const app of apps) {
      const path = `${pre}${app.slug}`, alt = { en: `/alternatives/${app.slug}`, es: `/es/alternativas/${app.slug}` }, d = fmtDate(l, app.measured);
      // A rival whose price we read gets the counted title, H1 and description: one payment against theirs.
      const plan = plans[app.slug], x = plan?.counted, section = l === 'en' && promo[app.slug]?.section ? promo[app.slug] : null, price = SITE.prices.lifetimeUSD;
      if (x && !(x.usd * (x.per === 'month' ? 36 : 3) > Number(price))) throw Error(`NAMED STOP [PROMO_NOT_CHEAPER] ${app.slug}: their $${x.usd} a ${x.per} is not above $${price} over three years`);
      // Past 60 days their figure leaves the headline by itself: the uncounted H1, and the last title, which carries our price only.
      const old = x && staleRead(plan.checked, today);
      const h1 = x && !old ? a.counted.h1(app, x, price) : a.h1(app), desc = x ? a.counted.desc(app, price) : a.desc(app);
      const titles = x ? a.counted.title(app, x, price, Boolean(section)).slice(old ? -1 : 0)
        : [a.title(app), l === 'en' ? `${app.name} alternative for papers and dated notes` : `Alternativa a ${app.name} para papeles con fecha`, l === 'en' ? `${app.name} alternative for papers` : `Alternativa a ${app.name} para papeles`];
      const answer = x && app.kind === 'co-parenting app' ? a.counted.coparent(app, SITE.freeItems, price) : a.answer(app, a.kind[app.kind], SITE.freeItems);
      const deal = l === 'en' ? promoFor(promo, app.slug) : null, updated = [deal?.checked, plan?.checked, section?.checked].reduce(newest, app.measured);
      const body = `<p class="lbl">${esc(c.altIndexLbl)}</p><h1>${esc(h1)}</h1><p class="definition answer">${esc(answer)}</p>
<h2>${esc(a.reviewsH)}</h2><p>${esc(a.reviews(app, d))} <a href="${esc(app.store_url)}" rel="noopener nofollow">${esc(a.source)}</a></p>
<details><summary>${esc(a.method)}</summary><p>${esc(data.method)}</p></details>
${plans[app.slug] ? `<h2>${esc(a.planH(app))}</h2>${list(plans[app.slug][l])}<p class="sub">${esc((plan.where === 'store' ? a.storeChecked : a.planChecked)(app, fmtDate(l, plan.checked)))} <a href="${esc(plan.url)}" rel="noopener nofollow">${esc(plan.where === 'store' ? a.storeSource : a.planSource)}</a></p>` : ''}
${section ? promoSection(section) : ''}${deal ? promoLink(deal) : ''}<h2>${esc(a.handlesH)}</h2>${list(a.handles(SITE.freeItems, SITE.prices))}
<h2>${esc(a.suitsH(app))}</h2><p>${esc(a.suits[app.kind])}</p>
<p><a href="${pathOf('checklists', l)}">${esc(COPY[l].nav.checklists)}</a> · <a href="${pathOf('facts', l)}">${esc(COPY[l].nav.facts)}</a> · <a href="${guidePath(VAULT_GUIDE, l)}">${esc(VAULT_GUIDE[l].h1)}</a></p>
<p class="sub">${esc(a.tm(app))}</p>`;
      add({ path, alt, group: 'core', updated, html: shell({ lang: l, path, alt, updated, title: titles, desc, body, crumbs: [{ name: COPY[l].nav.alternatives, path: idx }, { name: app.name, path }],
        schema: [article(l, path, h1, desc, app.first_measured ?? app.measured, updated, [{ name: `${app.app} (App Store)`, url: app.store_url }]), appSchema(l)] }) });
    }
    const body = `<h1>${esc(c.altIndexH1)}</h1><p>${esc(c.altIndexDesc)}</p><ul>${apps.map((app) => `<li><a href="${pre}${app.slug}">${esc((a.link ?? a.h1)(app))}</a></li>`).join('')}</ul>${l === 'en' ? Object.keys(promo).map((slug) => promoFor(promo, slug)).filter(Boolean).map(promoLink).join('') : ''}`;
    const idxUpdated = l === 'en' ? Object.keys(promo).reduce((d, slug) => newest(d, promoFor(promo, slug)?.checked), ALTERNATIVES_UPDATED) : newest(SITE.updated, ALTERNATIVES_UPDATED);
    add({ path: idx, alt: { en: pathOf('alternatives', 'en'), es: pathOf('alternatives', 'es') }, group: 'core', updated: idxUpdated, html: page({ lang: l, id: 'alternatives', title: c.altIndexTitle, desc: c.altIndexDesc, body }) });
  }
  promoPages(add, promo, apps, today);
  return [];
}

// ---------- "<app> promo code" pages ----------

const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const promoOfficial = (p) => `<ul>${p.official.map((x) => `<li>${esc(x.text)} <a href="${esc(x.url)}" rel="noopener nofollow">${esc(PROMO.en.source(fmtDate('en', x.read)))}</a></li>`).join('')}</ul>`;
/** The promo page about an app, if it has one: its own page, not the block inside /alternatives. Newest of two dates is a page's true lastmod. */
const promoFor = (promo, slug) => (promo[slug] && !promo[slug].section && !slug.startsWith('_') ? promo[slug] : null);
const promoLink = (p) => `<p data-promo-link><a href="${p.path}">${esc(PROMO.en.link(p.name))}</a></p>`;
const newest = (a, b) => (b && b > a ? b : a);
/** The day the /alternatives headline last changed. */
const ALTERNATIVES_UPDATED = '2026-12-23';
/** The promo block inside an existing /alternatives page (TalkingParents). */
const promoSection = (p) => `<h2>${esc(PROMO.en.sectionH(p.name))}</h2><p>${esc(PROMO.en.sectionCode(p.name))}</p>${promoOfficial(p)}<p class="sub">${esc(PROMO.en.officialNote(p.name, fmtDate('en', p.checked)))}</p>`;
const PROMO_KMP = { price: () => COMPARE.en.rows.price.kmp(SITE.freeItems, SITE.prices), privacy: () => COMPARE.en.rows.privacy.kmp(), platform: () => storeLine('en') };

function promoPages(add, promo, altApps, today) {
  const t = PROMO.en, l = 'en', free = SITE.freeItems, price = SITE.prices.lifetimeUSD, cmpApps = existsSync(join(HERE, 'data', 'compare.json')) && comparePublished() ? readJson(join(HERE, 'data', 'compare.json')).apps : [];
  for (const [slug, p] of Object.entries(promo)) {
    if (slug.startsWith('_') || p.section) continue;
    const n = p.name, path = p.path, cr = COMPARE.en.rows, reads = [...p.official.map((x) => x.read), ...p.rows.map((x) => x.them.read), p.versus.read].sort();
    const main = p.versus.plans[0];
    // The pages say ours costs less (once, or within three years); a rival price that stops being so is a human's call, not a silent page.
    if (!(main.usd * (main.per === 'once' ? 1 : 3) > price)) throw Error(`NAMED STOP [PROMO_NOT_CHEAPER] ${slug}: ${main.plan} $${main.usd} is not above $${price}`);
    // An old read keeps their figure out of the title, H1 and description; the dated lines below still show it.
    const old = staleRead(p.versus.read, today), shown = old ? null : main;
    const h1 = t.h1(n, price, shown), title = t.title(n, price, shown), desc = t.desc(n, price, shown);
    const cost = (x, years) => t.usd(Math.round(x.usd * (x.per === 'once' ? 1 : years) * 100) / 100);
    const costRows = [{ plan: t.kmpPlan, usd: price, per: 'once' }, ...p.versus.plans.map((x) => ({ ...x, plan: t.themPlan(x) }))];
    const qa = [[t.codeQ(n), t.codeA(n, free, price)], [t.priceQ(n), t.verdict(n, price, p.versus.plans)], [t.costQ, t.costA(free, price)]];
    const table = `<table class="cost"><thead><tr>${t.cols.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${costRows.map((x) => `<tr><th scope="row">${esc(x.plan)}</th><td>${esc(cost(x, 1))}</td><td>${esc(cost(x, 3))}</td></tr>`).join('')}</tbody></table><p class="sub" data-versus-source>${esc(n)}: <a href="${esc(p.versus.url)}" rel="noopener nofollow">${esc(t.priceSource(p.versus.where, fmtDate(l, p.versus.read)))}</a></p>`;
    const row = (x) => `<div class="cmp" data-row="${esc(x.kmp)}"><h3>${esc(x.h)}</h3><p><span class="who">KeepMyProof:</span> ${esc(PROMO_KMP[x.kmp]())}</p><p><span class="who">${esc(n)}:</span> ${esc(capFirst(x.them.text))}${/[.!?”]$/.test(x.them.text) ? '' : '.'}</p><p class="sub"><a href="${esc(x.them.url)}" rel="noopener nofollow">${esc(t.source(fmtDate(l, x.them.read)))}</a></p></div>`;
    const more = [altApps.some((a) => a.slug === slug) && [`/alternatives/${slug}`, t.more.alt(n)], cmpApps.some((a) => a.slug === slug) && [`${COMPARE_PRE}${compareSlug({ slug })}/`, t.more.cmp(n)]].filter(Boolean);
    const body = `${CMP_CSS}<p class="lbl">${esc(t.lbl)}</p><h1>${esc(h1)}</h1><p class="definition answer" data-promo-lead><strong>${esc(t.offer(free))}</strong> ${esc(t.lead(n, p.kind, free, price))}</p>
<p class="sub fine" data-affil>${esc(t.affil(n))}</p>
${p.appleOnly && storeStatus().soon.includes('appStore') && storeStatus().live.includes('googlePlay') ? `<p data-iphone>${esc(t.iphone(n))}</p>` : ''}${p.kind === 'coparent' ? `<p>${esc(t.court(n))}</p>` : ''}<h2>${esc(qa[1][0])}</h2><p data-verdict>${esc(old ? `${qa[1][1]} ${t.asOf(fmtDate(l, p.versus.read))}` : qa[1][1])}</p>
${table}
<h2>${esc(qa[0][0])}</h2><p data-code-answer>${esc(qa[0][1])}</p>
<h2>${esc(qa[2][0])}</h2><p>${esc(qa[2][1])}</p>
<h2>${esc(p.kind === 'coparent' ? t.payLessH(n) : t.costH(n))}</h2>${promoOfficial(p)}<p class="sub">${esc(t.officialNote(n, fmtDate(l, p.checked)))}</p>
<h2>${esc(t.sideH(n))}</h2>
${p.rows.map(row).join('\n')}
<h2>${esc(t.keepsH)}</h2>${list(t.keeps(cr.hides.kmp().replace(/^Yes\.\s*/, ''), cr.fingerprint.kmp(), cr.pdf.kmp(), SITE.freeItems, SITE.prices.lifetimeUSD))}
${p.kind === 'coparent' ? `<h2>${esc(t.notH)}</h2>${list(t.not)}` : ''}${more.length ? `<p>${more.map(([h, x]) => `<a href="${esc(h)}">${esc(x)}</a>`).join(' · ')}</p>` : ''}
<p class="sub">${esc(t.checked(n, fmtDate(l, p.checked)))}</p><p class="sub">${esc(CC[l].notAdvice)}</p><p class="sub">${esc(t.tm(n))}</p>`;
    const alt = { en: path };
    add({ path, alt, group: 'core', updated: p.checked, promo: slug, html: shell({ lang: l, path, alt, updated: p.checked, title, desc, body, crumbs: [{ name: t.crumb(n), path }],
      schema: [article(l, path, h1, desc, p.published || reads[0], p.checked, [...new Set([p.versus.url, ...p.official.map((x) => x.url), ...p.rows.map((x) => x.them.url)])].map((u) => ({ name: n, url: u }))), faqSchema(l, qa), appSchema(l)] }) });
  }
}

// ---------- "KeepMyProof vs <app>" pages ----------

/** The comparison pages publish as soon as the app is in any store (her ruling 19 Dec 2026, replacing the 29 Nov hold until the App Store).
 * Store buttons and lines come from SITE.stores as they are, so an iPhone visitor is told the App Store is still to come.
 * With no store live they are in no built file, sitemap or llms file. */
export const comparePublished = () => Boolean(SITE.stores.googlePlay || SITE.stores.appStore);
export const COMPARE_PRE = '/compare/';
export const compareSlug = (app) => `keepmyproof-vs-${app.slug}`;
const CMP_CSS = '<style>.cmp{border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin:12px 0;background:var(--card)}.cmp h3{margin:0 0 8px}.cmp p{margin:6px 0}.cmp .who{font-weight:700}.cost{width:100%;border-collapse:collapse;margin:12px 0}.cost th,.cost td{border:1px solid var(--line);padding:8px;text-align:left;vertical-align:top}</style>';

/** Builds the cell rows for one app: KeepMyProof's side from config and topics; the other side only from its own sourced words. */
export function compareRows(app) {
  const t = COMPARE.en, r = t.rows, lst = app.listing, claim = (k) => app.claims.find((c) => c.topic === k);
  const said = (c) => ({ text: c.says, url: c.url, read: c.read });
  const absent = (k) => (lst.mentions[k] === false ? { text: t.absent(t.sourceName[lst.label]), url: lst.url, read: lst.read } : null);
  const rows = [{ key: 'hides', h: r.hides.h, kmp: r.hides.kmp(), them: said(claim('hides')) }];
  const fp = absent('fingerprint'); if (fp) rows.push({ key: 'fingerprint', h: r.fingerprint.h, kmp: r.fingerprint.kmp(), them: fp });
  const cl = absent('checklist'); if (cl) rows.push({ key: 'checklist', h: r.checklist.h, kmp: r.checklist.kmp(folderNames('en')), them: cl });
  const pdf = claim('pdf') ? { text: r.pdf.some(claim('pdf').says), url: claim('pdf').url, read: claim('pdf').read } : absent('pdf');
  if (pdf) rows.push({ key: 'pdf', h: r.pdf.h, kmp: r.pdf.kmp(), them: pdf });
  if (claim('deletes')) rows.push({ key: 'deletes', h: r.deletes.h, kmp: r.deletes.kmp(), them: said(claim('deletes')) });
  if (claim('privacy')) rows.push({ key: 'privacy', h: r.privacy.h, kmp: r.privacy.kmp(), them: said(claim('privacy')) });
  if (claim('platform')) rows.push({ key: 'platform', h: r.platform.h, kmp: r.platform.kmp(storeLine('en')), them: said(claim('platform')) });
  if (claim('price')) rows.push({ key: 'price', h: r.price.h, kmp: r.price.kmp(SITE.freeItems, SITE.prices), them: said(claim('price')) });
  return rows;
}

function comparePages(add) {
  if (!comparePublished()) return;
  const data = readJson(join(HERE, 'data', 'compare.json')), apps = data.apps, t = COMPARE.en, l = 'en';
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const planFile = join(HERE, 'data', 'alternative-plans.json'), promo = existsSync(planFile) ? readJson(planFile).promo || {} : {};
  const crumb = { name: t.nav, path: COMPARE_PRE };
  for (const app of apps) {
    if (!app.listing?.url || !app.listing.read) throw Error(`NAMED STOP [COMPARE_UNSOURCED] ${app.slug} has no listing read; run scripts/read-compare-listings.mjs`);
    const path = `${COMPARE_PRE}${compareSlug(app)}/`, rows = compareRows(app);
    const reads = [...new Set([app.listing.read, ...app.claims.map((c) => c.read)])].sort(), deal = promoFor(promo, app.slug), last = newest(reads.at(-1), deal?.checked);
    const cell = (x) => `<p><span class="who">${esc(t.them(app))}:</span> ${esc(cap(x.text))}${/[.!?”]$/.test(x.text) ? '' : '.'}</p><p class="sub"><a href="${esc(x.url)}" rel="noopener nofollow">${esc(t.source(fmtDate(l, x.read)))}</a></p>`;
    const verdict = t.verdict(app);
    const body = `${CMP_CSS}<p class="lbl">${esc(t.nav)}</p><h1>${esc(t.h1(app))}</h1><p class="definition answer">${esc(verdict)}</p>
<h2>${esc(t.tableH(app))}</h2>
${rows.map((x) => `<div class="cmp" data-row="${x.key}"><h3>${esc(x.h)}</h3><p><span class="who">KeepMyProof:</span> ${esc(x.kmp)}</p>${cell(x.them)}</div>`).join('\n')}
<h2>${esc(t.whyH)}</h2>${list(t.why(SITE.freeItems))}
<h2>${esc(t.priceH)}</h2><p data-price>${esc(t.rows.price.kmp(SITE.freeItems, SITE.prices))}</p>
<h2 id="get">${esc(t.ctaH)}</h2>${ASK_END}${deal ? promoLink(deal) : ''}
<h2>${esc(t.checkedH)}</h2><p>${esc(t.checked(app, t.sourceName[app.listing.label], fmtDate(l, app.listing.read)))}</p>
<p class="sub">${esc(CC[l].notAdvice)}</p>
<p class="sub">${esc(t.tm(app, app.listing.owner))}</p>
<p><a href="${COMPARE_PRE}">${esc(t.indexH1)}</a> · <a href="${pathOf('facts', l)}">${esc(COPY[l].nav.facts)}</a> · <a href="${VAULT_HUB.path[l]}">${esc(VAULT_HUB[l].h1)}</a></p>`;
    add({ path, alt: { en: path }, group: 'compare', updated: last, compare: app.slug, html: shell({ lang: l, path, alt: { en: path }, updated: last, title: t.title(app), desc: t.desc(app), body, crumbs: [crumb, { name: t.link(app), path }],
      schema: [article(l, path, t.h1(app), t.desc(app), reads[0], last, [...new Set([app.listing.url, ...app.claims.map((c) => c.url)])].map((u) => ({ name: app.name, url: u }))), appSchema(l)] }) });
  }
  const body = `<h1>${esc(t.indexH1)}</h1><p class="definition answer">${esc(t.indexLead)}</p><ul>${apps.map((a) => `<li><a href="${COMPARE_PRE}${compareSlug(a)}/">${esc(t.link(a))}</a></li>`).join('')}</ul><p class="sub">${esc(t.tmAll)}</p>`;
  add({ path: COMPARE_PRE, alt: { en: COMPARE_PRE }, group: 'compare', html: shell({ lang: l, path: COMPARE_PRE, alt: { en: COMPARE_PRE }, title: [t.indexTitle, t.indexH1], desc: t.indexDesc(apps.length), body, crumbs: [crumb] }) });
}

// ---------- free tools (browser-only) ----------

const TOOL_STR = {
  en: { gpsFound: 'location data found and removed in the copy.', gpsNone: 'no location data found; the copy is clean too.', download: 'Download clean copy', working: 'Making your PDF…', fromPhoto: 'photo date', fromFile: 'file date',
    done: 'PDF ready: {n} pages. Check your downloads.', result: '{date}: {n} {unit}, counted from {event}, {from}.', noDate: 'No date is worked out for this rule. Read the source.', needBoth: { later: 'This rule takes the later of two dates. Enter both to see it.', earlier: 'This rule takes the earlier of two dates. Enter both to see it.' }, joined: { later: 'This rule takes the later of two dates. The other one is {other}', earlier: 'This rule takes the earlier of two dates. The other one is {other}' }, notCalendar: '{n} {kind}: this counts {kind}, so ask for the calendar to find the date.', units: { day: 'days', month: 'months', year: 'years' }, unit1: { day: 'day', month: 'month', year: 'year' }, kinds: { school: 'school days', business: 'business days' },
    source: 'Source:', checked: 'Checked', notAdvice: 'Educational only. Not legal advice. Confirm your date with the agency, court, school or a lawyer.',
    ui: { s1: '1. Remove location from photos', s1b: 'Choose one or more photos. Each one gets a clean copy to download.', choose: 'Choose photos', s2: '2. Black out or blur a name or address', s2b: 'Choose a picture, then drag a box over what to hide.', mode: 'How to hide', box: 'Black box', blur: 'Blur', undo: 'Undo last box', save: 'Download picture', pdfChoose: 'Choose photos and screenshots', state: 'State', national: 'United States (federal rule)', add: 'Add a row', print: 'Print or save as PDF', unsaved: 'Nothing you type is saved. Print or save as PDF before you close this page.', name: 'Name', from: 'From', to: 'To', toolsH: 'Free tools' } },
  es: { gpsFound: 'se encontraron datos de ubicación y se quitaron de la copia.', gpsNone: 'no tenía datos de ubicación; la copia también está limpia.', download: 'Descargar copia limpia', working: 'Armando su PDF…', fromPhoto: 'fecha de la foto', fromFile: 'fecha del archivo',
    done: 'PDF listo: {n} páginas. Revise sus descargas.', result: '{date}: {n} {unit}, contando desde {event}, {from}.', noDate: 'No se calcula una fecha para esta regla. Lea la fuente.', needBoth: { later: 'Esta regla toma la más tardía de dos fechas. Ponga ambas para verla.', earlier: 'Esta regla toma la más temprana de dos fechas. Ponga ambas para verla.' }, joined: { later: 'Esta regla toma la más tardía de dos fechas. La otra es {other}', earlier: 'Esta regla toma la más temprana de dos fechas. La otra es {other}' }, notCalendar: '{n} {kind}: cuenta {kind}, así que pida el calendario para saber la fecha.', units: { day: 'días', month: 'meses', year: 'años' }, unit1: { day: 'día', month: 'mes', year: 'año' }, kinds: { school: 'días escolares', business: 'días hábiles' },
    source: 'Fuente:', checked: 'Revisado el', notAdvice: 'Solo informativo. No es asesoría legal. Confirme su fecha con la agencia, la corte, la escuela o un abogado.',
    ui: { s1: '1. Quitar la ubicación de las fotos', s1b: 'Elija una o más fotos. Cada una tendrá una copia limpia para descargar.', choose: 'Elegir fotos', s2: '2. Tapar o difuminar un nombre o una dirección', s2b: 'Elija una imagen y arrastre un recuadro sobre lo que quiere tapar.', mode: 'Cómo tapar', box: 'Recuadro negro', blur: 'Difuminar', undo: 'Deshacer el último', save: 'Descargar imagen', pdfChoose: 'Elegir fotos y capturas', state: 'Estado', national: 'Estados Unidos (regla federal)', add: 'Agregar fila', print: 'Imprimir o guardar como PDF', unsaved: 'No se guarda nada de lo que escribe. Imprima o guarde como PDF antes de cerrar la página.', name: 'Nombre', from: 'Desde', to: 'Hasta', toolsH: 'Herramientas gratis' } },
};
const PRINT_CSS = '<style>@media print{.pr{min-width:0!important}header,footer,.crumbs,.no-print,.faq,h2,.answer,.soon,.lbl{display:none!important}main{max-width:none}textarea,input{border:0!important;resize:none}table{width:100%}}.pr{width:100%;border-collapse:collapse}.pr th,.pr td{border:1px solid var(--line);padding:4px;vertical-align:top;text-align:left}.pr textarea{width:100%;min-height:48px;font:inherit;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg)}</style>';

function toolPages(add, model, stops, toolFacts = []) {
  const built = [];
  for (const tool of TOOLS) {
    let data = null;
    if (tool.kind === 'calc') {
      data = calcData(tool, model, toolFacts);
      if (!Object.keys(data).length) { stops.push(`NAMED STOP [CALC_NO_FACTS] ${tool.id}: no verified, published fact states a period for it; tool not built`); continue; }
    }
    built.push(tool);
    const alt = { en: `/tools/${tool.slug.en}`, es: `/es/herramientas/${tool.slug.es}` };
    for (const l of LANGS) {
      const S = TOOL_STR[l], u = S.ui, path = alt[l], [lo, hi] = RANGE[l];
      if (words(tool.answer[l]) < lo || words(tool.answer[l]) > hi) throw Error(`NAMED STOP [ANSWER_LENGTH] tool ${tool.id} ${l}: ${words(tool.answer[l])} words`);
      let ui = '';
      if (tool.kind === 'photo-privacy') ui = `<h2>${esc(u.s1)}</h2><p>${esc(u.s1b)}</p><p><label class="btn">${esc(u.choose)} <input id="pp-files" type="file" accept="image/*" multiple hidden></label></p><ul id="pp-out"></ul>
<h2>${esc(u.s2)}</h2><p>${esc(u.s2b)}</p><p><label class="btn">${esc(u.choose)} <input id="rd-file" type="file" accept="image/*" hidden></label></p>
<p id="rd-actions" hidden><label>${esc(u.mode)} <select id="rd-mode"><option value="box">${esc(u.box)}</option><option value="blur">${esc(u.blur)}</option></select></label> <button class="btn" type="button" id="rd-undo">${esc(u.undo)}</button><button class="btn" type="button" id="rd-save">${esc(u.save)}</button></p>
<canvas id="rd-canvas" hidden style="max-width:100%;touch-action:none;border:1px solid var(--line)"></canvas>`;
      if (tool.kind === 'dated-pdf') ui = `<p><label class="btn">${esc(u.pdfChoose)} <input id="dp-files" type="file" accept="image/*" multiple hidden></label></p><p id="dp-status" class="sub" aria-live="polite"></p>`;
      if (tool.kind === 'calc') {
        const keys = Object.keys(data).sort((a, b) => (a === 'US' ? -1 : STATE_CODES.indexOf(a) - STATE_CODES.indexOf(b)));
        ui = `<p><label>${esc(u.state)} <select id="calc-state"><option value="">—</option>${keys.map((k) => `<option value="${k}">${esc(k === 'US' ? u.national : stateName(k, l))}</option>`).join('')}</select></label></p><div id="calc-dates"></div><div id="calc-out" aria-live="polite"></div>
<script type="application/json" id="calc-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
      }
      if (tool.kind === 'printable') ui = `${PRINT_CSS}<p class="sub no-print">${esc(u.unsaved)}</p><p><label>${esc(u.name)} <input type="text"></label> <label>${esc(u.from)} <input type="date"></label> <label>${esc(u.to)} <input type="date"></label></p>
<div style="overflow-x:auto"><table class="pr" style="min-width:640px"><thead><tr>${tool.cols[l].map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody id="pr-rows"></tbody></table></div><template id="pr-row"><tr>${tool.cols[l].map((c) => `<td><textarea aria-label="${esc(c)}"></textarea></td>`).join('')}</tr></template>
<p class="no-print"><button class="btn" type="button" id="pr-add">${esc(u.add)}</button><button class="btn" type="button" id="pr-print">${esc(u.print)}</button></p>`;
      const asks = l === 'en' && tool.id === 'coparenting-log', updated = asks ? COPARENT_ASK_ADDED : undefined;
      const body = `<p class="lbl">${esc(u.toolsH)}${l === 'es' ? ' · Estados Unidos' : ''}</p><h1>${esc(tool.h1[l])}</h1><p class="definition answer">${esc(tool.answer[l])}</p><p class="sub">${esc(CC[l].notAdvice)}</p>
<div data-tool="${tool.kind}">${ui}</div><script type="application/json" id="tool-strings">${JSON.stringify(tool.kind === 'calc' ? { ...S, events: Object.fromEntries(Object.entries(EVENTS).map(([k, v]) => [k, v[l]])) } : S).replace(/</g, '\\u003c')}</script>
<div class="no-print"><h2>${esc(CC[l].keepH)}</h2><p>${esc(CC[l].keepBody)}</p><p><a href="${pathOf('checklists', l)}">${esc(COPY[l].nav.checklists)}</a> · <a href="${pathOf('tools', l)}">${esc(COPY[l].nav.tools)}</a></p></div>
${asks ? `<div class="no-print">${COPARENT_ASK}</div>\n` : ''}<div class="no-print">${faqHtml(l, tool.faq[l])}</div><script src="/tools.js" defer></script>`;
      add({ path, alt, group: 'core', updated, html: shell({ lang: l, path, alt, updated, title: tool.title[l], desc: tool.desc[l], body, speakable: true,
        crumbs: [{ name: COPY[l].nav.tools, path: pathOf('tools', l) }, { name: tool.h1[l], path }],
        schema: [{ '@type': 'WebApplication', name: tool.h1[l], url: url(path), applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (runs in the browser)', isAccessibleForFree: true, inLanguage: l, publisher: { '@id': `${SITE.origin}/#organization` } }, faqSchema(l, tool.faq[l]), appSchema(l)] }) });
    }
  }
  for (const l of LANGS) {
    const path = pathOf('tools', l), u = TOOL_STR[l].ui;
    const answer = l === 'en' ? 'These free tools run entirely in your browser, with no upload and no account: remove location data from photos, black out names on screenshots, put photos into one dated PDF, look up time limits stated by official sources, and fill in printable logs. Nothing you add is sent anywhere or saved after you close the page.'
      : 'Estas herramientas gratis funcionan por completo en su navegador, sin subir nada y sin cuenta: quitar la ubicación de fotos, tapar nombres en capturas, juntar fotos en un PDF con fecha, ver plazos que dan fuentes oficiales y llenar registros para imprimir. Nada de lo que agrega se envía ni se guarda al cerrar la página.';
    const body = `<h1>${esc(u.toolsH)}</h1><p class="definition answer">${esc(answer)}</p><p class="sub">${esc(CC[l].notAdvice)}</p><ul>${built.map((t) => `<li><a href="${l === 'en' ? '/tools/' : '/es/herramientas/'}${t.slug[l]}">${esc(t.h1[l])}</a></li>`).join('')}</ul>`;
    add({ path, alt: { en: pathOf('tools', 'en'), es: pathOf('tools', 'es') }, group: 'core', html: page({ lang: l, id: 'tools', title: `${u.toolsH}: ${l === 'en' ? 'photo privacy, dated PDFs, deadlines, printable logs' : 'privacidad de fotos, PDF con fecha, plazos, registros'} | KeepMyProof`, desc: answer.slice(0, 157).replace(/\s+\S*$/, '') + '…', body }) });
  }
}

// ---------- how-to guides (vault feature line, site/guides.mjs) ----------

const guidePath = (g, l) => (g.root ? (l === 'en' ? '/' : '/es/') : (l === 'en' ? '/guides/' : '/es/guias/')) + g.slug[l];
const VAULT_GUIDE = GUIDES.find((g) => g.root);
/** A wide table scrolls sideways; a `stack` table turns each row into a card on a phone, so nothing is off screen. */
function tableHtml({ head, rows, stack }) {
  const cell = (c, i) => (i ? `<td${stack ? ` data-h="${esc(head[i])}"` : ''}>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`);
  const table = `<table class="${stack ? 'cmp long stack' : 'cmp'}"${stack ? '' : ' style="min-width:560px"'}><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map(cell).join('')}</tr>`).join('')}</tbody></table>`;
  return stack ? table : `<div style="overflow-x:auto">${table}</div>`;
}
function guideSection(s) {
  const steps = s.steps ? `<ol>${s.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '';
  const table = s.table ? tableHtml(s.table) : '';
  return `<h2>${esc(s.h)}</h2><p>${esc(s.a)}</p>${steps}${s.list ? list(s.list) : ''}${table}`;
}
function guidePages(add) {
  const hubAlt = { en: pathOf('guides', 'en'), es: pathOf('guides', 'es') };
  for (const l of LANGS) {
    const G = GUIDE_COPY[l], hub = pathOf('guides', l), [lo, hi] = RANGE[l];
    for (const g of GUIDES) {
      const x = g[l], path = guidePath(g, l), alt = { en: guidePath(g, 'en'), es: guidePath(g, 'es') };
      if (words(x.answer) < lo || words(x.answer) > hi) throw Error(`NAMED STOP [ANSWER_LENGTH] guide ${g.id} ${l}: ${words(x.answer)} words`);
      if (!g.sources.length) throw Error(`NAMED STOP [GUIDE_UNSOURCED] ${g.id}: every phone step needs Apple's or Google's own help page`);
      const others = GUIDES.filter((o) => o !== g);
      const body = `<p class="lbl">${esc(G.nav)}</p><h1>${esc(x.h1)}</h1>${g.iphone ? iphoneNotice(l) : ''}<p class="definition answer">${esc(x.answer)}</p><p class="sub">${esc(G.bestFor)} ${esc(x.bestFor)}</p>
${x.sections.map(guideSection).join('\n')}
${faqHtml(l, x.faq)}
<h2>${esc(G.keepH)}</h2><p>${esc(G.keepBody)}</p><p><a href="${pathOf('checklists', l)}">${esc(COPY[l].nav.checklists)}</a> · <a href="${pathOf('tools', l)}">${esc(COPY[l].nav.tools)}</a></p>
<h2>${esc(G.sourcesH)}</h2><ul>${g.sources.map((s) => `<li><a href="${esc(s.url[l])}" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul><p class="sub">${esc(G.checked(fmtDate(l, g.checked)))}</p>
<h2>${esc(G.related)}</h2><ul>${others.map((o) => `<li><a href="${guidePath(o, l)}">${esc(o[l].h1)}</a></li>`).join('')}</ul>
<p class="sub">${esc(G.notAdvice)}</p><p class="sub">${esc(G.by)} · ${esc(G.published)} <time datetime="${g.published}">${fmtDate(l, g.published)}</time> · ${esc(G.updated)} <time datetime="${g.updated ?? g.checked}">${fmtDate(l, g.updated ?? g.checked)}</time></p>`;
      add({ path, alt, group: 'core', updated: g.updated ?? g.checked, html: shell({ lang: l, path, alt, title: x.title, desc: x.desc, body, speakable: true, updated: g.updated ?? g.checked,
        crumbs: [{ name: G.nav, path: hub }, { name: x.h1, path }],
        schema: [article(l, path, x.h1, x.desc, g.published, g.updated ?? g.checked, g.sources.map((s) => ({ name: s.name, url: s.url[l] }))), faqSchema(l, x.faq), appSchema(l)] }) });
    }
    const body = `<h1>${esc(G.hubH1)}</h1><p class="definition answer">${esc(G.hubAnswer)}</p><p class="sub">${esc(G.notAdvice)}</p><ul>${GUIDES.map((g) => `<li><a href="${guidePath(g, l)}">${esc(g[l].h1)}</a></li>`).join('')}</ul>`;
    add({ path: hub, alt: hubAlt, group: 'core', html: page({ lang: l, id: 'guides', title: G.hubTitle, desc: G.hubDesc, body }) });
  }
}

// ---------- landing pages and the /vault hub (site/landings.mjs) ----------

const VAULT_GUIDE_IDS = ['hide-screenshots-iphone', 'hide-documents-iphone', 'hide-screenshots-android', 'hide-documents-android', 'delete-after-saving', 'keep-texts-private'];
const LP_COPY = {
  en: { lbl: 'Private vault', keepH: 'How do I keep it in KeepMyProof?', more: 'Where can I read more?', hub: 'All vault guides and pages', compare: 'KeepMyProof and Private Photo Vault compared', printable: 'Free printable', pdf: 'Free checklist (PDF)' },
  es: { lbl: 'Bóveda privada', keepH: '¿Cómo lo guardo en KeepMyProof?', more: '¿Dónde puedo leer más?', hub: 'Todas las guías y páginas de la bóveda', compare: 'KeepMyProof y Private Photo Vault comparadas', printable: 'Formato gratis para imprimir', pdf: 'Lista gratis (PDF)' },
};
const lpPath = (x, l) => x.path[l];
/** A folder hub that sends the reader to one landing page as well (folder key -> landing id). */
const HUB_GUIDE = { tenant: 'apartment-condition-app' };
function hubGuide(k, l) {
  const id = HUB_GUIDE[k];
  if (!id) return '';
  const x = LANDINGS.find((o) => o.id === id);
  if (!x) throw Error(`NAMED STOP [NO_HUB_GUIDE] ${k}: ${id}`);
  return `<p><a href="${lpPath(x, l)}">${esc(x[l].h1)}</a></p>`;
}
/** The vault pages, in the order the hub lists them. */
function vaultLinks(l) {
  const own = LANDINGS.filter((x) => x.kind === 'vault').map((x) => [x[l].h1, lpPath(x, l)]);
  // Chinese and Korean: their own vault pages, then the English guides (labelled in English).
  if (l === 'zh' || l === 'ko') return [...own, ...vaultLinks('en').slice(own.length).map(([t, href]) => [`${t} (English)`, href])];
  const guides = VAULT_GUIDE_IDS.map((id) => GUIDES.find((g) => g.id === id)).filter(Boolean).map((g) => [g[l].h1, guidePath(g, l)]);
  return [...own, [VAULT_GUIDE[l].h1, guidePath(VAULT_GUIDE, l)], ...guides, [LP_COPY[l].compare, `${l === 'en' ? '/alternatives/' : '/es/alternativas/'}private-photo-vault`]];
}
const linkList = (xs) => `<ul class="more">${xs.map(([t, href]) => `<li><a href="${href}">${esc(t)} ›</a></li>`).join('')}</ul>`;

function landingPages(add, topics, hubs) {
  const folders = launchFolders(topics);
  // Every vault page ends in the free printable lists (the site's one action), in its own language:
  // the renter's list and the folders people hiding photos keep records for. The footer alone does not reach them in zh and ko.
  const printLinks = (l) => linkList(['tenant', 'divorce', 'workplace', 'iep'].map((k) => [`${folderName(folders.find((t) => t.id === FOLDERS[k].topic), l)} · ${(l === 'zh' || l === 'ko' ? CJK_COPY : LP_COPY)[l].pdf}`, FOLDERS[k].pdf[l]]));
  // The hub, in all four languages.
  const hubAlt = { ...VAULT_HUB.path };
  for (const l of ALL_LANGS) {
    const h = VAULT_HUB[l], path = VAULT_HUB.path[l], [lo, hi] = RANGE[l];
    if (measure(l, h.answer) < lo || measure(l, h.answer) > hi) throw Error(`NAMED STOP [ANSWER_LENGTH] vault hub ${l}: ${measure(l, h.answer)} (allowed ${lo}-${hi})`);
    const limits = h.limits || LIMITS[l];
    const pages = vaultLinks(l);
    const body = `${vaultBadge(l)}<h1>${esc(h.h1)}</h1>${firstScreen(l, path)}<p class="definition answer">${esc(h.answer)}</p><p>${esc(h.iphone)}</p>
<h2>${esc(h.howH)}</h2><ol>${h.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
${guideSection({ h: h.diffH, a: h.diff, table: h.table })}
<h2>${esc(h.limitsH)}</h2>${list(limits)}
<h2>${esc(h.pagesH)}</h2>${linkList(pages)}${printLinks(l)}${l === 'en' ? `<h2>${esc(PROMO.en.moneyH)}</h2>${linkList(promoLinks())}` : ''}
${faqHtml(l, h.faq)}<p class="sub">${esc(COPY[l].disclaimer)}</p>`;
    add({ path, alt: hubAlt, group: 'vault', updated: VAULT_HUB.updated, html: shell({ lang: l, path, alt: hubAlt, title: h.title, desc: h.desc, body, speakable: true, updated: VAULT_HUB.updated, crumbs: [{ name: h.h1, path }],
      schema: [article(l, path, h.h1, h.desc, VAULT_HUB.published, VAULT_HUB.updated), faqSchema(l, h.faq), appSchema(l)] }) });
  }
  // The landing pages, EN + ES.
  for (const x of LANDINGS) {
    const alt = { ...x.path };
    for (const l of ALL_LANGS) {
      const cjk = l === 'zh' || l === 'ko', p = x[l], path = x.path[l], [lo, hi] = RANGE[l];
      const G = cjk ? CJK_COPY[l] : GUIDE_COPY[l], L = cjk ? CJK_COPY[l] : LP_COPY[l];
      if (measure(l, p.answer) < lo || measure(l, p.answer) > hi) throw Error(`NAMED STOP [ANSWER_LENGTH] landing ${x.id} ${l}: ${measure(l, p.answer)} (allowed ${lo}-${hi})`);
      if (!x.sources.length) throw Error(`NAMED STOP [LANDING_UNSOURCED] ${x.id}`);
      if (!x.published || !x.checked) throw Error(`NAMED STOP [NO_PUBLISHED_DATE] landing ${x.id}: give it published and checked dates`);
      const vault = x.kind === 'vault';
      const F = vault ? null : FOLDERS[x.kind], topic = F && folders.find((t) => t.id === F.topic);
      if (!vault && !topic) throw Error(`NAMED STOP [FOLDER_UNMAPPED] landing ${x.id}: no folder ${x.kind}`);
      const lbl = vault ? L.lbl : folderName(topic, l);
      const keep = vault
        ? `<h2>${esc(G.keepH)}</h2><p>${esc(G.keepBody)}</p>${printLinks(l)}`
        : `<h2>${esc(cjk ? L.folderKeepH : L.keepH)}</h2><p>${esc(CC[l].keepBody)}</p>${list(checklistItems(topic, l))}<p><a class="btn" href="${F.pdf[l]}">${esc(L.pdf)}</a>${x.printable ? `<a class="btn" href="${x.printable[l] ?? x.printable.en}">${esc(L.printable)}</a>` : ''}</p>`;
      const related = vault
        ? [[L.hub, VAULT_HUB.path[l]], ...vaultLinks(l).filter(([, href]) => href !== path)]
        : [[hubFor(hubs, F.topic, l).h1, hubPath(hubs, F.topic, l)], ...LANDINGS.filter((o) => o.kind === x.kind && o !== x).map((o) => [o[l].h1, o.path[l]]), ...(x.printable ? [[L.printable, x.printable[l] ?? x.printable.en]] : []), [VAULT_HUB[l].h1, VAULT_HUB.path[l]]];
      const body = `${vault ? vaultBadge(l) : ''}<p class="lbl">${esc(lbl)}</p><h1>${esc(p.h1)}</h1>${x.iphone || p.iphone ? iphoneNotice(l) : ''}${p.lead ? `<p class="offer"><strong>${esc(p.lead)}</strong></p>` : ''}<p class="definition answer">${esc(p.answer)}</p><p class="sub">${esc(G.bestFor)} ${esc(p.bestFor)}</p>
${p.sections.map(guideSection).join('\n')}
${faqHtml(l, p.faq)}
${keep}
<h2>${esc(G.sourcesH)}</h2><ul>${x.sources.map((s) => `<li><a href="${esc(s.url[l] ?? s.url.en)}" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul>
<h2>${esc(L.more)}</h2>${linkList(l === 'en' && RELATED_PROMO[x.id] ? [...related, ...promoLinks(RELATED_PROMO[x.id])] : related)}
<p class="sub">${esc(G.notAdvice)}</p><p class="sub">${esc(G.by)} · ${esc(G.published)} <time datetime="${x.published}">${fmtDate(l, x.published)}</time> · ${esc(G.updated)} <time datetime="${x.updated ?? x.checked}">${fmtDate(l, x.updated ?? x.checked)}</time></p>`;
      const crumbs = vault ? [{ name: VAULT_HUB[l].h1, path: VAULT_HUB.path[l] }, { name: p.h1, path }] : [{ name: hubFor(hubs, F.topic, l).h1, path: hubPath(hubs, F.topic, l) }, { name: p.h1, path }];
      add({ path, alt, group: vault ? 'vault' : x.kind, updated: x.updated ?? x.checked, html: shell({ lang: l, path, alt, updated: x.updated ?? x.checked, title: p.title, desc: p.desc, body, speakable: true, crumbs,
        schema: [article(l, path, p.h1, p.desc, x.published, x.updated ?? x.checked, x.sources.map((s) => ({ name: s.name, url: s.url[l] ?? s.url.en }))), faqSchema(l, p.faq), appSchema(l)] }) });
    }
  }
}

// ---------- search-loop question pages: the legal and VA gate ----------

// Pages the engine writes under questions/ are published only if they pass this gate; a failing page
// stays out of dist and the sitemap and is a NAMED STOP in the build log (validate.mjs fails main on it).
const LEGAL_ADVICE = /\byou should (?:sue|file (?:a )?(?:lawsuit|motion|appeal|claim))\b|\bour (?:lawyers|attorneys)\b|\bwe (?:represent|will file|can file|file claims)\b|\b(?:top|expert|specialist|recommended|rated) (?:lawyers?|attorneys?)\b|\bguarantee(?:d|s)?\b/i;
// Privacy claims must be literally true: papers live encrypted on this one phone (no sync, no other
// device, no automatic cloud copy), and on Android the app never deletes the original photo.
const PRIVACY_CLAIM = /\b(?:from|on) any device\b|\bacross (?:all )?(?:your )?devices\b|\bonce (?:data|it|everything) is synced\b|\bsyncs? (?:across|between|to (?:all )?your)\b|\b(?:stores|keeps|saves) (?:everything|your [a-z]+) [^.]{0,30}\bin your iCloud or Google Drive\b|\bAndroid\b[^.]{0,50}\boriginal\b[^.]{0,40}\b(?:is|gets) deleted\b|\bAndroid users see the original deleted\b/i;
const VA_HELP = /\b(?:we|keepmyproof)\b[^.]{0,40}\b(?:prepare|file|submit|rate|judge|win|increase)\b[^.]{0,30}\bclaims?\b|\bincrease your (?:va )?rating\b|\bget (?:a )?higher (?:va )?rating\b/i;
export function questionGate(html) {
  const text = htmlText(html), p = [];
  const b = bannedWord(text); if (b) p.push(`banned word "${b}"`);
  const la = LEGAL_ADVICE.exec(text); if (la) p.push(`legal advice or outcome "${la[0]}"`);
  if (!/not legal advice/i.test(text)) p.push('no "Not legal advice" line');
  const pc = PRIVACY_CLAIM.exec(text); if (pc) p.push(`untrue privacy claim "${pc[0]}"`);
  if (/\b(?:VA|veterans?)\b/.test(text)) {
    const v = VA_HELP.exec(text); if (v) p.push(`VA claim help "${v[0]}"`);
    if (!/not affiliated with the VA/i.test(text)) p.push('VA page without "not affiliated with the VA"');
  }
  return p;
}
function walk(dir) { return existsSync(dir) ? readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; }) : []; }
function questionPages(add, files, stops) {
  const dir = join(HERE, 'questions');
  for (const f of walk(dir).filter((x) => x.endsWith('.html'))) {
    const rel = relative(HERE, f).split('\\').join('/'), html = readFileSync(f, 'utf8'), problems = questionGate(html);
    if (problems.length) { stops.push(`NAMED STOP [QUESTION_GATE] ${rel}: ${problems.join('; ')}; not published`); continue; }
    const path = '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '');
    const own = LANDINGS.flatMap((x) => Object.values(x.path)).find((p) => p.replace(/\/$/, '') === path.replace(/\/$/, ''));
    if (own) { stops.push(`NAMED SKIP [QUESTION_DUPLICATE] ${rel}: ${own} is a landing page (site/landings.mjs); the engine's copy is not published`); continue; }
    // The engine's footer carries no links; every page links the disclaimer, terms and privacy.
    const l = /<html[^>]*lang="es/.test(html) ? 'es' : 'en'; // the engine writes a Spanish page here too
    const legalLinks = `<p><a href="${pathOf('disclaimer', l)}">${COPY[l].nav.disclaimer}</a> · <a href="${pathOf('terms', l)}">${COPY[l].nav.terms}</a> · <a href="${pathOf('privacy', l)}">${COPY[l].nav.privacy}</a></p>${/<html[^>]*lang="en/.test(html) ? `<nav aria-label="Promo codes">${PROMO_FOOT.map(([href, name]) => `<a href="${href}">${name}</a>`).join('')}</nav>` : ''}</footer>`;
    const end = /(<\/article>\s*)?<\/main>/;
    if (!end.test(html)) { stops.push(`NAMED STOP [QUESTION_NO_MAIN] ${rel}: no </main>, so the page has no place for the ask; not published`); continue; }
    const asked = placeAsks(html.replace(end, (m) => ASK_END + m), { lang: l, path, c: COPY[l], esc, soon: live() ? '' : storeBlock(l, path) });
    // A page changed after it was published carries that day into the sitemap.
    const [published, modified] = ['datePublished', 'dateModified'].map((k) => html.match(new RegExp(`"${k}":"(\\d{4}-\\d\\d-\\d\\d)"`))?.[1]);
    add({ path, alt: null, group: 'questions', updated: modified !== published ? modified : undefined, html: asked.includes(`href="${pathOf('disclaimer', l)}"`) ? asked : asked.replace('</footer>', legalLinks), external: true });
  }
}


// ---------- Kindle book companions (site/amazon.mjs): /amazon/<slug>/, printed inside each book ----------

/**
 * The companion pages' primary button, driven by the one store switch (SITE.stores): empty until a
 * store URL is set, then "Download KeepMyProof — free" first on the page and again at the end, with
 * the book's utm tags carried to the store. Nothing else changes on launch day.
 */
export function storeCta(slug, pos) {
  const s = SITE.stores, urls = [s.googlePlay, s.appStore].filter(Boolean);
  if (!urls.length) return '';
  const tag = (u) => `${u}${u.includes('?') ? '&' : '?'}utm_source=kindle&utm_medium=book&utm_campaign=${encodeURIComponent(slug)}&utm_content=companion-${pos}`;
  const second = urls[1] ? ` <a class="btn" href="${esc(tag(urls[1]))}">${esc(urls[1] === s.appStore ? COPY.en.appStore : COPY.en.googlePlay)}</a>` : '';
  return `<p data-book-cta="${pos}"><a class="btn primary" href="${esc(tag(urls[0]))}">Download KeepMyProof — free ›</a>${second}</p>`;
}

function amazonPages(add, topics) {
  const l = 'en', idx = AMAZON_INDEX, p = SITE.prices;
  const crumb0 = { name: 'Book companions', path: idx.path };
  const priceLine = `Free for your first ${SITE.freeItems} items. KeepMyProof Plus is US $${p.lifetimeUSD} once for life, with no subscription, for unlimited items, your own folders and tags, and PDFs of a date range with a cover page.`;
  for (const b of AMAZON_BOOKS) {
    const folder = topics.topics.find((t) => t.id === b.folder);
    if (!folder) throw Error(`NAMED STOP [AMAZON_FOLDER] ${b.slug}: folder ${b.folder} is not in topics.json`);
    const path = `/amazon/${b.slug}/`;
    const cta = (pos) => storeCta(b.slug, pos);
    const free = `<p><a class="btn" href="${esc(b.free.href)}">${esc(b.free.label)}</a></p><p>${esc(b.free.body)}</p>${linkList(b.more.map(([h, t]) => [t, h]))}`;
    const table = `<div style="overflow-x:auto"><table class="pr"><thead><tr><th>What you use</th><th>What it costs</th><th>What it does</th></tr></thead><tbody>
<tr><td>${esc(b.book)}, the book</td><td>Already yours</td><td>Explains what to gather and why</td></tr>
<tr><td><a href="${esc(b.free.href)}">The free printable or tool</a></td><td>Free, no sign-up</td><td>Fill in, print or save as a PDF; nothing is saved online</td></tr>
<tr><td>KeepMyProof app</td><td>Free for ${SITE.freeItems} items; Plus $${p.lifetimeUSD} once, for life</td><td>Keeps papers, photos and dated notes encrypted on your phone; one PDF of a folder when you choose</td></tr></tbody></table></div>`;
    const body = `<p class="lbl">Kindle book companion</p><h1>You're reading ${esc(b.book)}</h1>
<p class="definition answer">${esc(b.answer)}</p>${cta('top')}<p class="sub">${esc(CC[l].notAdvice)} Thank you for reading.</p>
<h2>What is the free next step?</h2>${free}
<h2>How do the book, the free tools and the app fit together?</h2>${table}
<h2>What does the KeepMyProof app do for this?</h2><p>${esc(b.appUse)}</p><p>${esc(priceLine)}</p>
${faqHtml(l, b.faq)}
${cta('end')}
${b.sources.length ? `<h2>Which sources does this page use?</h2><ul>${b.sources.map(([t, u]) => `<li><a href="${esc(u)}" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>` : ''}
<p><a href="${idx.path}">All KeepMyProof book companions</a> · <a href="${pathOf('checklists', l)}">${esc(COPY[l].nav.checklists)}</a> · <a href="${pathOf('tools', l)}">${esc(COPY[l].nav.tools)}</a></p>`;
    add({ path, alt: null, group: 'core', html: shell({ lang: l, path, title: [b.title], desc: b.desc, body, speakable: true, crumbs: [crumb0, { name: b.book, path }],
      schema: [{ '@type': 'Book', name: b.book, bookFormat: 'https://schema.org/EBook', publisher: { '@type': 'Organization', name: SITE.parentOrg.name } }, faqSchema(l, b.faq), appSchema(l)] }) });
  }
  const body = `<p class="lbl">Kindle book companions</p><h1>${esc(idx.h1)}</h1><p class="definition answer">${esc(idx.answer)}</p>
${linkList(AMAZON_BOOKS.map((b) => [`${b.book}: ${b.free.label.replace(/^Open the /, 'the ')}`, `/amazon/${b.slug}/`]))}<p class="sub">${esc(COPY[l].disclaimer)}</p>`;
  add({ path: idx.path, alt: null, group: 'core', html: shell({ lang: l, path: idx.path, title: [idx.title], desc: idx.desc, body, crumbs: [crumb0] }) });
}

// ---------- the whole site ----------

/**
 * /questions/: every question page under it, by subject, so each is two clicks from home. The list is built
 * from the pages themselves; site/data/question-subjects.json only says which heading a page sits under, and
 * a page it does not name is still listed, under its last heading.
 */
export function questionHub(add, files, pages, hubs) {
  const path = '/questions/', cfg = readJson(join(HERE, 'data', 'question-subjects.json'));
  const slug = (p) => p.slice(path.length).replace(/\/$/, '');
  const items = pages.filter((p) => p.path.startsWith(path) && p.path !== path && p.index).map((p) => {
    const html = files[p.file], h1 = htmlText(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '').trim();
    if (!h1) throw Error(`NAMED STOP [QUESTION_NO_H1] ${p.path}: no heading to list it by`);
    return { path: p.path, h1, lang: /<html lang="([a-zA-Z-]+)"/.exec(html)?.[1] ?? 'en', published: html.match(/"datePublished":"(\d{4}-\d\d-\d\d)"/)?.[1] };
  });
  const named = new Set(cfg.subjects.flatMap((s) => s.slugs));
  const sections = [...cfg.subjects, cfg.more]
    .map((s) => ({ ...s, items: items.filter((i) => (s.slugs ? s.slugs.includes(slug(i.path)) : !named.has(slug(i.path)))) }))
    .filter((s) => s.items.length);
  const more = (s) => (s.hub ? [hubPath(hubs, s.hub, 'en'), hubFor(hubs, s.hub, 'en').h1] : [s.href, s.linkText]);
  // The page's words change when a question page joins it, so that is its date.
  const updated = [cfg.updated, ...items.map((i) => i.published).filter(Boolean)].sort().at(-1);
  const body = `<h1>Questions people ask about their papers</h1>
<p class="definition answer">Plain answers about the records people are asked for: in a divorce or custody case, at work, after a death, for a school plan and as a veteran. Pick your subject, then your question. Each page is general information.</p><p class="sub">${esc(CC.en.notAdvice)}</p>
${sections.map((s) => { const [href, text] = more(s); return `<h2>${esc(s.h2)}</h2><p>${esc(s.intro)}</p><ul class="more">${s.items.map((i) => `<li><a href="${i.path}"${i.lang === 'en' ? '' : ` lang="${i.lang}" hreflang="${i.lang}"`}>${esc(i.h1)}&nbsp;›</a></li>`).join('')}<li><a href="${href}">${esc(text)}&nbsp;›</a></li></ul>`; }).join('\n')}`;
  add({ path, alt: { en: path }, group: 'questions', updated, html: shell({ lang: 'en', path, alt: { en: path }, updated, body, speakable: true,
    title: ['Questions about your papers and records | KeepMyProof', 'Questions about your papers | KeepMyProof'],
    desc: 'Plain answers about papers and records for divorce and custody, problems at work, after a death, IEPs and veterans. Not legal advice.',
    crumbs: [{ name: 'Questions', path }] }) });
}

/** Every file of the site plus the page list: { files, pages, stops }. */
export function renderAll(input = loadFacts()) {
  const topics = readJson(join(ROOT, 'topics.json')), hubs = readJson(join(HERE, 'data', 'hubs.json')).hubs;
  const folders = launchFolders(topics);
  const files = {}, pages = [];
  const out = (p) => (p.endsWith('/') ? `${p}index.html` : `${p}.html`).replace(/^\//, '');
  const add = (pg) => { const f = out(pg.path); if (files[f]) throw Error(`NAMED STOP [PATH_COLLISION] ${pg.path}`); files[f] = pg.html; pages.push({ ...pg, file: f, html: undefined, index: pg.index ?? !/noindex/.test(pg.html.slice(0, 2000)) }); };
  for (const lang of LANGS) {
    const { privacy, terms } = legalSections(readFileSync(join(ROOT, 'store', `${lang}.md`), 'utf8'));
    add({ path: pathOf('home', lang), alt: { en: '/', es: '/es/' }, group: 'core', updated: HOME_UPDATED[lang], html: home(lang, folders, hubs) });
    add({ path: pathOf('terms', lang), alt: { en: pathOf('terms', 'en'), es: pathOf('terms', 'es') }, group: 'core', html: legal(lang, 'terms', terms) });
    add({ path: pathOf('privacy', lang), alt: { en: pathOf('privacy', 'en'), es: pathOf('privacy', 'es') }, group: 'core', html: legal(lang, 'privacy', privacy) });
    add({ path: pathOf('support', lang), alt: { en: pathOf('support', 'en'), es: pathOf('support', 'es') }, group: 'core', html: support(lang) });
    add({ path: pathOf('disclaimer', lang), alt: { en: pathOf('disclaimer', 'en'), es: pathOf('disclaimer', 'es') }, group: 'core', html: disclaimer(lang) });
    add({ path: pathOf('about', lang), alt: { en: pathOf('about', 'en'), es: pathOf('about', 'es') }, group: 'core', html: about(lang) });
  }
  const { model, stops, today, planned } = clusterModel(input);
  const gather = input.gather || loadGather();
  clusterPages(topics, hubs, model, add, stops, gather, today);
  checklistFiles(topics, hubs, add, files, gather);
  toolPages(add, model, stops, input.toolFacts);
  factsPage(add);
  guidePages(add);
  landingPages(add, topics, hubs);
  stops.push(...alternativePages(add, today));
  comparePages(add);
  questionPages(add, files, stops);
  questionHub(add, files, pages, hubs);
  amazonPages(add, topics);

  // Our own copy may never carry a banned claim word (state and question pages were gated above).
  for (const pg of pages.filter((x) => !x.external)) {
    const b = bannedWord(htmlText(files[pg.file].replace(/<head>[\s\S]*?<\/head>/, '')));
    if (b) throw Error(`NAMED STOP [BANNED_WORD_IN_COPY] ${pg.path}: "${b}"`);
  }
  files['404.html'] = notFound();
  files['site.css'] = STYLE;
  files['tools.js'] = readFileSync(join(HERE, 'tools-client.js'), 'utf8');

  // Sitemaps split by folder; sitemap.xml is the index.
  const groups = [...new Set(pages.filter((p) => p.index).map((p) => p.group))];
  const twins = (p) => (p.hreflang === undefined ? p.alt : p.hreflang);
  const loc = (p) => `<url><loc>${url(p.path)}</loc><lastmod>${p.updated ?? SITE.updated}</lastmod>${twins(p) ? ALL_LANGS.filter((l) => twins(p)[l]).map((l) => `<xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${url(twins(p)[l])}"/>`).join('') : ''}</url>`;
  for (const g of groups) files[`sitemap-${g}.xml`] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.filter((p) => p.index && p.group === g).map(loc).join('\n')}\n</urlset>\n`;
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${groups.map((g) => `<sitemap><loc>${SITE.origin}/sitemap-${g}.xml</loc><lastmod>${pages.filter((p) => p.index && p.group === g).reduce((d, p) => newest(d, p.updated ?? SITE.updated), '')}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`;
  files['robots.txt'] = `User-agent: *\nAllow: /\n\n# AI answer engines are welcome to read and cite this site.\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Claude-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\nUser-agent: Applebot-Extended\nAllow: /\n\nSitemap: ${SITE.origin}/sitemap.xml\n`;

  const fl = folders.map((f) => `- ${hubs[f.id] ? `[${f.display_name.en}](${url(hubPath(hubs, f.id, 'en'))})` : f.display_name.en}: ${f.checklist_items.map((i) => i.name.en).join('; ')}`).join('\n');
  const census = Object.keys(FOLDERS).map((k) => `- ${hubs[FOLDERS[k].topic].en.h1}: ${pages.filter((p) => p.state?.folder === k && p.state.lang === 'en').length} state pages in English, ${pages.filter((p) => p.state?.folder === k && p.state.lang === 'es').length} in Spanish${STATE_LANGS[k] ? `, ${pages.filter((p) => p.state?.folder === k && p.state.lang === STATE_LANGS[k][0]).length} in ${LANG_NAME[STATE_LANGS[k][0]]}` : ''}${(model[k] || []).length ? ` ([by state](${url(FOLDERS[k].path.en)}))` : ''}`).join('\n');
  const cmp = pages.filter((p) => p.compare);
  const cmpLinks = cmp.length ? `- [${COMPARE.en.indexH1}](${url(COMPARE_PRE)}): ${COMPARE.en.llmsH}\n${cmp.map((p) => `- [${COMPARE.en.link({ name: readJson(join(HERE, 'data', 'compare.json')).apps.find((a) => a.slug === p.compare).name })}](${url(p.path)})`).join('\n')}\n` : '';
  const promoPg = pages.filter((p) => p.promo);
  const promoLinks = promoPg.length ? `- Promo codes: ${PROMO.en.llmsH}\n${promoPg.map((p) => `- [${PROMO.en.crumb(readJson(join(HERE, 'data', 'alternative-plans.json')).promo[p.promo].name)}](${url(p.path)})`).join('\n')}\n` : '';
  files['llms.txt'] = `# KeepMyProof\n\n> ${COPY.en.factSentence(SITE.freeItems)}\n\n${COPY.en.llms}\n\nStatus: ${storeLine('en')}\nPrice: free for the first ${SITE.freeItems} items (adding stops at the limit; viewing, PDFs, export, backup and restore never lock). KeepMyProof Plus: US $${SITE.prices.lifetimeUSD} once for life, no subscription; unlimited items, own folders and tags, PDFs of a date range with a cover page.\nEducational only. Not legal advice. Not a law firm. Not affiliated with the VA.\nMade by ${SITE.parentOrg.name} (${SITE.parentOrg.url}).\n\n## Folders and suggested checklists\n\n${fl}\n\n## State-by-state pages (facts from official sources, each linked and dated)\n\n${census}\n\n## Pages\n\n- [Home](${url('/')}): what the app does, folders, privacy, price, questions\n- [KeepMyProof facts](${url(pathOf('facts', 'en'))}): one page of plain facts about the app\n- [Free printable checklists](${url(pathOf('checklists', 'en'))}): ${Object.keys(FOLDERS).length} one-page PDFs in English, Spanish, Chinese and Korean, no email\n- [Alternatives](${url(pathOf('alternatives', 'en'))}): compared on counted, dated review complaints\n- [Guides](${url(pathOf('guides', 'en'))}): hide screenshots and documents on iPhone and Android (steps from Apple and Google help pages), and a vault for papers, not just pictures\n- [Private vault for photos and documents](${url(VAULT_HUB.path.en)}): ${VAULT_HUB.en.answer}\n${LANDINGS.map((x) => `- [${x.en.h1}](${url(x.path.en)})`).join('\n')}\n${cmpLinks}${promoLinks}- [About](${url('/about')}): who makes KeepMyProof and how the pages are checked\n- [Inicio en español](${url('/es/')})\n- [中文](${url(pathOf('home', 'zh'))}): folder guides, checklists and divorce state pages in Simplified Chinese\n- [한국어](${url(pathOf('home', 'ko'))}): folder guides, checklists and executor state pages in Korean\n- [Terms](${url('/terms')})\n- [Privacy](${url('/privacy')})\n- [Disclaimer](${url('/disclaimer')}): ${DISCLAIMER.en.answer}\n- [Support](${url('/support')}): ${SITE.supportEmail}\n- [Every published page, with its answer](${url('/llms-full.txt')})\n- [Sitemap](${url('/sitemap.xml')})\n`;
  files['llms-full.txt'] = llmsFull(pages, files);
  files['site.webmanifest'] = JSON.stringify({ name: SITE.name, short_name: SITE.name, start_url: '/', display: 'browser', background_color: "#F3F4F1", theme_color: "#0B6E4F",
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }, null, 2);
  // The IndexNow key file is committed (assets/site/<key>.txt, search-readiness e3/i8) and copied with the assets.
  const keyFile = join(ROOT, 'assets', 'site', `${SITE.indexNowKey}.txt`);
  if (!existsSync(keyFile) || readFileSync(keyFile, 'utf8').trim() !== SITE.indexNowKey) throw Error(`NAMED STOP [INDEXNOW_KEY_FILE] assets/site/${SITE.indexNowKey}.txt is missing or does not hold the key`);
  files[`${SITE.indexNowKey}.txt`] = SITE.indexNowKey;
  files['build.txt'] = process.env.CF_PAGES_COMMIT_SHA || 'local';
  files['build-day.txt'] = today; // read by scripts/rate-day.mjs
  // KMP_PREVIEW=1 (a branch preview, never production): every response says noindex, and robots.txt asks crawlers to stay out.
  const preview = process.env.KMP_PREVIEW === '1';
  if (preview) files['robots.txt'] = 'User-agent: *\nDisallow: /\n';
  files['_headers'] = `/*\n${preview ? '  X-Robots-Tag: noindex, nofollow\n' : ''}  Cache-Control: public, max-age=0, must-revalidate, no-transform\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Strict-Transport-Security: max-age=31536000\n`;
  const held = withheldRedirects(planned, pages);
  const own = existsSync(join(HERE, '_redirects')) ? readFileSync(join(HERE, '_redirects'), 'utf8') : '';
  if (own || held.length) files['_redirects'] = `${own}${own && !own.endsWith('\n') ? '\n' : ''}${held.length ? `# State pages held back by the facts gate (site/build.mjs withheldRedirects), written by the build:\n${held.join('\n')}\n` : ''}`;
  return { files, pages, stops, model };
}

/**
 * llms-full.txt: one entry per published (indexed) page, built from the page itself: its <title>, URL and the
 * answer a reader sees first (the page's answer box, else its meta description). Never hand-written: a page that
 * cannot be read stops the build, so the file can never ship short or empty.
 */
export function llmsFull(pages, files) {
  const pub = pages.filter((p) => p.index), un = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  if (!pub.length) throw Error('NAMED STOP [LLMS_FULL_EMPTY] no published pages');
  const entry = (p) => {
    const h = files[p.file] ?? '', title = /<title>([^<]+)<\/title>/.exec(h)?.[1];
    const ans = /<p class="definition answer">([\s\S]*?)<\/p>/.exec(h)?.[1] ?? /content="([^"]+)"/.exec(/<meta[^>]*name="description"[^>]*>/.exec(h)?.[0] ?? '')?.[1];
    if (!title || !ans) throw Error(`NAMED STOP [LLMS_FULL_PAGE_UNREAD] ${p.path}`);
    return `### ${un(title)}\n- URL: ${url(p.path)}\n- Answer: ${un(htmlText(ans)).replace(/\s+/g, ' ').trim()}`;
  };
  const groups = [...new Set(pub.map((p) => p.group))];
  return `# KeepMyProof: every published page\n\n> ${COPY.en.factSentence(SITE.freeItems)}\n> Built from the ${pub.length} published pages of ${SITE.origin}. The short list is ${url('/llms.txt')}.\n\n${groups.map((g) => `## ${g}\n\n${pub.filter((p) => p.group === g).map(entry).join('\n\n')}`).join('\n\n')}\n`;
}

/** Every file of the site, as { path: contents }. */
export const render = (input) => renderAll(input).files;

export function build(dist) {
  rmSync(dist, { recursive: true, force: true });
  const { files, pages, stops } = renderAll();
  for (const [p, s] of Object.entries(files)) { mkdirSync(dirname(join(dist, p)), { recursive: true }); writeFileSync(join(dist, p), s); }
  const assets = join(ROOT, 'assets', 'site');
  for (const f of readdirSync(assets)) copyFileSync(join(assets, f), join(dist, f));
  return { files: Object.keys(files).length, pages, stops };
}

/** Pages per folder and language, for the build log and the launch report. */
export function census(pages) {
  const rows = {};
  for (const p of pages) { const lang = (/^\/(es|zh|ko)\//.exec(p.path) || [, 'en'])[1], key = p.state ? p.state.folder : p.group; (rows[key] ||= {})[lang] = (rows[key][lang] || 0) + 1; if (p.state) rows[key][`states_${lang}`] = (rows[key][`states_${lang}`] || 0) + 1; }
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = build(join(HERE, 'dist'));
  for (const s of r.stops.filter((x) => !/RESEARCH_SKIP|UNDER_3/.test(x))) console.log(s);
  for (const code of ['UNDER_3_VERIFIED', 'UNDER_2_STATE_SPECIFIC']) {
    const n = r.stops.filter((x) => x.includes(`[${code}]`)).length;
    if (n) console.log(`NAMED SKIP [${code}] ${n} state × subtopic pages held back (each is listed in site/data/verified/<folder>.json)`);
  }
  console.log(`site: ${r.files} files written to site/dist; pages by folder ${JSON.stringify(census(r.pages))}`);
}
