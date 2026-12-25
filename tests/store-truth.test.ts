// What App Review reads, and what an iPhone shows, matches the shipped build (follow-up to #76, the Apple 5.6
// resubmission, 24 Nov 2026). The folder counts come from the code (src/core/model.ts appFolders), never by
// hand; an iPhone screen or email never names Google Play (Apple 2.3.10); the notes name only the purchases
// the build sells today, at the site's list prices; and every file the Play answers cite exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { LANGS, PRIVATE_FOLDER, appFolders, launchFolders, type Lang } from '../src/core/model';
import { copy, strings, type StringKey } from '../src/strings';
import { noPurchaseKey, storeName } from '../src/core/store';
import { HEARD, heardWords } from '../src/core/heard';
import { PRODUCT_IDS } from '../src/billing/provider';
import { folderCount } from '../site/lib/folders.mjs';
import { SITE } from '../site/config.mjs';
import play from '../store/google-play.json';
import { accessCodeProblems, livePrivacyProblems } from '../scripts/lib/legal-truth.mjs';
import { legalSections } from '../site/build.mjs';
import { softMin } from '../scripts/lib/soft-limit.mjs';

const read = (f: string) => readFileSync(f, 'utf8');
/** The part of a store note that is pasted to Apple: everything after the first "---" line. */
const pasted = (f: string) => { const parts = read(f).split(/^---$/m); assert.ok(parts.length > 1 && parts[1]!.trim() !== '', `${f}: no pasted block`); softMin(parts[1]!.trim().length, 200, `${f} pasted block`); return parts.slice(1).join('---'); };
const word = (lang: Lang, n: number) => folderCount(lang, false, n);
const ALL = appFolders.length, CHECKLIST = launchFolders.length;
const NUMBER_WORDS = Array.from({ length: 13 }, (_, n) => word('en', n));

test('review notes: Home\'s folder count, and how many have checklists, are the app\'s own', () => {
  assert.equal(ALL, CHECKLIST + 1, 'appFolders = the launch folders + Private');
  const notes = pasted('store/review-notes.md');
  const m = /Home shows (\w+) folders: (\w+) with suggested checklists, and (\w+)\./.exec(notes);
  assert.ok(m, 'the review notes no longer say how many folders Home shows');
  assert.equal(m[1], word('en', ALL), 'total folders on Home');
  assert.equal(m[2], word('en', CHECKLIST), 'folders with a checklist');
  assert.equal(m[3], PRIVATE_FOLDER.display_name.en);
  // No other folder count anywhere in what Apple reads.
  const counts = [...notes.matchAll(new RegExp(`\\b(${NUMBER_WORDS.join('|')}|\\d+) (?:[a-z-]+ )?folders\\b`, 'gi'))].map(x => x[1]!.toLowerCase());
  assert.deepEqual(counts, [word('en', ALL)]);
});

test('store listings: the checklist-folder count is the app\'s, and each names the Private folder', () => {
  const COUNT: Record<Lang, (w: string) => string> = {
    en: w => `${w} folders with suggested checklists`, es: w => `${w} carpetas con listas sugeridas`,
    zh: w => `用${w}个文件夹和建议清单`, ko: w => `추천 체크리스트가 있는 ${w} 개 폴더`,
  };
  for (const lang of LANGS) {
    const listing = read(`store/${lang}.md`).split(/^## /m)[0]!.replace(/\s*\n\s*/g, ' ');
    const full = (play.listings as Record<string, { full: string }>)[lang]!.full;
    for (const [name, text] of [[`store/${lang}.md`, listing], [`google-play.json ${lang}`, full]] as const) {
      assert.ok(text.includes(COUNT[lang](word(lang, CHECKLIST))), `${name}: does not say ${COUNT[lang](word(lang, CHECKLIST))}`);
      assert.ok(text.includes(PRIVATE_FOLDER.display_name[lang]), `${name}: does not name the ${PRIVATE_FOLDER.display_name[lang]} folder`);
    }
  }
  // The Play reviewer note counts every folder on Home.
  const answers = read('store/play-console-answers.md');
  assert.match(answers, new RegExp(`Free: ${word('en', ALL)} folders,`));
});

test('the Play answers cite only files that exist', () => {
  const tracked = new Set(execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n'));
  const cited = [...read('store/play-console-answers.md').matchAll(/`((?:src|app|site|scripts|store|tests|modules)\/[^`\s:]+)(?::[\d,-]+)?[^`]*`/g)].map(m => m[1]!);
  assert.ok(cited.length >= 5, `only ${cited.length} paths cited: the check is reading nothing`);
  const missing = [...new Set(cited)].filter(p => !tracked.has(p));
  assert.deepEqual(missing, []);
});

const OTHER_STORE = { ios: /Google Play|Play Store|Play 商店|Play 스토어|Android|Google account|cuenta de Google|Google 账号|Google 계정/, android: /App Store|iPhone|\biOS\b|Settings › your name|Ajustes › su nombre|“设置”|설정 › 내 이름|Apple ID|ID de Apple|Apple 账户|Apple 계정/ } as const;

test('an iPhone never shows or emails Google Play; Android never shows the App Store (survey, prices, Restore)', () => {
  for (const os of ['ios', 'android'] as const) {
    const store = storeName(os);
    for (const lang of LANGS) {
      const t = copy(lang);
      const shown = [t('heardStore', { store }), t(noPurchaseKey(os)), t('storeLoading', { store }), t('buyPending', { store }), t('buyFailed', { store, code: '2' }), t('restoreFailed', { store, code: '10' })];
      for (const s of shown) {
        assert.doesNotMatch(s, OTHER_STORE[os], `${os} ${lang}: "${s}"`);
        assert.doesNotMatch(s, /\{\w+\}/, `${os} ${lang}: placeholder left in "${s}"`);
      }
      assert.ok(t('heardStore', { store }).includes(store), `${os} ${lang}: the survey names no store`);
    }
    for (const h of HEARD) assert.doesNotMatch(heardWords(h, store), OTHER_STORE[os], `${os} email for ${h}`);
    assert.ok(heardWords('store', store).includes(store));
  }
  assert.equal(storeName('web'), 'App Store');
  // The screen fills {store} from this phone's platform wherever it shows a survey answer, and picks Restore's
  // "no purchase for this Apple ID / Google account" by platform (TypeScript already makes sendHeard take the store).
  const screen = read('app/index.tsx');
  const surveyLabels = [...screen.matchAll(/t\(HEARD_KEY\[[^\]]+\]([^)]*)\)/g)];
  assert.ok(surveyLabels.length >= 2, 'the survey labels moved: update this check');
  for (const m of surveyLabels) assert.match(m[1]!, /^, \{ store: storeName \}$/, `survey label without its store: ${m[0]}`);
  assert.match(screen, /const storeName = storeFor\(Platform\.OS\);/);
  assert.doesNotMatch(screen, /'noPurchase(Apple|Google)'/, 'Restore\'s account line is picked by noPurchaseKey(Platform.OS)');
  assert.match(screen, /noPurchaseKey\(Platform\.OS\)/);
  // Any app string that names Google Play or Android is an Android-only key, picked by platform.
  const keys = Object.keys(strings) as StringKey[];
  const named = keys.filter(k => (strings[k] as readonly string[]).some(s => OTHER_STORE.ios.test(s)));
  assert.ok(named.includes('noPurchaseGoogle'), 'the scan reads nothing');
  assert.deepEqual(named.filter(k => !/android|google/i.test(k)), [], 'a string any iPhone may show names Google Play, Android or a Google account');
});

test('Apple-facing notes name no other platform and only the purchases the build sells today, at list price', () => {
  for (const f of ['store/review-notes.md', 'store/resolution-reply.md']) {
    const text = pasted(f);
    assert.doesNotMatch(text, /Android|Google Play|Play Store/, `${f} tells Apple about another platform`);
    assert.doesNotMatch(text, /Vaultaire/i, f);
  }
  const notes = pasted('store/review-notes.md');
  const sold = [...PRODUCT_IDS.lifetime] as string[];
  const named = [...notes.matchAll(/\bkmp_[a-z_]+/g)].map(m => m[0]);
  assert.deepEqual([...new Set(named)].sort(), ['kmp_plus_lifetime']);
  for (const id of named) assert.ok(sold.includes(id), `${id} is not a product the default offering sells`);
  // The one price Apple reads is the lifetime list price; no yearly plan, subscription or launch price is promised.
  const prices = [...notes.matchAll(/\$(\d+\.\d\d)/g)].map(m => m[1]!);
  assert.ok(prices.length >= 1, 'the notes name no prices');
  assert.deepEqual([...new Set(prices)], [SITE.prices.lifetimeUSD]);
  assert.doesNotMatch(notes, /a year|yearly|annual|launch price|launch offering|Manage or cancel/i, 'the notes promise a plan the build does not sell');
});

// N1 of the #78 review asked the notes to name the server-set launch price. The build no longer has one (her ruling
// 29 Nov 2026: free + $39.99 lifetime only), so the app must not be able to show it and the notes must not mention it.
test('no launch price: the Plus screen cannot show one, and what Apple reads never mentions one', () => {
  const screen = read('app/index.tsx'), billing = read('src/billing/provider.ts');
  assert.doesNotMatch(screen + billing, /activeLaunch|withLaunch|launchStartsAt|kmp_plus_lifetime_launch/);
  for (const f of ['store/review-notes.md', 'store/resolution-reply.md']) assert.doesNotMatch(pasted(f), /launch (price|offer)/i, f);
});

// N2 of the #78 review: /privacy, which the reply sends Apple to, describes the Android access code truly.
test('the Privacy text (EN, ES, ZH, KO) calls the access code Android-only, says iOS has none, and never a reviewers\' feature', () => {
  for (const lang of LANGS) {
    const section = read(`store/${lang}.md`).split(/^## /m).find(x => /^[^\n]*(Privacy|Privacidad)/.test(x));
    assert.ok(section, `store/${lang}.md has no Privacy section`);
    assert.deepEqual(accessCodeProblems(lang, section), [], `store/${lang}.md`);
  }
  // The EN and ES text is what the site publishes (site/build.mjs legalSections), one paragraph per block.
  for (const lang of ['en', 'es'] as const) assert.deepEqual(accessCodeProblems(lang, legalSections(read(`store/${lang}.md`)).privacy.join(' ')), []);
  // The wording it guards still names the real thing: an Android-only file holds the code.
  assert.match(read('src/billing/ReviewCode.tsx'), /there is no review code/);
});

test('the live Privacy check says "couldn\'t check" when the site cannot be reached, and fails a page that still says reviewers', async () => {
  const down = await livePrivacyProblems(async () => { throw Error('getaddrinfo ENOTFOUND'); });
  assert.equal(down.length, 2); for (const d of down) assert.match(d, /couldn't check \(getaddrinfo ENOTFOUND\)/);
  const zero = await livePrivacyProblems(async () => ({ status: 0, error: 'timeout', text: async () => '' }));
  for (const d of zero) assert.match(d, /couldn't check \(timeout\)/);
  assert.match((await livePrivacyProblems(async () => ({ status: 503, text: async () => '' })))[0]!, /answers 503/);
  const page = (lang: 'en' | 'es') => `<html><body><h1>Privacy</h1>${legalSections(read(`store/${lang}.md`)).privacy.map(p => `<p>${p}</p>`).join('')}</body></html>`;
  assert.deepEqual(await livePrivacyProblems(async p => ({ status: 200, text: async () => page(p.startsWith('/es') ? 'es' : 'en') })), []);
  const old = page('en').replace('Android-only access code', 'access code used only by Google Play\'s own app reviewers');
  const bad = await livePrivacyProblems(async () => ({ status: 200, text: async () => old }), [['/privacy', 'en']]);
  assert.equal(bad.length, 2, bad.join(' | '));
  assert.deepEqual(await livePrivacyProblems(async () => ({ status: 200, text: async () => '<html></html>' }), [['/privacy', 'en']]), ['/privacy en: privacy text is 0 characters, so it was not read']);
  // Script and style text is not page text, whatever the tag case or end-tag spacing (CodeQL js/bad-tag-filter).
  const scripted = page('en').replace('<body>', '<body><SCRIPT type="x">"used only by reviewers"</SCRIPT ><Style>.reviewers{}</style\n>');
  assert.deepEqual(await livePrivacyProblems(async () => ({ status: 200, text: async () => scripted }), [['/privacy', 'en']]), []);
});

test('what Apple reads names the version the build ships, and no other (review of #107: notes said 1.0 (8) after the move to 1.0.1)', () => {
  const version = /version:\s*'([0-9.]+)'/.exec(read('app.config.ts'))?.[1];
  assert.ok(version, 'app.config.ts names a version');
  for (const f of ['store/review-notes.md', 'store/resolution-reply.md']) {
    const named = [...read(f).matchAll(/\b(?:[Vv]ersion|[Bb]uild|KeepMyProof)\s+(\d+\.\d+(?:\.\d+)?)\b/g)].map(m => m[1]);
    assert.ok(named.length >= 1, `${f} names the version`);
    assert.deepEqual([...new Set(named)], [version], `${f} names only ${version}`);
  }
});

test("iPhone What's New is written for the version the build ships, in all four listing languages", () => {
  const version = /version:\s*'([0-9.]+)'/.exec(read('app.config.ts'))?.[1];
  const notes = JSON.parse(read('store/app-store-release-notes.json'));
  assert.equal(notes.version, version, `store/app-store-release-notes.json is written for ${notes.version}, the build ships ${version}`);
  for (const locale of ['en-US', 'es-MX', 'zh-Hans', 'ko']) {
    const text = String(notes[locale] ?? '').trim();
    assert.ok(text.length > 0 && text.length <= 4000, `${locale}: ${text.length} characters`);
  }
});

test("Google Play What's New is written for the version the build ships", () => {
  const version = /version:\s*'([0-9.]+)'/.exec(read('app.config.ts'))?.[1];
  const notes = JSON.parse(read('store/play-release-notes.json'));
  assert.ok(version, 'app.config.ts names a version');
  assert.equal(notes.version, version, `store/play-release-notes.json is written for ${notes.version}, the build ships ${version}`);
});

/** The listing text of one language as people read it: the top of store/<lang>.md, or the Google Play full text. */
const priceProblems = (texts: Record<string, string>, usd = String(SITE.prices.lifetimeUSD)) =>
  Object.entries(texts).filter(([, s]) => !new RegExp(`\\$${usd.replace('.', '\\.')}(?!\\d)`).test(s)).map(([f]) => f);

test('the one-time price is in every store listing, in all four languages and on both stores', () => {
  const texts: Record<string, string> = { 'store/es-MX.live.json': JSON.parse(read('store/es-MX.live.json')).description };
  for (const lang of LANGS) {
    texts[`store/${lang}.md`] = read(`store/${lang}.md`).split(/^## /m)[0]!;
    texts[`google-play.json ${lang}`] = (play.listings as Record<string, { full: string }>)[lang]!.full;
  }
  assert.equal(Object.keys(texts).length, LANGS.length * 2 + 1);
  assert.deepEqual(priceProblems(texts), [], 'these listings no longer state the price the site and the app charge');
  // It can fail: a listing without the price, or with another one, is named.
  assert.deepEqual(priceProblems({ ...texts, 'store/ko.md': texts['store/ko.md']!.replaceAll('$39.99', ''), 'store/zh.md': texts['store/zh.md']!.replaceAll('$39.99', '$49.99') }).sort(), ['store/ko.md', 'store/zh.md']);
});
