import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { savedBackupTap } from '../src/core/screens';

// One screen: what the button holds between taps, and what was chosen and checked.
function screen(file: string | null = 'the saved file') {
  const seen = { picks: 0, checked: [] as string[], held: null as string | null };
  let unlocked = true, lockDuringPick = false, fail = false;
  const tap = () => savedBackupTap({ held: seen.held, unlocked: () => unlocked, hold: d => { seen.held = d; },
    pick: async () => { seen.picks++; if (lockDuringPick) unlocked = false; return file; },
    check: async d => { seen.checked.push(d); if (fail) throw Error('backupWrong'); } });
  return { seen, tap, lockOnPick: () => { lockDuringPick = true; }, unlock: () => { unlocked = true; lockDuringPick = false; }, failChecks: () => { fail = true; } };
}

test('one tap chooses the saved backup and checks it', async () => {
  const s = screen(); await s.tap();
  assert.deepEqual(s.seen, { picks: 1, checked: ['the saved file'], held: null });
});

test('a cancelled chooser checks nothing and holds nothing', async () => {
  const s = screen(null); await s.tap();
  assert.deepEqual(s.seen, { picks: 1, checked: [], held: null });
});

test('the vault locked while the chooser was open (Android): the file is held, and the next tap checks it without choosing again', async () => {
  const s = screen(); s.lockOnPick(); await s.tap();
  assert.deepEqual(s.seen, { picks: 1, checked: [], held: 'the saved file' });
  s.unlock(); await s.tap();
  assert.deepEqual(s.seen, { picks: 1, checked: ['the saved file'], held: null });
});

test('a held file that fails the check is dropped, so the next tap can choose another', async () => {
  const s = screen(); s.lockOnPick(); await s.tap(); s.unlock(); s.failChecks();
  await assert.rejects(s.tap(), /backupWrong/);
  assert.equal(s.seen.held, null);
});

test('the Backup screen uses that one tap and says so when it is holding a file', () => {
  const app = readFileSync('app/index.tsx', 'utf8');
  assert.match(app, /savedBackupTap\(\{ held:checkData/);
  assert.match(app, /checkData !== null && <Card[^\n]*t\('backupChosen'\)/);
});
