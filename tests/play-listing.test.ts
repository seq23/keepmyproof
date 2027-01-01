import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import config from '../app.config';
import play from '../store/google-play.json';
import { SHOTS, frame } from '../scripts/store/shot-copy.mjs';
import { pictureHits, priceFrames, priceHits } from '../scripts/store/price-words.mjs';

// Google Play readiness (19 Nov 2026): Android crops a plain square icon badly, so the app ships an
// adaptive icon; the Play listing repeats the approved App Store listing and adds no new claim.
const png = (p: string) => { const b = readFileSync(new URL(`../${p}`, import.meta.url)); assert.equal(b.toString('latin1', 1, 4), 'PNG', p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 || b[25] === 4 }; };

test('Android has an adaptive icon: a transparent 1024px foreground on the brand green', () => {
  const icon = config.android?.adaptiveIcon;
  assert.ok(icon?.foregroundImage, 'app.config.ts android.adaptiveIcon.foregroundImage');
  assert.equal(icon.backgroundColor, '#0B6E4F');
  assert.deepEqual(png(icon.foregroundImage.replace('./', '')), { w: 1024, h: 1024, alpha: true });
});

test('Play store art has the sizes Play requires and no transparency', () => {
  const want: [string, number, number][] = [['store/play/icon-512.png', 512, 512], ['store/play/feature-graphic.png', 1024, 500],
    ...['en', 'es', 'zh', 'ko'].flatMap(l => [1, 2, 3, 4, 5, 6, 7, 8].map(n => [`store/play/${l}/phone-0${n}.png`, 1080, 1920] as [string, number, number]))];
  for (const [p, w, h] of want) assert.deepEqual(png(p), { w, h, alpha: false }, p);
});

test('Play frames differ only where Android differs; the App Store frames are untouched', () => {
  const shot = (n: string) => SHOTS.find(s => s.n === n)!;
  assert.equal(frame(shot('01'), 'en', true).head, 'A locked photo vault & a dated log.');
  assert.equal(frame(shot('01'), 'es', true).head, 'Bóveda de fotos y registro con fechas.');
  assert.equal(frame(shot('01'), 'en', false).head, shot('01').head.en);
  assert.deepEqual([frame(shot('04'), 'ko', true).drop, frame(shot('10'), 'zh', true).drop], [290, 200]);
  assert.deepEqual(SHOTS.map(s => frame(s, 'en', false).drop).filter(Boolean), []);
});

// Apple guideline 2.3.7: screenshots state no price and no "free". The description does, and each store shows its own.
// The same words are looked for in the finished pictures by OCR (scripts/store/check-pictures.mjs, check.yml).
test('no picture caption states a price or says anything is free, in any language', () => {
  const said = JSON.stringify(SHOTS);
  assert.ok(said.length > 3000, `only ${said.length} characters of picture copy read`);
  assert.deepEqual(priceHits(said), []);
});

test('the price words catch each way a picture said it, and leave the product words alone', () => {
  for (const s of ['Pay once. No subscription.', 'Free for your first 25 items', 'Plus is US$39.99', '6 of 6 items ticked, free.',
    'Backup is free, always.', '$39.99', '39,99 €', 'Paga una vez. Sin suscripción.', 'La copia de seguridad es gratis.',
    '一次付费，|不用订阅。', '备份永远 免 费。', '한 번 결제,|구독 없이.', '백업은 언제나 무 료입니다.']) assert.notDeepEqual(priceHits(s), [], s);
  for (const s of ['No account. No sign-up.', 'Pay stubs and leases', 'Plus is on · 25 items', '¥ 2025', '6 of 6 items ticked.',
    '2025 원본 사진', 'Sin cuenta. Sin registro.']) assert.deepEqual(priceHits(s), [], s);
});

// The home screen's paid-for box: its price word ends 13 points above the box's own edge.
test('a money sign in a word the reader could not read is not a price; a clear one, or any "free", is', () => {
  const tsv = (...words: [string, number][]) => words.map(([t, conf], i) => ['5', '1', '1', '1', '1', i + 1, 0, 0, 9, 9, conf, t].join('\t')).join('\n');
  assert.deepEqual(pictureHits(tsv(['English', 93], ['$3', 0], ['st=0}', 1])).hits, []);
  assert.deepEqual(pictureHits(tsv(['$3', 0], ['then', 90], ['$39.99', 91])).hits, ['$3']);
  assert.deepEqual(pictureHits(tsv(['Just', 91], ['$39.99', 88])).hits, ['$3']);
  assert.deepEqual(pictureHits(tsv(['gratis', 5])).hits, ['gratis']);
});

test('money and its number count on one line only; a two-word price phrase counts even when it wraps', () => {
  const rows = (...lines: string[]) => lines.flatMap((line, n) => line.split(' ').map((t, i) => ['5', '1', '1', '1', n + 1, i + 1, 0, 0, 9, 9, 90, t].join('\t'))).join('\n');
  assert.deepEqual(pictureHits(rows('저장: 오후 7:42', '원 사진')).hits, []);
  assert.deepEqual(pictureHits(rows('items: 42', '$ only')).hits, []);
  assert.notDeepEqual(priceHits('9,99\u00a0€'), []);
  for (const [top, under] of [['Pay', 'once.'], ['One-time', 'purchase'], ['Pago', 'único.'], ['Paga una', 'sola vez.']])
    assert.notDeepEqual(pictureHits(rows(top, under)).hits, [], `${top} ${under}`);
});

test('a won sign the reader took for W or a backslash is money before a number in thousands', () => {
  const tsv = (text: string, conf: number) => ['5', '1', '1', '1', '1', 1, 0, 0, 9, 9, conf, text].join('\t');
  for (const word of ['W55,000', '\\55,000']) assert.notDeepEqual(pictureHits(tsv(word, 90)).hits, [], word);
  for (const word of ['W3', 'SW1,000', 'W2024']) assert.deepEqual(pictureHits(tsv(word, 90)).hits, [], word);
  assert.deepEqual(pictureHits(tsv('W55,000', 0)).hits, []);
});

test('a picture is cut under the whole box the price sits in, not just under the words', () => {
  const leaf = (y: number, height: number, AXLabel = '') => ({ frame: { y, height }, AXLabel });
  const screen = (children: object[]) => [{ frame: { y: 0, height: 956 }, children }];
  const [box] = priceFrames(screen([leaf(118, 89), leaf(172, 22, '평생 내 것이에요'), leaf(219, 22, '금고 검색')]), 956)!;
  assert.equal(box.cut, 211);
  assert.equal(priceFrames(screen([leaf(172, 22, 'Free')]), 956)![0].cut, 200);
  assert.equal(priceFrames(screen([leaf(172, 22, 'Free'), leaf(195, 20, 'Next')]), 956)![0].cut, 200);
  assert.deepEqual(priceFrames(screen([leaf(219, 22, 'Search')]), 956), []);
  assert.equal(priceFrames([{ children: [] }], 956), null);
});

test('Spanish store and site text names the album as the Spanish app does', () => {
  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.ok(read('src/strings.ts').includes('álbum Eliminado '), 'the app no longer names the album Eliminado');
  for (const p of ['store/es.md', 'store/google-play.json', 'site/copy.mjs', 'site/landings.mjs']) {
    assert.ok(read(p).includes('álbum Eliminado'), `${p} was not read or names no album`);
    assert.ok(!read(p).includes('Eliminado recientemente'), `${p} uses another name for the album`);
  }
});

test('no iPad picture calls the iPad a phone, in any language', () => {
  const said = SHOTS.flatMap(s => ['en', 'es', 'zh', 'ko'].flatMap(l => {
    const f = frame(s, l, false, true);
    return [f.head, f.sub, ...(s.why ? s.bullets![l as 'en'] : [])];
  })).filter(Boolean) as string[];
  assert.ok(said.length >= 70, `only ${said.length} iPad lines read`);
  assert.deepEqual(said.filter(t => /phone|teléfono|手机|휴대폰/i.test(t)), []);
});

test('the Play listing fits Play limits and its description is the approved store listing, word for word', () => {
  const langs = Object.keys(play.listings);
  assert.deepEqual(langs.sort(), ['en', 'es', 'ko', 'zh']);
  for (const [lang, l] of Object.entries(play.listings)) {
    assert.ok([...l.title].length <= 30, `${lang} title`); assert.ok([...l.short].length <= 80, `${lang} short`); assert.ok([...l.full].length <= 4000, `${lang} full`);
    const md = readFileSync(new URL(`../store/${lang}.md`, import.meta.url), 'utf8').split(/^## /m)[0].replace(/^# .*\n/, '');
    const flat = (s: string) => s.replace(/\s+/g, '');
    // Android keeps the original photo, so Play swaps the named App Store sentences; every other word is the listing's.
    let want = flat(md);
    for (const [apple, android] of l.swaps as [string, string][]) {
      assert.ok(want.includes(flat(apple)), `${lang}: store/${lang}.md no longer says "${apple}"`);
      want = want.replace(flat(apple), () => flat(android));
    }
    assert.ok(flat(l.full).startsWith(want), `${lang}: the full description must start with the store/${lang}.md listing`);
    assert.doesNotMatch(l.full, /Apple|iPhone|App Store|Face ID/, `${lang}: no iPhone wording in the Play listing`);
  }
});

// Google Play's photo and video permission policy: an app that only picks photos uses the system picker
// and must not declare photo-library access. Found in the first Android build's manifest (19 Nov 2026).
test('the Android build blocks photo-library, storage and draw-over-apps permissions', () => {
  const blocked = config.android?.blockedPermissions ?? [];
  for (const p of ['READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'READ_MEDIA_VISUAL_USER_SELECTED', 'READ_MEDIA_AUDIO', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'SYSTEM_ALERT_WINDOW'])
    assert.ok(blocked.includes(`android.permission.${p}`), p);
});

// Chinese and Korean App Store fields (21 Nov 2026): written around what people search in those languages,
// ready to paste at the next submission. Apple refuses a field over its limit, and the name and subtitle
// are the strongest search fields, so each must be present, in limit, and in its own language.
test('the Chinese and Korean App Store fields are filled, in Apple limits, in the listing language', () => {
  const limits: Record<string, number> = { Name: 30, Subtitle: 30, Keywords: 100, 'Promotional text': 170 };
  const script: Record<string, RegExp> = { zh: /\p{Script=Han}/u, ko: /\p{Script=Hangul}/u };
  for (const lang of ['zh', 'ko']) {
    const md = readFileSync(new URL(`../store/${lang}.md`, import.meta.url), 'utf8');
    for (const [field, max] of Object.entries(limits)) {
      const m = new RegExp(`[(（]${field}[,，][^)）]*[)）][:：]\\s*(.+)`).exec(md);
      assert.ok(m, `${lang}: ${field} missing`);
      const v = m[1].trim();
      assert.ok([...v].length <= max, `${lang} ${field}: ${[...v].length} > ${max}`);
      assert.match(v, script[lang], `${lang} ${field} is not in the listing language`);
      if (field === 'Keywords') assert.ok(v.split(',').length >= 8 && !/[，、\s]/.test(v), `${lang}: keywords are comma-separated with no spaces`);
    }
    // Apple already indexes the name and subtitle: a keyword repeating them wastes the 100 characters.
    const field = (f: string) => new RegExp(`[(（]${f}[,，][^)）]*[)）][:：]\\s*(.+)`).exec(md)![1];
    const indexed = field('Name') + field('Subtitle');
    for (const k of field('Keywords').split(',')) assert.ok(!indexed.includes(k), `${lang}: keyword ${k} repeats the name or subtitle`);
  }
});

// "Private Photo Vault" is a rival's registered US trademark (reg. 4797941; trademark check, 14 Dec 2026).
test("no store title or short description uses the rival's registered name", () => {
  for (const [lang, l] of Object.entries(play.listings)) assert.doesNotMatch(`${l.title} | ${l.short}`, /private\s+photo\s+vault/i, lang);
});
