import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NEAR_LIMIT, keepArrow, keepWords, planBanner, plusButton } from '../src/core/screens';
import { FREE_LIMIT } from '../src/core/vault';
import { copy, strings } from '../src/strings';
import { LANGS } from '../src/core/model';
import { parseCount } from '../scripts/device-gate/checks';

// Her words, 29 Nov 2026 (TestFlight build 9): "there should be something to show that im currently on the free plan
// (like it should be a red banner or something right? or light red? or light yellow? and then when on plus its a
// green?" and "when im on the free plan it doesnt explain the limits ---is there a 1 of 25 counter or something?"
test('the plan banner: free is light yellow with the count and the limit, amber with a countdown near 25, green on Plus, never red', () => {
  for (let n = 0; n <= FREE_LIMIT + 3; n++) {
    const b = planBanner(false, n, FREE_LIMIT);
    assert.notEqual(b.tone as string, 'red', `${n} items`);
    assert.equal(b.count, n > FREE_LIMIT ? 'homeOver' : 'homeIntro', `${n}: "n of 25" up to 25, and never "34 of 25" after it`);
    if (n < NEAR_LIMIT) assert.deepEqual([b.tone, b.line], ['gold', 'planFree'], `${n} items`);
    else if (n < FREE_LIMIT) {
      assert.equal(b.tone, 'amber', `${n} items`);
      assert.equal(b.left, FREE_LIMIT - n);
      assert.equal(b.line, FREE_LIMIT - n === 1 ? 'planNearOne' : 'planNear');
    } else assert.deepEqual([b.tone, b.line, b.left], ['amber', 'planFull', 0], `${n} items`);
  }
  for (const n of [0, 25, 400]) assert.deepEqual(planBanner(true, n, FREE_LIMIT), { tone: 'ok', count: 'plusCount', line: 'planPlus', left: 0 });
  // What a person reads, in every language: the count and the limit, the free-forever line, the countdown.
  for (const lang of LANGS) {
    const t = copy(lang);
    assert.ok(t('homeIntro', { n: 3 }).includes('3') && t('homeIntro', { n: 3 }).includes('25'), `${lang}: free count names 3 and 25`);
    assert.ok(t('homeOver', { n: 34 }).includes('34') && !t('homeOver', { n: 34 }).includes('25'), `${lang}: over the limit, the count only`);
    assert.ok(t('planFree').includes('25'), `${lang}: the free line says the 25 limit`);
    assert.ok(t('planNear', { left: 4 }).includes('4'), `${lang}: the countdown says how many are left`);
    for (const k of ['planFree', 'planNear', 'planNearOne', 'planFull', 'planPlus', 'plusCount'] as const)
      assert.doesNotMatch(t(k, { left: 4, n: 3 }), /\{\w+\}/, `${lang} ${k}: placeholder left`);
  }
  // The device gate still reads both count lines (scripts/device-gate/checks.ts parseCount).
  assert.equal(parseCount(copy('en')('homeIntro', { n: 25 })), 25);
  assert.equal(parseCount(copy('en')('homeOver', { n: 34 })), 34);
  assert.equal(parseCount(copy('en')('plusCount', { n: 26 })), 26);
});

test('the Plus button says what you get and the price once the store has it ("See Plus" said neither)', () => {
  for (const lang of LANGS) {
    const t = copy(lang), b = plusButton('$39.99');
    assert.ok(t(b.key, { price: b.price }).includes('$39.99'), lang);
    const none = plusButton(null);
    assert.equal(none.key, 'getPlusNoPrice');
    assert.doesNotMatch(t(none.key, { price: none.price }), /\$|\{price\}/, `${lang}: no price while it loads`);
  }
  assert.ok(!('seePlus' in strings), 'the old "See Plus" button is gone');
});

// Her ruling 29 Nov 2026 ("it was supposed to be a free option and a lifetime option"): no line the app shows may
// promise a yearly plan, a renewal, a subscription to manage or a launch price, in any language.
const YEARLY = /a year|yearly|renews|subscri|launch week|al año|anual|suscrip|semana de lanzamiento|每年|续订|订阅|首周|연 \$|갱신|구독|출시 첫 주/i;
test('no app line promises a yearly plan, a renewal, a subscription or a launch price', () => {
  const said: string[] = [];
  for (const [key, langs] of Object.entries(strings as unknown as Record<string, readonly string[]>))
    for (const line of langs) if (YEARLY.test(line) && !/no subscription|no renewal|sin suscripción|sin renovación|没有订阅|不会续订|구독이 아니|갱신되지 않아요|구독도 갱신도 없어요/i.test(line)) said.push(`${key}: ${line}`);
  assert.deepEqual(said, []);
  // The screen sells only the lifetime product, and keeps every Buy and Restore outcome under the button.
  const app = readFileSync('app/index.tsx', 'utf8');
  assert.doesNotMatch(app, /annual|renewalDue|activeLaunch|managementURL/);
  assert.match(app, /onPress=\{doRun\(\(\) => buy\(p\)\)\}/);
  assert.match(app, /\{page\.restore && btn\('restorePurchases',doRun\(restorePlus\)\)\}\{note\}/);
});

test('Korean words are joined so Android cannot break inside one; spaces still break and nothing else changes', () => {
  assert.equal(keepWords('사진 25개를 저장'), '사\u2060진 25\u2060개\u2060를 저\u2060장');
  assert.equal(keepWords('KeepMyProof에서 (앱)을'), 'KeepMyProof\u2060에\u2060서 (앱)\u2060을');
  for (const same of ['Free plan: 3 of 25', '免费版', '', '12:30']) assert.equal(keepWords(same), same);
  const ko = copy('ko')('planFull');
  assert.equal(keepWords(ko).replaceAll('\u2060', ''), ko);
  assert.deepEqual(keepWords(ko).split(' ').length, ko.split(' ').length);
  // Every text that can wrap goes through the one component that does it.
  assert.doesNotMatch(readFileSync('app/index.tsx', 'utf8'), /lineBreakStrategyIOS|textProps/);
  assert.match(readFileSync('src/ui.tsx', 'utf8'), /Platform\.OS === 'android' \? React\.Children\.map\(children, c => typeof c === 'string' \? keepWords\(c\) : c\)/);
});

test('a button\'s closing arrow never sits alone on a line, in any language', () => {
  for (const lang of LANGS) {
    const title = copy(lang)('restore'), drawn = keepWords(keepArrow(title));
    assert.match(title, / ›$/, lang);
    assert.match(drawn, /\S\u00a0›$/, lang);
    assert.equal(drawn.replaceAll('\u2060', '').replace('\u00a0', ' '), title, lang);
  }
  for (const same of ['Cancel', 'Settings › Lock', '']) assert.equal(keepArrow(same), same);
  // Every button is drawn through it, and is still named by its plain title.
  const button = readFileSync('src/ui.tsx', 'utf8').split('export function Button(')[1].split('export function Card(')[0];
  assert.match(button, /\{keepArrow\(title\)\}/);
  assert.match(button, /accessibilityLabel=\{title\}/);
});
