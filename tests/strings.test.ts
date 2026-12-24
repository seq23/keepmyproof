import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { factKey } from '../site/lib/gate.mjs';
import { strings, copy, type StringKey } from '../src/strings';
import { LANGS, LOCALE, launchFolders, phoneLang, type Labels } from '../src/core/model';
import topics from '../topics.json';

const keys = Object.keys(strings) as StringKey[];
const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();

test('every app string exists, non-empty, in every language, with the same {placeholders} as English', () => {
  assert.ok(keys.length > 100, `only ${keys.length} keys read`);
  const bad: string[] = [];
  for (const k of keys) {
    const row = strings[k] as readonly string[];
    if (row.length !== LANGS.length) { bad.push(`${k}: ${row.length} entries for ${LANGS.length} languages`); continue; }
    LANGS.forEach((l, i) => {
      if (typeof row[i] !== 'string' || !row[i]!.trim()) bad.push(`${k}.${l} missing`);
      else if (slots(row[i]!).join() !== slots(row[0]!).join()) bad.push(`${k}.${l} placeholders ${slots(row[i]!)} vs ${slots(row[0]!)}`);
    });
  }
  assert.deepEqual(bad, []);
});

test('each language reads its own entry, never another language', () => {
  for (const l of LANGS) {
    const t = copy(l), i = LANGS.indexOf(l);
    for (const k of keys) assert.equal(t(k), (strings[k] as readonly string[])[i]);
  }
  // Translated, not copied from English: the language-specific screens differ from English.
  for (const l of LANGS.filter(l => l !== 'en')) assert.notEqual(copy(l)('firstTitle'), copy('en')('firstTitle'), l);
  assert.equal(copy('ko')('itemsN', { n: 3 }).includes('3'), true);
  assert.throws(() => copy('fr' as never)('settings'), /LANG_UNKNOWN/);
});

test('every launch folder name and checklist line from topics.json exists in every language', () => {
  assert.equal(launchFolders.length, topics.launch_folder_count);
  assert.deepEqual([...topics.languages].sort(), [...LANGS].sort());
  const bad: string[] = [];
  for (const f of launchFolders) {
    for (const field of ['name', 'short_name', 'display_name'] as const)
      for (const l of LANGS) if (!((f[field] as Labels | undefined)?.[l] ?? '').trim()) bad.push(`${f.id}.${field}.${l}`);
    assert.ok(f.checklist_items?.length, f.id);
    for (const c of f.checklist_items ?? []) for (const l of LANGS) if (!((c.name as Labels)[l] ?? '').trim()) bad.push(`${f.id}/${c.id}.${l}`);
  }
  assert.deepEqual(bad, []);
  // The IEP folder explains the acronym in every language.
  const iep = launchFolders.find(f => f.id === 'iep-binder')!;
  for (const l of LANGS) assert.match((iep.display_name as Labels)[l], /IEP\s*[(（].+[)）]/, l);
});

test('the phone language picks the app language: any Chinese reads Simplified, unsupported reads English', () => {
  assert.equal(phoneLang({ languageCode: 'zh' }), 'zh');
  assert.equal(phoneLang({ languageCode: 'ko' }), 'ko');
  assert.equal(phoneLang({ languageCode: 'es' }), 'es');
  assert.equal(phoneLang({ languageCode: 'fr' }), 'en');
  assert.equal(phoneLang(undefined), 'en');
  for (const l of LANGS) assert.doesNotThrow(() => new Date(0).toLocaleString(LOCALE[l]));
});

// Rough rendered width in em: CJK and Hangul are full-width, Latin about half.
const em = (s: string) => [...s].reduce((w, ch) => w + (/[ᄀ-ᇿ⺀-鿿가-힯豈-﫿＀-￯]/.test(ch) ? 1 : /[A-Z@]/.test(ch) ? .7 : /\s/.test(ch) ? .3 : .56), 0);
test('nothing overflows on a 390pt-wide phone in any language', () => {
  const content = 390 - 2 * 16;                                  // styles.scroll padding
  const button = (w: number) => (w - 2 * 12 - 2) / 15;            // Button padding + border, 15pt text
  const fixed: [string, StringKey[], number][] = [
    ['bottom tabs (3 across)', ['folders', 'backup', 'settings'], button((390 - 2 * 10 - 2 * 6) / 3)],
    ['photo / file / note (3 across)', ['photo', 'file', 'note'], button((content - 2 * 8) / 3)],
    ['folder button "Open"', ['open'], 5],                        // leaves the folder name ≥ 180pt
  ];
  const bad: string[] = [];
  for (const l of LANGS) {
    const t = copy(l);
    for (const [where, ks, room] of fixed) for (const k of ks) if (em(t(k)) > room) bad.push(`${l} ${where}: "${t(k)}" ${em(t(k)).toFixed(1)}em > ${room.toFixed(1)}em`);
    // Home tiles: 3 across at 12pt, at most 3 lines, no word wider than the tile.
    const tile = (content * .31 - 12) / 12;
    for (const k of ['keepLetters', 'keepTexts', 'keepBills', 'keepPhotos', 'keepNotes', 'keepSchool'] as const) {
      const s = t(k), words = /[⺀-鿿]/.test(s) ? [...s] : s.split(/\s+/);
      if (em(s) > 3 * tile * .9 || words.some(w => em(w) > tile)) bad.push(`${l} tile ${k}: "${s}"`);
    }
    // Wrapped text: no single unbreakable word wider than the narrowest text column (a card inside the screen).
    const column = (content - 2 * 12 - 2) / 15;
    for (const k of keys) for (const w of t(k).split(/\s+/)) if (!/[⺀-鿿]/.test(w) && em(w) > column) bad.push(`${l} ${k}: word "${w}"`);
    for (const f of launchFolders) for (const w of (f.display_name as Labels)[l].split(/\s+/)) if (!/[⺀-鿿]/.test(w) && em(w) > column) bad.push(`${l} ${f.id}: word "${w}"`);
  }
  assert.deepEqual(bad, []);
});

test('release gate: no string an iPad shows says phone (app strings and App Store listing); Android-only keys allowed', async () => {
  const { phoneWording, stops, IOS_STORE_FILES, ANDROID_ONLY_KEYS } = await import('../scripts/release-gate.mjs');
  const { readFileSync } = await import('node:fs');
  const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const src = read('src/strings.ts');
  assert.deepEqual(phoneWording(src, Object.fromEntries(IOS_STORE_FILES.map((f: string) => [f, read(f)]))), []);
  for (const k of ANDROID_ONLY_KEYS) assert.ok(k in strings, `${k} is not a string key`);
  // Negative proof: each language's word is caught in a string and in a listing; "iPhone" is not.
  const planted = src.replace('"Lost or new device?"', '"Lost or new phone?"').replace('"¿Dispositivo perdido o nuevo?"', '"¿Teléfono perdido o nuevo?"')
    .replace('"设备丢了或换了新设备？"', '"手机丢了？"').replace('"기기를 잃어버렸거나 새로 바꾸셨나요?"', '"휴대폰?"');
  assert.equal(phoneWording(planted).length, 4);
  assert.deepEqual(phoneWording(src, { 'store/en.md': 'Works on iPhone and iPad.\nPrivate on this phone.' }), ['store/en.md:2: Private on this phone.']);
  // The iOS permission prompts in app.config.ts are checked too (fresh review, 21 Nov: photosPermission said "phone").
  assert.ok(IOS_STORE_FILES.includes('app.config.ts'));
  assert.equal(phoneWording(src, { 'app.config.ts': read('app.config.ts').replace('on this device', 'on this phone') }).length, 1);
  const found = await stops({ env: {}, version: '1.0.0', readJson: () => null, probe: async () => 200, supportEmail: 'help@keepmyproof.com', mx: async () => 1,
    readText: (f: string) => f === 'src/strings.ts' ? planted : read(f) });
  assert.ok(found.some((s: { code: string }) => s.code === 'PHONE_WORDING'));
});

test('the buy screen\'s law figures stay true: each has its state law on our own checked list', () => {
  // plusLets says "up to 3 times" a deposit and "up to 3 years" for overtime. Take the line out if these go.
  for (const l of LANGS) assert.equal((copy(l)('plusLets').match(/3/g) ?? []).length, 2, l);
  const checked = (folder: string, topic: string, quote: string) => {
    const fact = JSON.stringify(JSON.parse(readFileSync(`site/data/facts/${folder}/${topic}.json`, 'utf8'))).includes(quote);
    assert.ok(fact, `${folder}: "${quote}" is still a listed fact`);
    const keys = JSON.parse(readFileSync(`site/data/verified/${folder}.json`, 'utf8')).facts;
    return (url: string, whole: string) => assert.ok(keys[factKey({ source_url: url, quote: whole })], `${folder}: read on ${url}`);
  };
  const deposit = 'the tenant has an action of up to threefold of the withheld amount, plus reasonable attorney\'s fees';
  checked('tenant', 'security-deposit-return-deadline', deposit)('https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=8-203&enactments=false', deposit);
  const wages = 'If you have not been paid at least minimum wage or you have not been paid overtime, you may file a complaint up to 3 years from the date of the alleged violation.';
  checked('workplace', 'unpaid-wages-and-final-paycheck', wages)('https://www.michigan.gov/leo/bureaus-agencies/ber/wage-and-hour/complaint', wages);
});
