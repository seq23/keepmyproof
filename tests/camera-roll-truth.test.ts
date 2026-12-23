// Adding a photo locks a COPY; the original stays in Photos (or the Gallery app) until the person deletes it
// (src/core/original.ts: the remove offer is off by default, and Android cannot remove originals at all).
// So no app line may say that what you keep is missing from, hidden from or moved out of the camera roll.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { copy, strings } from '../src/strings';
import { LANGS, type Lang } from '../src/core/model';
import { vaultLines } from '../src/core/original';

/** Where a phone shows its photos, in each language. */
const PLACE: Record<Lang, RegExp> = {
  en: /[Cc]amera [Rr]oll|[Gg]allery|(?<=\w )Photos\b|[Pp]hoto library|\b[Aa]lbums?\b/, // Photos the app, not a sentence starting with photos
  es: /carrete|galería|\bFotos\b|fototeca|álbum/i,
  zh: /相册|相簿|图库|“照片”|胶卷/,
  ko: /사진 앱|갤러리|앨범|카메라 롤|사진 보관함|사진첩|Google 포토/,
};
/** Not shown there, or taken out of there. */
const ABSENT: Record<Lang, RegExp> = {
  en: /\b(nothing|none|never|not|no longer|stops?|won't|doesn't|don't|isn't|aren't)\b.*\b(shows?|showing|appears?|appearing|seen?|visible|in (your|the)|in photos)\b|\b(hidden|hides?|out of|away from|disappears?|vanish(es)?|moves?|moved)\b/i,
  es: /\b(nada|nunca|no|ya no|dejan?|ningun[oa]?)\b.*\b(aparecen?|aparecer|se ven?|verse|visibles?|están? en|muestran?)|\b(ocult[oa]s?|ocultan?|fuera de|desaparecen?|mueve|saca)\b/i,
  zh: /(不会|不再|不|没有|从不)[^，]*(出现|显示|看到|可见|在您的|在相册)|隐藏|消失|移出|移到/,
  ko: /(나타나|보이|표시되|뜨)지 않|안 보|에는? 없|숨기|숨겨|사라지|옮겨/,
};
/** The sentences of a line that make the claim. */
const claims = (lang: Lang, line: string) =>
  line.split(/(?<=[.!?])\s+|(?<=[。！？])/).filter(s => PLACE[lang].test(s) && ABSENT[lang].test(s));

/** True of a picture taken with the in-app camera only: it was never in Photos. The test below holds it to that. */
const CAMERA_ONLY = 'photoCamera';

test('the claim check catches the old lines and other ways to say them, in every language', () => {
  const untrue: Record<Lang, string[]> = {
    en: ['Locked with your passcode. Nothing you keep here shows up in your camera roll.', 'Nothing you keep here shows up in your photo gallery.', 'Your pictures no longer appear in Photos.', 'Keeps pictures hidden from your camera roll.', 'Moves photos out of your gallery.'],
    es: ['Nada de lo que guarde aquí aparece en el carrete de fotos.', 'Nada de lo que guarde aquí aparece en su galería de fotos.', 'Sus fotos dejan de verse en Fotos.', 'Fotos ocultas, fuera de su galería.'],
    zh: ['保存在这里的内容不会出现在相册中。', '让它们不再出现在相册里。', '把照片从图库中隐藏。'],
    ko: ['여기에 보관한 것은 사진 앱의 앨범에 나타나지 않아요.', '여기에 보관한 것은 사진 갤러리에 나타나지 않아요.', '사진을 옮겨 사진 앱에서 보이지 않게 합니다.'],
  };
  for (const l of LANGS) for (const s of untrue[l]) assert.equal(claims(l, s).length, 1, `${l} not caught: ${s}`);
});

test('no app line, in any language, says what you keep is not in the camera roll or gallery', () => {
  const rows = Object.entries(strings) as [string, readonly string[]][];
  assert.ok(rows.length > 100, `only ${rows.length} lines read`);
  const bad = rows.filter(([k]) => k !== CAMERA_ONLY)
    .flatMap(([k, row]) => LANGS.flatMap((l, i) => claims(l, row[i]!).map(s => `${k}.${l}: ${s}`)));
  assert.deepEqual(bad, []);
});

test('the first screen says a copy is locked and the original stays until you delete it, on every platform', () => {
  const COPY: Record<Lang, RegExp> = { en: /\bcopy\b/i, es: /\bcopia\b/i, zh: /副本/, ko: /사본/ };
  const STAYS: Record<Lang, RegExp> = {
    en: /original stays in .*until you (delete|remove)/i, es: /original sigue en .*hasta que/i,
    zh: /原[图件].*留在.*直到/, ko: /원본은 .*전까지 .*남아/,
  };
  for (const os of ['ios', 'android', 'web']) for (const l of LANGS) {
    const line = copy(l)(vaultLines(os).lock);
    assert.match(line, COPY[l], `${os} ${l}: ${line}`);
    const stays = line.split(/(?<=[.!?])\s+|(?<=[。！？])/).find(s => STAYS[l].test(s));
    assert.ok(stays && PLACE[l].test(stays), `${os} ${l} does not say where the original stays: ${line}`);
  }
  // Under "stays on this device", no language says "only": the original is still in Photos.
  const ONLY: Record<Lang, RegExp> = { en: /\bonly\b/i, es: /\b(solo|sólo|únicamente)\b/i, zh: /只|仅/, ko: /만/ };
  for (const l of LANGS) assert.doesNotMatch(copy(l)('stays'), ONLY[l], l);
});

test('"not in your Photos" is drawn only for a picture taken with the in-app camera', () => {
  const app = readFileSync('app/index.tsx', 'utf8');
  assert.equal(app.split(`'${CAMERA_ONLY}'`).length - 1, 1, 'one use');
  assert.match(app, /picked\[0\]\?\.camera \? 'photoCamera' : vaultCopy\.photo/);
});
