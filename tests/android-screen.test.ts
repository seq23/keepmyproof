import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Android draws edge to edge (24 Dec 2026): the window no longer shrinks for the keyboard and the status
// bar stayed white on the app's cream background. These pin the two lines that fix it. The behaviour
// itself was seen on an Android emulator; a source read cannot see a screen.
const screen = readFileSync('app/index.tsx', 'utf8');

test('the Save bar is lifted above the keyboard on both phones, not only on iPhone', () => {
  const wrappers = screen.match(/<KeyboardAvoidingView\b[^>]*>/g) ?? [];
  assert.equal(wrappers.length, 1, 'expected the one wrapper around every screen');
  assert.match(wrappers[0]!, /\bbehavior="padding"/);
});

test('Android status bar icons follow light and dark, and the iPhone is left as it was', () => {
  assert.match(screen, /\{Platform\.OS === 'android' && <StatusBar barStyle="auto" \/>\}/);
  assert.match(screen, /import \{[^}]*\bStatusBar\b[^}]*\} from 'react-native';/);
});
