import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGS } from '../src/core/model';
import { FRIEND_LINK, friendMessage } from '../src/core/tellFriend';

test('Tell a friend shares one line and the plain address in every language: no tag, no code, nothing from the vault', () => {
  const said = LANGS.map(friendMessage);
  assert.equal(new Set(said).size, LANGS.length, 'each language has its own words');
  for (const m of said) assert.deepEqual(m.match(/https?:\S+/g), [FRIEND_LINK]);
  const u = new URL(FRIEND_LINK);
  assert.equal(u.search + u.hash, ''); assert.equal(u.pathname, '/');
});

test('the share sheet opens only from a tap in Settings', () => {
  const app = readFileSync('app/index.tsx', 'utf8');
  assert.equal(app.split('friendMessage(').length - 1, 1);
  assert.match(app, /id="kmp-friend"[\s\S]{0,140}onPress=\{\(\) => void Share\.share\(\{ message: friendMessage\(lang\) \}\)/);
});
