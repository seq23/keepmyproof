import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HEADING_MAX_SCALE, largeText } from '../src/core/screens';

// Walk, 24 Dec 2026: at the largest text a 320 pt phone broke words in the middle, recovery words included.
const app = readFileSync('app/index.tsx', 'utf8'), ui = readFileSync('src/ui.tsx', 'utf8');

test('the phone largest ordinary text sizes count as large, the sizes below them do not', () => {
  for (const scale of [0.85, 1, 1.15, 1.29]) assert.equal(largeText(scale), false, String(scale));
  for (const scale of [1.3, 1.35, 2, 3.1]) assert.equal(largeText(scale), true, String(scale));
  assert.ok(HEADING_MAX_SCALE >= 1.3 && HEADING_MAX_SCALE <= 2);
});
test('at large text the recovery words, the kind chooser, the legal links, the tiles and the big rows stack', () => {
  assert.match(app, /row = \[styles\.row, large && styles\.stack\], cell = large \? undefined : styles\.flex/);
  assert.equal(app.match(/<View style=\{row\}>|<View style=\{\[row,/g)?.length, 3);
  assert.match(app, /styles\.tile, large && styles\.tileWide/);
  assert.match(app, /styles\.big, large && styles\.bigStacked/);
});
test('the first screen has its language buttons in view at large text, once, and in their old place below it', () => {
  assert.match(app, /if \(ready && screen === 'first' && large\) footer = starts;/);
  assert.equal(app.match(/\{!large && starts\}/g)?.length, 1);
  assert.equal(app.match(/CONTINUE\[l\]/g)?.length, 1);
});
test('tabs fixed, Back grows, headings stop growing before one word is wider than the phone', () => {
  assert.match(app, /<Button quiet fixed id=\{`kmp-tab-/);
  assert.match(app, /<Button quiet id="kmp-back"/);
  assert.match(ui, /maxFontSizeMultiplier=\{fixed \? 1 : capped \? HEADING_MAX_SCALE : undefined\}/);
  // Only Buy and the four language buttons, held at the bottom of the screen, stop growing, so they never cover the text above.
  assert.deepEqual(app.match(/<Button capped [^>]*?id=(?:"[^"]+"|\{[^}]+\})/g)?.map(b => b.replace(/.*id=/, '')), ['{`kmp-start-${l}', '"kmp-buy"']);
  assert.match(ui, /maxFontSizeMultiplier=\{head \? HEADING_MAX_SCALE : undefined\}/);
});
