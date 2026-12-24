import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { lineHeightAt } from '../src/core/screens';

// 24 Dec 2026: at the largest Android text the tails of g, p and y were cut off on buttons, headings and "warnings".
const files = ['app', 'src'].flatMap(dir => (readdirSync(dir, { recursive: true }) as string[]).filter(f => /\.tsx?$/.test(f)).map(f => `${dir}/${f}`));
// Every style object that sets a line height, with the size it sets beside it.
const styles = files.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/\{[^{}]*lineHeight:[^{}]*\}/g)].map(m => ({ file, style: m[0] })));

test('Android gets no fixed line height once the phone text is turned up; everything else keeps the design', () => {
  for (const scale of [1.05, 1.15, 1.3, 2]) assert.equal(lineHeightAt(20, scale, 'android'), undefined, String(scale));
  for (const scale of [0.85, 1]) assert.equal(lineHeightAt(20, scale, 'android'), 20, String(scale));
  for (const scale of [1, 1.35, 3.1]) assert.equal(lineHeightAt(20, scale, 'ios'), 20, String(scale));
});
test('no style sets a line height of its own: each one goes through line()', () => {
  const set = files.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/lineHeight:(?!\s*line\()[^,}]*/g)].map(m => `${file}: ${m[0]}`));
  assert.deepEqual(set, [], 'a fixed lineHeight cuts letters at large Android text; write line(n) from useLine()');
  // Read nothing, prove nothing: the paragraph and the button must be among what was checked.
  assert.ok(styles.filter(s => s.file === 'src/ui.tsx').length >= 2 && styles.some(s => s.file === 'app/index.tsx'));
});
test('the tick and the plus stay the size of their box, which does not grow with the text', () => {
  assert.match(readFileSync('app/index.tsx', 'utf8'), /<View style=\{\[styles\.box,[^\n]*\n\s*<Text allowFontScaling=\{false\}/);
});
test('every line height is at least 1.2 times its text size', () => {
  for (const { file, style } of styles) {
    const size = style.match(/fontSize:\s*([^,}]+)/)?.[1], height = style.match(/lineHeight:\s*(?:line\()?([^,})]+)/)?.[1];
    assert.ok(size && height, `${file}: a line height needs its text size beside it: ${style}`);
    const ratio = new Function('heading', 'section', 'muted', `return (${height}) / (${size})`);
    for (const [heading, section, muted] of [[true, false, false], [false, true, false], [false, false, true], [false, false, false]])
      assert.ok(ratio(heading, section, muted) >= 1.2, `${file}: lineHeight ${height} is under 1.2 x fontSize ${size}`);
  }
});
