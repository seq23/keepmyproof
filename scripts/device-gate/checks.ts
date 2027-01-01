// THE DEVICE GATE's checks (docs/device-gate.md): the 11 Simulator checks of scripts/release-gate.mjs SIMULATOR_CHECKS,
// plus the store-build smoke check. Each check starts from a clean app state of its own (the app deleted, the
// Simulator's Keychain emptied, the build installed again, a known vault put in place) and never leans on another.
// A check throws AppFail when the app did the wrong thing and TestError when the harness or the Simulator could not do
// its part; it returns its evidence when the app did the right thing.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { copy } from '../../src/strings';
import { phrase } from '../../src/core/crypto';
import { AppFail, run, TestError, Sim } from './sim';
import { byId, center, Ui, type El, type Press } from './ui';
import { waitLines, type Check as SharedCheck, type Ctx as SharedCtx, type Line } from '@seq23/device-gate';
import { againstManifest, bigger, compare, CORRUPTIONS, corrupt, padded, readBackup } from './backup-tool';
import { FREE_LIMIT } from '../../src/core/vault';
import { inventedFiles, sha256, type Manifest } from './vault-fixture';

const t = copy('en');
/** A backup the app made, opened with the 12 words; one that will not open is the app's failure. */
function opened(text: string, words: string): ReturnType<typeof readBackup> {
  try { return readBackup(text, words); } catch (e) { throw new AppFail(`a backup the app made does not open with its 12 words as a valid backup (${(e as Error).message})`); }
}
export interface Fixture { dir: string; m: Manifest }
export interface Ctx { sim: Sim; ui: Ui; gateApp: string; storeApp: string; work: string; cur: Fixture; old: Fixture; log: (s: string) => void; ocr: string;
  /** Expectations missed where the check could walk on (her rule 28 Nov 2026: get every error in one go). The check
   *  walks on and fails at its end with all of them (gate.ts attempt). */
  misses: string[];
  /** The shared harness's own context, for its OCR of other processes' views (waitLines). */
  shared: SharedCtx }
// Copied from: approvalprep apps/mobile/scripts/device-gate/checks.ts @ ad94aaae (miss; soft is want's shape for a step).
/** A miss the check can walk on from: noted, and the check fails at its end with every miss. A step the next one
 *  needs (the screen it is on, a button it taps, the vault open, an untouched vault for the next cut) stays a throw. */
function miss(c: Ctx, why: string) { c.misses.push(why); c.log(`miss: ${why}`); }
/** A step whose app failure the check can walk on from: the failure becomes a miss and the step gives undefined. */
function soft<T>(c: Ctx, step: () => T): T | undefined {
  try { return step(); } catch (e) { if (e instanceof AppFail) { miss(c, e.message); return undefined; } throw e; }
}
/** Each difference is a miss of its own, so the why names every broken item, not the first. */
function diffs(c: Ctx, when: string, diff: string[]) { for (const d of diff) miss(c, `${when}: ${d}`); }

const wait = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
/** Polls a file-system condition (the seam's files), every 0.5 s. */
function until<T>(pick: () => T | undefined | false | null, ms: number, what: string): T {
  const end = Date.now() + ms;
  for (;;) { const v = pick(); if (v) return v; if (Date.now() > end) throw new TestError(`waited ${Math.round(ms / 1000)} s for ${what}`); wait(500); }
}

// ── the app's screens, by test id ──────────────────────────────────────────────────────────────────────────────────
/** The count Home shows, read from its own line (src/strings.ts homeIntro / plusCount). */
export function parseCount(text: string): number | null {
  for (const key of ['homeIntro', 'homeOver', 'plusCount'] as const) {
    const [a, b] = t(key, { n: '\u0000' }).split('\u0000') as [string, string];
    if (text.startsWith(a) && text.endsWith(b)) { const n = text.slice(a.length, text.length - b.length); if (/^\d+$/.test(n)) return Number(n); }
  }
  return null;
}
const vaultOpen = (els: El[]) => !!byId(els, 'kmp-tabs') || ['folder', 'add', 'detail'].includes(els.find(e => e.id.startsWith('kmp-screen-'))?.id.slice(11) ?? '');
export const onScreen = (els: El[], s: string) => els.some(e => e.id === `kmp-screen-${s}`);

export function seed(c: Ctx, fx: Fixture) {
  const data = c.sim.container();
  cpSync(join(fx.dir, 'vault'), join(data, 'Documents', 'vault'), { recursive: true });
  writeFileSync(join(c.sim.gateDir(), 'keychain.json'), readFileSync(join(fx.dir, 'keychain.json')));
}
/** With Face ID on, the lock screen opens the Face ID sheet at once and AXe reads no app tree while it is up (gate run
 *  46207243533, passcode-reset try 1-3: final.png only the sheet, 90 s with no lock screen), so it is cancelled first. */
function launch(c: Ctx, expect: 'lock' | 'first', faceIdOn = false) {
  c.sim.terminate(); c.sim.launch();
  if (faceIdOn) cancelFaceId(c);
  c.ui.waitFor(els => onScreen(els, expect), 90_000, `the ${expect} screen after launch`);
}
/** Unlocks with a passcode: 'open', or the refusal the app showed. */
function unlock(c: Ctx, code: string): string {
  c.ui.type('kmp-passcode', code, true);
  c.ui.tap('kmp-unlock');
  return c.ui.settled(els => vaultOpen(els) ? 'open' : byId(els, 'kmp-error')?.text, 90_000, 'the vault to open or a refusal')!;
}
function mustUnlock(c: Ctx, code: string) { const r = unlock(c, code); if (r !== 'open') throw new AppFail(`passcode ${code} did not open the vault: "${r}"`); }
/** Goes to a tab screen (home, backup, settings): Back from a screen without tabs, then the tab. */
export function goTab(c: Ctx, tab: 'home' | 'backup' | 'settings') {
  for (let k = 0; k < 5; k++) {
    const els = c.ui.tree();
    if (onScreen(els, tab)) return;
    if (byId(els, 'kmp-tabs')) c.ui.tap(`kmp-tab-${tab}`); else if (byId(els, 'kmp-back')) c.ui.tap('kmp-back');
    else throw new TestError(`no tab bar and no Back on screen ${els.find(e => e.id.startsWith('kmp-screen-'))?.id ?? '(none)'}`);
    c.ui.waitFor(e2 => onScreen(e2, tab) || !onScreen(e2, els.find(e => e.id.startsWith('kmp-screen-'))?.id.slice(11) ?? ''), 15_000, 'the screen to change', false);
  }
  throw new TestError(`could not reach the ${tab} tab`);
}
function count(c: Ctx): number {
  goTab(c, 'home');
  const text = c.ui.waitFor(els => onScreen(els, 'home') && byId(els, 'kmp-count')?.text, 20_000, 'Home and its count')!;
  const n = parseCount(text);
  if (n === null) throw new TestError(`Home's count line is not one the app writes: "${text}"`);
  return n;
}
function expectCount(c: Ctx, n: number, when: string) { const got = count(c); if (got !== n) miss(c, `${when}: Home counts ${got} items, not ${n}`); }

/** Backup › Back up now. The gate build hands the file to outbox/ instead of the share sheet; returns its text. */
function backupNow(c: Ctx): string {
  const out = c.sim.gateDir('outbox'); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  goTab(c, 'backup');
  c.ui.tap('kmp-backUp');
  const f = until(() => readdirSync(out).find(n => n.endsWith('.kmp') && statSync(join(out, n)).size > 0), 90_000, 'the backup file');
  wait(1000);
  c.ui.waitFor(els => !byId(els, 'kmp-busy'), 60_000, 'the backup to finish');
  const err = c.ui.text('kmp-error'); if (err !== undefined) throw new AppFail(`Back up now showed: "${err}"`);
  return readFileSync(join(out, f), 'utf8');
}
/** "Choose a file" in the gate build: the seam returns this text (src/gate.ts pick). */
function offer(c: Ctx, name: string, text: string) {
  writeFileSync(join(c.sim.gateDir('inbox'), name), text);
  writeFileSync(join(c.sim.gateDir(), 'pick'), name);
}

type Restored = { outcome: 'restored' } | { outcome: 'refused'; text: string } | { outcome: 'cut' };
/** Restore a backup from the first screen of a new install (fresh, with a new passcode) or from Backup. With `arm`, the
 *  app is stopped at its n-th vault write (src/gate.ts at) and 'cut' is returned once it is there. */
function restore(c: Ctx, o: { text: string; words: string; newCode?: string; arm?: number }): Restored {
  if (o.newCode) { c.ui.waitFor(els => onScreen(els, 'first'), 30_000, 'the first screen'); c.ui.tap('kmp-restore'); }
  else { goTab(c, 'backup'); c.ui.tap('kmp-restore'); }
  c.ui.waitFor(els => onScreen(els, 'restore'), 20_000, 'the Restore screen');
  c.ui.type('kmp-words', o.words);
  if (o.newCode) { c.ui.type('kmp-new-code', o.newCode, true); c.ui.type('kmp-confirm-code', o.newCode, true); }
  offer(c, 'gate.kmp', o.text);
  c.ui.tap('kmp-restoreChoose');
  until(() => !existsSync(join(c.sim.gateDir(), 'pick')), 30_000, 'the app to take the chosen file');
  c.ui.waitFor(els => byId(els, 'kmp-restore') || byId(els, 'kmp-error'), 120_000, 'the Restore button after choosing the file');
  const early = c.ui.text('kmp-error'); if (early !== undefined) throw new TestError(`choosing the file showed: "${early}"`);
  const tag = `cut-${Date.now()}`;
  if (o.arm) writeFileSync(join(c.sim.gateDir(), 'arm'), `vault-write ${o.arm} ${tag}`);
  c.ui.tap('kmp-restore');
  const at = join(c.sim.gateDir(), `at-${tag}`), disarm = () => rmSync(join(c.sim.gateDir(), 'arm'), { force: true });
  const r = c.ui.settled(els => (o.arm && existsSync(at) && 'cut') || ((e => e && `refused ${e.text}`)(byId(els, 'kmp-error')))
    || (onScreen(els, 'home') && byId(els, 'kmp-notice')?.text === t('restoreDone') && 'restored'), 300_000, 'the restore to end')!;
  if (r === 'cut') return { outcome: 'cut' };
  disarm();
  return r === 'restored' ? { outcome: 'restored' } : { outcome: 'refused', text: r.slice('refused '.length) };
}
function mustRestore(c: Ctx, o: { text: string; words: string; newCode?: string }, when: string) {
  const r = restore(c, o); if (r.outcome !== 'restored') throw new AppFail(`${when}: the restore was ${r.outcome}${'text' in r ? `: "${r.text}"` : ''}`);
}
function mustRefuse(c: Ctx, o: { text: string; words: string; newCode?: string }, when: string): string {
  const r = restore(c, o); if (r.outcome !== 'refused') throw new AppFail(`${when}: the app ${r.outcome} it instead of refusing`);
  return r.text;
}
export function openFolder(c: Ctx, folder: string) {
  goTab(c, 'home');
  c.ui.tap(`kmp-folder-${folder}`); c.ui.waitFor(els => onScreen(els, 'folder'), 20_000, 'the folder screen');
}
export const newVault = (c: Ctx, fx = c.cur) => { c.sim.freshInstall(c.gateApp); seed(c, fx); launch(c, 'lock');
  if (!existsSync(join(c.sim.gateDir(), 'keychain-done'))) throw new TestError('the gate build did not put the fixture Keychain entries in place (is this the gate build?)');
  mustUnlock(c, fx.m.code); };

// ── the checks ─────────────────────────────────────────────────────────────────────────────────────────────────────
const RAW_CHECKS: Record<string, (c: Ctx) => string> = {
  // Her words 29 Nov 2026: "did we test to see if #26 refuses". A free vault filled to 25 through a real restore; the
  // 26th add is refused on screen (the Plus page with the limit title, the amber banner at 25 of 25) and nothing is
  // added, before or after a relaunch. The core's own refusal (ITEM_LIMIT) is tests/new-folders.test.ts.
  'item-26-refused': c => {
    const m = c.cur.m;
    newVault(c);
    mustRestore(c, { text: padded(backupNow(c), FREE_LIMIT - m.items.length, m.words), words: m.words }, `restoring ${FREE_LIMIT - m.items.length} more items`);
    expectCount(c, FREE_LIMIT, 'after filling the free plan');
    const plan = c.ui.text('kmp-plan');
    goTab(c, 'home'); c.ui.tap('kmp-add');
    const r = c.ui.settled(els => (onScreen(els, 'plus') && byId(els, 'kmp-heading')?.text === t('limitTitle') && 'refused') || (onScreen(els, 'add') && 'add screen')
      || byId(els, 'kmp-error')?.text, 30_000, 'the 26th add')!;
    if (r !== 'refused') throw new AppFail(`at ${FREE_LIMIT} free items, Add opened "${r}" instead of the Plus page saying the limit`);
    c.sim.screenshot(join(c.work, 'plus-page.png')); // the paywall as this device draws it, to be looked at
    const banner = c.ui.text('kmp-count');
    if (banner !== t('homeIntro', { n: FREE_LIMIT })) miss(c, `the Plus page's plan line says "${banner}", not "${t('homeIntro', { n: FREE_LIMIT })}"`);
    c.ui.tap('kmp-notNow');
    expectCount(c, FREE_LIMIT, 'after the refused 26th add');
    launch(c, 'lock'); mustUnlock(c, m.code); expectCount(c, FREE_LIMIT, 'after a relaunch');
    return `a free vault at ${FREE_LIMIT} items (4 made + ${FREE_LIMIT - m.items.length} restored); Home's plan card read "${plan ?? banner}"; Add opened the Plus page titled "${t('limitTitle')}" and added nothing: Home ${FREE_LIMIT} before and after a relaunch`;
  },

  'old-data-upgraded': c => {
    newVault(c, c.old);
    expectCount(c, c.old.m.items.length, 'old vault opened by this build');
    diffs(c, 'the old vault read by this build', againstManifest(opened(backupNow(c), c.old.m.words), c.old.m));
    return `a vault made by ${c.old.m.core} (4 items, 2 files; Keychain entries as that build wrote them) opened by this build with its passcode: Home 4, and its backup holds every item with every file's sha256 as made`;
  },

  'passcode-reset-face-id-and-phrase': c => {
    const m = c.cur.m, code2 = '246802';
    c.sim.enrollFaceId(true);
    newVault(c);
    const status = JSON.parse(readFileSync(join(c.sim.gateDir(), 'status.json'), 'utf8'));
    if (status.enrolled !== true) throw new TestError(`Face ID enrolled on the Simulator, but the app reads ${JSON.stringify(status)}`);
    // 1. With the 12 words.
    goTab(c, 'settings');
    c.ui.tap('kmp-lockNow'); c.ui.waitFor(els => onScreen(els, 'lock'), 20_000, 'the lock screen');
    c.ui.tap('kmp-forgot'); c.ui.waitFor(els => onScreen(els, 'reset'), 20_000, 'the reset screen');
    c.ui.type('kmp-new-code', code2, true); c.ui.type('kmp-confirm-code', code2, true); c.ui.type('kmp-words', m.words);
    c.ui.tap('kmp-reset');
    const e1 = c.ui.settled(els => vaultOpen(els) ? 'open' : byId(els, 'kmp-error')?.text, 90_000, 'the vault after the reset with the 12 words');
    if (e1 !== 'open') throw new AppFail(`reset with the 12 words refused: "${e1}"`);
    expectCount(c, 4, 'after the reset with the 12 words');
    launch(c, 'lock');
    if (unlock(c, m.code) === 'open') { miss(c, 'the old passcode still opens the vault after the reset'); launch(c, 'lock'); }
    mustUnlock(c, code2); expectCount(c, 4, 'new passcode after the reset with the 12 words');
    // 2. Face ID on (Settings), then a reset with a Face ID match.
    goTab(c, 'settings');
    c.ui.tapSwitch('kmp-biometrics');
    faceId(c, els => !!byId(els, 'kmp-biometrics')?.checked || byId(els, 'kmp-biometrics')?.value === '1', 'the Face ID switch to turn on', () => c.ui.tapSwitch('kmp-biometrics'));
    // With Face ID on, the lock screen opens the Face ID sheet at once, and while it is up AXe reads no app tree (gate
    // run 46194572011, final.png: only the sheet, so a wait for the lock screen first timed out on all 3 tries).
    c.ui.tap('kmp-lockNow'); cancelFaceId(c);
    c.ui.waitFor(els => onScreen(els, 'lock'), 20_000, 'the lock screen');
    c.ui.tap('kmp-forgot'); c.ui.waitFor(els => onScreen(els, 'reset'), 20_000, 'the reset screen');
    c.ui.type('kmp-new-code', m.code, true); c.ui.type('kmp-confirm-code', m.code, true);
    c.ui.tap('kmp-useBio');
    faceId(c, els => vaultOpen(els), 'the vault after the Face ID reset');
    expectCount(c, 4, 'after the reset with Face ID');
    launch(c, 'lock', true);
    if (unlock(c, code2) === 'open') { miss(c, 'the passcode before the Face ID reset still opens the vault'); launch(c, 'lock', true); }
    mustUnlock(c, m.code); expectCount(c, 4, 'new passcode after the Face ID reset');
    return `the app read Face ID as enrolled (${JSON.stringify(status.types)}); reset with the 12 words: the old passcode refused, the new one opens the same 4 items; Face ID turned on in Settings with a match; reset with a Face ID match: the passcode before it refused, the new one opens the same 4 items`;
  },

  'full-test-vault-backed-up': c => {
    newVault(c);
    const text = backupNow(c);
    diffs(c, 'the backup file is not the whole vault', againstManifest(opened(text, c.cur.m.words), c.cur.m));
    offer(c, 'saved.kmp', text);
    c.ui.tap('kmp-backupCheck');
    until(() => !existsSync(join(c.sim.gateDir(), 'pick')), 30_000, 'the app to take the saved backup');
    const r = c.ui.settled(els => !byId(els, 'kmp-busy') && (byId(els, 'kmp-notice')?.text ?? byId(els, 'kmp-error')?.text), 60_000, 'the check of the saved backup', false);
    if (r !== t('backupDone')) miss(c, `Check the saved backup said "${r}", not "${t('backupDone')}"`);
    return `Back up now made a file the 12 words open holding all 4 items with every file's sha256 as made; Check the saved backup on that file: "${r}"`;
  },

  'fresh-install-restore-with-phrase-only': c => {
    newVault(c); const text = backupNow(c), code2 = '246802';
    c.sim.freshInstall(c.gateApp); launch(c, 'first');
    mustRestore(c, { text, words: c.cur.m.words, newCode: code2 }, 'restore on a new install');
    expectCount(c, 4, 'after the restore on a new install');
    launch(c, 'lock'); mustUnlock(c, code2); expectCount(c, 4, 'the new passcode after the restore');
    return 'app deleted, Keychain emptied, installed again: Restore a backup with only the file, the 12 words and a new passcode gave back the 4 items, and the new passcode opens them after a relaunch';
  },

  'every-file-hash-matches': c => {
    newVault(c); const before = backupNow(c);
    c.sim.freshInstall(c.gateApp); launch(c, 'first');
    mustRestore(c, { text: before, words: c.cur.m.words, newCode: '246802' }, 'restore on a new install');
    const after = backupNow(c), w = c.cur.m.words;
    diffs(c, 'after the restore', [...againstManifest(opened(after, w), c.cur.m), ...compare(opened(before, w), opened(after, w))]);
    return `a backup made after a restore on a new install holds every item of the backup before it (same ids, fields and bytes), and each file's bytes hash to the sha256 of the file first saved (${c.cur.m.items.filter(i => i.sha256).length} files)`;
  },

  'restore-twice-no-duplicates': c => {
    newVault(c); const text = backupNow(c);
    for (const k of [1, 2]) { soft(c, () => mustRestore(c, { text, words: c.cur.m.words }, `restore ${k}`)); expectCount(c, 4, `after restore ${k}`); }
    diffs(c, 'after two restores', againstManifest(opened(backupNow(c), c.cur.m.words), c.cur.m));
    return 'the vault\'s own backup restored into it twice: restored both times, Home 4 both times, and a backup after holds each item once';
  },

  'corrupt-or-missing-file-rejected': c => {
    newVault(c); const good = backupNow(c), w = c.cur.m.words, seen: string[] = [];
    for (const how of CORRUPTIONS) {
      const said = soft(c, () => mustRefuse(c, { text: corrupt(good, how, w), words: w }, `${how} file into the vault`));
      expectCount(c, 4, `after the ${how} file was refused`); seen.push(`${how}: "${(said ?? 'NOT REFUSED').slice(0, 40)}…"`);
    }
    // On a new install nothing else (an item already there) can be what refuses it: the file's own check must.
    for (const how of CORRUPTIONS) {
      c.sim.freshInstall(c.gateApp); launch(c, 'first');
      // Taken in: no relaunch to the first screen to check (the next file starts on a fresh install anyway).
      if (soft(c, () => mustRefuse(c, { text: corrupt(good, how, w), words: w, newCode: '246802' }, `${how} file on a new install`)) !== undefined) launch(c, 'first');
    }
    return `a backup with a file's bytes removed, with a file's bytes altered under its recorded hash, with one ciphertext byte flipped, and cut in half: each refused into the vault (Home still 4; ${seen.join(', ')}) and on a new install (the app still had no vault after a relaunch)`;
  },

  'wrong-phrase-changes-nothing': c => {
    newVault(c); const good = backupNow(c), random = (n: number) => new Uint8Array(randomBytes(n));
    let wrong = phrase(random); while (wrong === c.cur.m.words) wrong = phrase(random);
    const said = soft(c, () => mustRefuse(c, { text: good, words: wrong }, 'a different valid phrase into the vault'));
    expectCount(c, 4, 'after the wrong phrase was refused');
    c.sim.freshInstall(c.gateApp); launch(c, 'first');
    if (soft(c, () => mustRefuse(c, { text: good, words: wrong, newCode: '246802' }, 'a different valid phrase on a new install')) !== undefined) launch(c, 'first');
    return `a valid but different 12-word phrase on the real backup: refused into the vault ("${said}"), Home still 4; refused on a new install, which still had no vault after a relaunch`;
  },

  'full-disk-changes-nothing': c => {
    const m = c.cur.m, tick = `kmp-tick-${m.line}`;
    newVault(c); openFolder(c, m.folder);
    if (byId(c.ui.tree(), tick)?.checked) throw new TestError('the checklist line was already ticked');
    c.sim.terminate();
    const V = join(c.sim.container(), 'Documents', 'vault'), before = join(c.work, 'vault-before'), after = join(c.work, 'vault-after'), dmg = join(c.work, 'full.dmg');
    cpSync(V, before, { recursive: true });
    const kb = Number(run('du', ['-sk', V]).out.split('\t')[0]) + 2048;
    const sh = (cmd: string, args: string[]) => { const r = run(cmd, args); if (r.status !== 0) throw new TestError(`${cmd} ${args[0]}: ${r.err.trim().slice(0, 200)}`); return r.out; };
    sh('hdiutil', ['create', '-size', `${kb}k`, '-fs', 'HFS+', '-volname', 'gatefull', '-layout', 'NONE', dmg]);
    rmSync(V, { recursive: true, force: true }); mkdirSync(V);
    sh('hdiutil', ['attach', '-nobrowse', '-mountpoint', V, dmg]);
    let said: string | undefined, free = '?', tickedAfter = true;
    try {
      cpSync(before, V, { recursive: true });
      launch(c, 'lock'); mustUnlock(c, m.code); openFolder(c, m.folder);
      // Filled only now, with the vault open: the save must grow the database's write-ahead log and no block is left
      // (on a disk filled before the database opened, SQLite still saved a note: gate run 46098006485).
      run('dd', ['if=/dev/zero', `of=${join(V, '.filler')}`, 'bs=4k'], { timeout: 120_000 });
      free = run('df', ['-k', V]).out.split('\n')[1]?.split(/\s+/)[3] ?? '?';
      c.ui.tap(tick);
      said = c.ui.settled(els => byId(els, 'kmp-error')?.text, 30_000, 'a refusal of the save on the full disk', false);
      tickedAfter = !!byId(c.ui.tree(), tick)?.checked;
    } finally {
      c.sim.terminate(); rmSync(join(V, '.filler'), { force: true });
      cpSync(V, after, { recursive: true });
      if (run('hdiutil', ['detach', V]).status !== 0) run('hdiutil', ['detach', '-force', V]);
      rmSync(V, { recursive: true, force: true }); cpSync(after, V, { recursive: true });
    }
    if (!said) miss(c, `ticking a checklist line on a full disk (${free} KB free) showed no refusal`);
    if (tickedAfter) miss(c, 'the line shows ticked although the save was refused');
    launch(c, 'lock'); mustUnlock(c, m.code); expectCount(c, 4, 'after the disk was freed');
    openFolder(c, m.folder);
    if (byId(c.ui.tree(), tick)?.checked) miss(c, 'after the disk was freed the refused tick was saved after all');
    diffs(c, 'after the disk was freed', againstManifest(opened(backupNow(c), m.words), m));
    return `vault folder on a disk image filled to ${free} KB free with the vault open: ticking a line was refused on screen ("${said}") and left unticked; after the disk was freed the vault opens with the same 4 items and files and the line unticked`;
  },

  'interrupted-restore-changes-nothing': c => {
    const m = c.cur.m, FILLERS = 30, full = 4 + FILLERS;
    newVault(c); const big = bigger(backupNow(c), FILLERS, m.words), seen: string[] = [];
    // The restore is cut at its 1st vault write, then its 2nd, …, each time on the untouched vault, until a restore runs
    // to the end without reaching that write. Every cut must leave the vault as it was (4): a restore that saves in
    // more than one step would leave part of it at its second cut.
    let cuts = 0;
    for (let k = 1; k <= 6; k++) {
      if (k > 1) { launch(c, 'lock'); mustUnlock(c, m.code); }
      const r = restore(c, { text: big, words: m.words, arm: k });
      if (r.outcome === 'refused') throw new AppFail(`the ${full}-item backup was refused: "${r.text}"`);
      if (r.outcome === 'restored') { expectCount(c, full, 'after the restore ran to the end'); seen.push(`run ${k}: finished, Home ${full}`); break; }
      c.sim.terminate(); rmSync(join(c.sim.gateDir(), 'arm'), { force: true }); cuts++;
      launch(c, 'lock'); mustUnlock(c, m.code);
      const n = count(c); seen.push(`cut at write ${k}: Home ${n}`);
      // A part restore is a stop: the next cut needs the untouched vault this one left changed.
      if (n !== 4) throw new AppFail(`killed at the restore's vault write ${k}, the vault came back with ${n} items (4 before, ${full} restored): a part restore`);
      if (k === 6) throw new AppFail('the restore reached a 6th vault write');
    }
    if (!cuts) throw new TestError('no cut landed: the restore never reached a vault write');
    return `a ${full}-item (60 MB) restore killed (simctl terminate) while stopped at each of its vault writes, written but not committed: ${seen.join('; ')}; every kill left the vault as it was`;
  },

  'app-switcher-preview-hidden': c => {
    const m = c.cur.m;
    newVault(c); openFolder(c, m.folder);
    // The papers are listed under the checklist, below the first screen (gate run 46181196558): scrolled into view.
    c.ui.showText(m.items.map(i => i.title));
    const shown = join(c.work, 'folder-open.png'); c.sim.screenshot(shown);
    const titles = m.items.map(i => i.title.toLowerCase());
    const read = (f: string) => run(c.ocr, [f], { timeout: 60_000 }).out.toLowerCase().replace(/\s+/g, ' ');
    const onScreenTitles = titles.filter(x => read(shown).includes(x));
    if (!onScreenTitles.length) throw new TestError('OCR read no paper title on the open folder, so it could not see one in a snapshot either');
    const snaps = join(c.sim.container(), 'Library', 'SplashBoard', 'Snapshots');
    rmSync(snaps, { recursive: true, force: true });
    c.sim.openOther();
    const files = until(() => { const f = existsSync(snaps) ? walk(snaps).filter(p => /\.(ktx|png|jpe?g)$/i.test(p)) : []; return f.length ? f : undefined; }, 20_000, 'iOS to keep an app-switcher snapshot');
    const found: string[] = [];
    files.forEach((f, k) => {
      const png = join(c.work, `switcher-snapshot-${k + 1}.png`);
      if (run('sips', ['-s', 'format', 'png', f, '--out', png]).status !== 0) throw new TestError(`could not read snapshot ${f}`);
      const text = read(png); for (const x of titles) if (text.includes(x)) found.push(`"${x}" in snapshot ${k + 1}`);
    });
    if (found.length) throw new AppFail(`the app-switcher snapshot shows paper titles: ${found.join(', ')}`);
    return `with a folder open, OCR read ${onScreenTitles.length} paper titles on screen (folder-open.png); iOS kept ${files.length} app-switcher snapshot(s) (switcher-snapshot-*.png) and OCR reads no title in any`;
  },

  // The store build itself, end to end with the real system screens: the gate build above is the same app plus a seam,
  // and this proves the binary that ships. Its vault comes from the gate build installed first (an update keeps the
  // app's files and Keychain), then the store build is installed over it.
  'store-build-smoke': c => {
    const m = c.cur.m, code2 = '246802';
    newVault(c); c.sim.terminate(); rmSync(join(c.sim.gateDir(), 'status.json'), { force: true });
    // Files' storage is found before the app opens: finding it launches and closes the Files app, which left the open
    // app in the background on the springboard (gate run 46185657972, device.log: switch to com.apple.DocumentsApp).
    const files = filesDir(c);
    c.sim.install(c.storeApp); launch(c, 'lock'); mustUnlock(c, m.code); expectCount(c, 4, 'the store build over the gate build\'s vault');
    if (existsSync(join(c.sim.gateDir(), 'status.json'))) throw new TestError('the "store" build wrote the seam\'s status file: it is not the store build');
    const { pdf } = inventedFiles(), smoke = Buffer.concat([pdf, Buffer.from(`% smoke ${Date.now()}\n`)]);
    writeFileSync(join(files, 'gate-smoke-paper.pdf'), smoke);
    goTab(c, 'home'); c.ui.tap('kmp-add'); c.ui.waitFor(els => onScreen(els, 'add'), 20_000, 'the add screen');
    c.ui.tap('kmp-kind-file');
    pickInPicker(c, 'kmp-pick', 'gate-smoke-paper', els => els.some(e => e.text === 'gate-smoke-paper.pdf'), 'the picked file\'s name on the Add screen');
    c.ui.waitFor(els => onScreen(els, 'add') && !byId(els, 'kmp-busy'), 60_000, 'the add screen with the file');
    c.ui.type('kmp-name', 'Gate smoke paper');
    c.ui.tap('kmp-save');
    const e = c.ui.settled(els => (onScreen(els, 'folder') && 'saved') || (onScreen(els, 'heard') && 'saved') || byId(els, 'kmp-error')?.text, 60_000, 'the save');
    if (e !== 'saved') throw new AppFail(`saving the picked file: "${e}"`);
    closeRatingSheet(c);
    if (onScreen(c.ui.tree(), 'folder')) c.ui.tap('kmp-back');
    expectCount(c, 5, 'after adding a file through the picker');
    const want = { items: [...m.items, { title: 'Gate smoke paper', kind: 'file', filename: 'gate-smoke-paper.pdf', sha256: sha256(smoke) }] };
    const first = shareSheetBackup(c);
    diffs(c, 'the store build\'s backup', againstManifest(opened(first, m.words), want));
    writeFileSync(join(files, 'gate-smoke-backup.kmp'), first);
    c.sim.freshInstall(c.storeApp); launch(c, 'first');
    c.ui.tap('kmp-restore'); c.ui.waitFor(els => onScreen(els, 'restore'), 20_000, 'the Restore screen');
    c.ui.type('kmp-words', m.words); c.ui.type('kmp-new-code', code2, true); c.ui.type('kmp-confirm-code', code2, true);
    pickInPicker(c, 'kmp-restoreChoose', 'gate-smoke-backup', els => byId(els, 'kmp-restore'), 'the Restore button after choosing the backup');
    c.ui.tap('kmp-restore');
    const r = c.ui.settled(els => (onScreen(els, 'home') && byId(els, 'kmp-notice')?.text === t('restoreDone') && 'restored') || byId(els, 'kmp-error')?.text, 300_000, 'the restore')!;
    if (r !== 'restored') throw new AppFail(`the store build refused its own backup: "${r}"`);
    expectCount(c, 5, 'after the store build restored its backup');
    diffs(c, 'after the store build\'s restore', againstManifest(opened(shareSheetBackup(c), m.words), want));
    return 'the store build (no seam) opened the gate build\'s vault after an update, added a PDF through the system file picker, backed up through the share sheet (5 items, every sha256 as saved), and on a new install restored that file through the picker with the 12 words: Home 5, and its next backup holds every file byte for byte';
  },
};

// ── system screens the gate build replaces and the store smoke check uses for real ─────────────────────────────────
/** iOS's own rating sheet (SKStoreReviewController, asked by src/core/ratingPrompt.ts after a save that makes 3+ items):
 *  its "Not Now" line, only when the sheet's title is on screen too, so the app's own Plus screen "Not now" never
 *  reads as the sheet. Read with OCR, since Apple draws the sheet in another process. */
export function ratingSheet(lines: Line[]) {
  if (!lines.some(l => /^Enjoying .+\?$/.test(l.text))) return undefined;
  return lines.find(l => l.text === 'Not Now');
}
/** The store build asks for a rating after the smoke's save (Home 5, first ask of this version): the sheet sits over the
 *  folder and takes every tap (gate run 48425493271, store-build-smoke final.png: "Enjoying KeepMyProof?" over the
 *  folder; six taps on Back reached nothing). Closed with its own Not Now, as a person would; a sheet that stays open is
 *  a TestError. iOS decides itself whether to show it, so none in 20 s is logged and the walk goes on. */
function closeRatingSheet(c: Ctx) {
  const lines = waitLines(c.shared, 'rating', l => !!ratingSheet(l), 20_000);
  if (!lines) { c.log('no iOS rating sheet after the save (iOS decides whether to show it)'); return; }
  const nn = ratingSheet(lines)!;
  c.ui.touchPoint(Math.round(nn.x + nn.w / 2), Math.round(nn.y + nn.h / 2), 'rating-not-now');
  if (!waitLines(c.shared, 'rating-closed', l => !ratingSheet(l), 15_000)) throw new TestError('iOS\'s rating sheet stayed open after Not Now (rating-closed-*.png)');
  c.log('iOS\'s rating sheet after the save: closed with Not Now');
}
function walk(d: string): string[] { return readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]); }
/** Files › On My iPhone, where the system picker looks. */
function filesDir(c: Ctx): string {
  c.sim.simctl(['launch', c.sim.udid, 'com.apple.DocumentsApp'], false); wait(6000); c.sim.simctl(['terminate', c.sim.udid, 'com.apple.DocumentsApp'], false);
  const g = c.sim.simctl(['get_app_container', c.sim.udid, 'com.apple.DocumentsApp', 'groups']).out.split('\n').find(l => l.includes('FileProvider.LocalStorage'));
  if (!g) throw new TestError('no Files › On My iPhone storage on this Simulator');
  const d = join(g.replace(/^\S+\s+/, '').trim(), 'File Provider Storage'); mkdirSync(d, { recursive: true }); return d;
}
const tapEl = (c: Ctx, e: El, name: string) => { const p = center(e.box); c.ui.tapPoint(p.x, p.y, name); };
/** The picker's own-storage row: "On My iPhone", or "On My iPad" (run 53154007658, picker-1-0.txt). */
// With its row highlighted an iPad's reads "• On MyiPad" (run 53164788436, picker-1-1.txt).
const ON_DEVICE = /^\W*on my\s*(iphone|ipad)$/i;
/** A press held long enough opens the picker row's menu instead of the row: on an iPad Simulator the 0.15 s rest did
 *  that (run 53164788436, picker-1-1.png). The first press is the iPhone's; each time a menu is seen the next is other. */
export const menuUp = (words: { text: string }[]) => words.some(w => /get info|remove from sidebar/i.test(w.text));
export const pressAfter = (menus: number): Press => menus === 0 ? 'rest' : (['tap', 'short', 'physical'] as const)[(menus - 1) % 3]!;
const named = (els: El[], words: string[]) => els.find(e => words.includes(e.text) && e.enabled);
/** The real document picker: open it with the app's button, go to On My iPhone, tap the file, see the picker close,
 *  then see in the app's own tree that the app holds the file (`has`). A picker that ignores the tap is closed with its
 *  own Cancel and a new one opened. */
/** Points from the OCR'd file name up to its thumbnail's centre in the Files grid (402×874 points). */
const ICON_ABOVE_NAME = 55;
export function pickInPicker(c: Ctx, open: string, file: string, has: (els: El[]) => unknown, what: string) {
  // The picker is drawn by another process (com.apple.DocumentManagerUICore.Service), so AXe's tree of the app never
  // holds it (gate run 46188281479: the picker was open on Recents, final.png/screen.mp4, while every tree read showed
  // only the Add screen). It is read with OCR on screenshots and tapped by those points.
  let menus = 0;
  const press = (x: number, y: number, name: string) => c.ui.touchPoint(x, y, name, pressAfter(menus));
  /** Closes an open menu with a press on the empty bottom right of the screen, and changes the next press. */
  const closeMenu = () => { const s = c.ui.tree()[0]!.box; menus++; c.log(`picker: a press opened a menu; now pressing '${pressAfter(menus)}'`); press(Math.round(s.x2 * 0.8), Math.round(s.y2 * 0.85), 'picker-menu-close'); };
  for (let k = 1; k <= 3; k++) {
    c.ui.tap(open);
    let picked = false;
    for (let s = 0; s < 12 && !picked; s++) {
      wait(1500);
      const words = screenWords(c, `picker-${k}-${s}`);
      if (menuUp(words)) { closeMenu(); continue; }
      const f = fileLabel(words, file);
      const mine = words.find(w => ON_DEVICE.test(w.text));
      const browse = words.find(w => /^browse$/i.test(w.text));
      // iOS 26's grid selects a file by its thumbnail, which sits above the name OCR reads (gate run 46200479133:
      // nine taps on the name, none taken). Tap the thumbnail first; the name is tried once more below.
      if (f) { press(f.x, Math.max(0, f.y - ICON_ABOVE_NAME), 'picker-file-icon'); picked = true; }
      else if (mine) press(mine.x, mine.y, 'picker-on-my-iphone');
      else if (browse) press(browse.x, browse.y, 'picker-browse');
    }
    // Once a menu has been seen, a press that changed nothing gets a new picker and the next press.
    if (!picked && !(menus && k < 3)) throw new TestError(`${file} is not in Files › On My iPhone (read with OCR, picker-${k}-*.txt)`);
    for (let s = 0; picked && s < 10; s++) {
      wait(1500);
      const words = screenWords(c, `picker-${k}-closed-${s}`);
      if (!pickerOpen(words)) {
        // The picker is in another process, so only the app's own tree proves the file reached the app.
        if (c.ui.waitFor(has, 60_000, what, false)) return;
        throw new TestError(`the system file picker closed after the tap on ${file}, but the app never showed ${what} (picker-${k}-closed-${s}.png)`);
      }
      // A menu on the file means the press picked nothing: close it and start again in a new picker.
      if (menuUp(words)) { closeMenu(); break; }
      const o = words.find(w => /^open$/i.test(w.text)); if (o) press(o.x, o.y, 'picker-open');
    }
    c.log(`picker attempt ${k}: the picker did not take the tap; cancelled`);
    // An iPad's picker has no Cancel: its sidebar closes with an X.
    const cancel = screenWords(c, `picker-${k}-cancel`).find(w => /^(cancel|x)$/i.test(w.text));
    if (cancel) press(cancel.x, cancel.y, 'picker-cancel'); else press(308, 110, 'picker-close');
    wait(2000);
    if (menus) menus++;
  }
  throw new TestError(`the system file picker did not take the tap on ${file} in 3 fresh pickers`);
}
/** Whether the system picker is on screen, read from its own chrome (tab bar, On My iPhone title). Never from the
 *  file's name: the app's Add screen shows the picked file's name once it holds it (gate run 46204111643,
 *  picker-1-closed-0.txt: "gate-smoke-paper.pdf" on the Add screen after the first tap was taken), which read as
 *  "picker still open" and failed a pick that had worked. */
export function pickerOpen(words: { text: string }[]): boolean {
  return words.some(w => ON_DEVICE.test(w.text) || /^(browse|recents|shared)$/i.test(w.text));
}
/** A file's label in the picker, read with OCR. The icon grid wraps a long name under its icon (gate run 46191723448:
 *  "gate-smoke-" on one line and "paper" on the next), so a line is joined with the one straight below it before the
 *  name is matched whole; "gate-smoke-" alone never matches, since two fixture files start that way. */
export function fileLabel(words: { text: string; x: number; y: number }[], file: string) {
  const want = file.toLowerCase();
  for (const w of words) {
    const text = w.text.toLowerCase();
    if (text.startsWith(want)) return w;
    if (!want.startsWith(text) || text.length < 3) continue;
    const below = words.find(b => b !== w && Math.abs(b.x - w.x) <= 40 && b.y > w.y && b.y - w.y <= 30 && (text + b.text.toLowerCase()).startsWith(want));
    if (below) return w;
  }
  return undefined;
}
/** Every line of text on the screen now, with its centre in screen points (OCR on a screenshot; kept in work/). */
export function screenWords(c: Ctx, name: string): { text: string; x: number; y: number }[] {
  const png = join(c.work, `${name}.png`);
  c.sim.screenshot(png);
  const r = run(c.ocr, ['--boxes', png], { timeout: 60_000 });
  writeFileSync(join(c.work, `${name}.txt`), r.out);
  const px = pngSize(png);
  // An iPhone draws 3 pixels to the point, an iPad 2: a fixed 3 put every iPad tap at two thirds of the way.
  const scale = c.sim.screenScale();
  return parseBoxes(r.out, px.w / scale, px.h / scale);
}
/** OCR's "x y w h<TAB>text" lines (fractions from the top-left) to centres in points on a w × h screen. */
export function parseBoxes(out: string, w: number, h: number): { text: string; x: number; y: number }[] {
  return out.split('\n').map(l => /^([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)\t(.+)$/.exec(l)).filter((m): m is RegExpExecArray => !!m)
    .map(m => ({ text: m[5]!.trim(), x: Math.round((+m[1]! + +m[3]! / 2) * w), y: Math.round((+m[2]! + +m[4]! / 2) * h) }));
}
function pngSize(file: string): { w: number; h: number } {
  const b = readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
/** Back up now in the store build: the share sheet opens with the encrypted file, which is read from the app's own
 *  outgoing folder while the sheet is up; the sheet is then closed. */
function shareSheetBackup(c: Ctx): string {
  goTab(c, 'backup');
  const outgoing = join(c.sim.container(), 'Library', 'Caches', 'outgoing');
  rmSync(outgoing, { recursive: true, force: true });
  c.ui.tap('kmp-backUp');
  const f = until(() => existsSync(outgoing) && readdirSync(outgoing).find(n => n.endsWith('.kmp') && statSync(join(outgoing, n)).size > 0), 90_000, 'the backup file under the share sheet');
  let text = ''; until(() => { try { text = readFileSync(join(outgoing, f), 'utf8'); JSON.parse(text); return true; } catch { return false; } }, 30_000, 'the whole backup file');
  for (let k = 0; k < 4; k++) {
    const els = c.ui.tree(), close = named(els, ['Close', 'Cancel']);
    if (close) tapEl(c, close, 'share-close'); else c.ui.tapPoint(20, 120, 'share-outside');
    if (c.ui.waitFor(els2 => !named(els2, ['Close']) && onScreen(els2, 'backup'), 8000, 'the share sheet to close', false)) break;
  }
  c.ui.tap('kmp-tab-home'); c.ui.waitFor(els => onScreen(els, 'home'), 20_000, 'Home after the share sheet (a sheet still up would take the tap)');
  return text;
}

/** Face ID: taps the one-time "allow Face ID" alert if it shows and matches the enrolled face until `done`. */
function faceId(c: Ctx, done: (els: El[]) => boolean, what: string, again?: () => void) {
  let slow = 0, quiet = 0, asked = Date.now();
  for (let end = Date.now() + 60_000; Date.now() < end;) {
    const els = c.ui.tree();
    if (done(els)) return;
    // A tap that drew nothing at all (gate run 46188281479: Face ID switch tapped at its centre, then 80 s with no
    // Face ID sheet, no alert and no LocalAuthentication line in device.log; the switch stayed off on screen) is made
    // again, at most twice. The switch must still turn on through a matched face.
    if (again && quiet < 2 && Date.now() - asked > 15_000 && !c.sim.faceAsked(Math.ceil((Date.now() - asked) / 1000) + 2)) {
      quiet++; c.log(`${what}: no Face ID request reached the system in 15 s; tapping again (${quiet})`); again(); asked = Date.now(); end = Date.now() + 60_000; continue;
    }
    const err = byId(els, 'kmp-error') && c.ui.text('kmp-error');
    // A Face ID sheet the Simulator drew too late is retried (at most twice); any other error is the app's answer.
    if (err && again && slow < 2 && c.sim.faceSheetTimedOut(90)) { slow++; c.log(`${what}: the Face ID sheet timed out on the Simulator; asking again (${slow})`); again(); end = Date.now() + 60_000; continue; }
    if (err) throw new AppFail(`${what}: "${err}"`);
    const ok = named(els, ['OK', 'Allow']); if (ok) { tapEl(c, ok, 'faceid-allow'); continue; }
    c.sim.face(true); wait(2500);
  }
  throw new TestError(`waited 60 s for ${what}`);
}
/** The lock screen opens Face ID by itself when it is on; the reset path needs it cancelled (no face is matched). */
function cancelFaceId(c: Ctx) {
  // The Face ID sheet has no button until a face fails; a failed face (nomatch) brings Try Again and Cancel.
  for (let k = 0; k < 5; k++) {
    wait(2000);
    const cancel = named(c.ui.tree(), ['Cancel']);
    if (cancel) { tapEl(c, cancel, 'faceid-cancel'); c.ui.waitFor(e2 => !named(e2, ['Cancel']), 10_000, 'Face ID to close'); return; }
    // The sheet is drawn by the system, so its Cancel may be on screen but not in the app's tree: read it with OCR.
    const seen = screenWords(c, `faceid-${k}`).find(w => /^cancel$/i.test(w.text));
    if (seen) { c.ui.touchPoint(seen.x, seen.y, 'faceid-cancel'); c.ui.waitFor(e2 => onScreen(e2, 'lock'), 10_000, 'Face ID to close'); return; }
    c.sim.face(false);
  }
  c.log('no Face ID prompt to cancel on the lock screen');
}

const OLD_FIXTURE_DIR = join(__dirname, 'fixtures', 'old-b0531f3');
function ensureCurFixture(work: string): Fixture {
  const dir = join(work, '..', '..', '..', 'fixture');
  const manifestPath = join(dir, 'manifest.json');
  if (!existsSync(manifestPath)) {
    const r = run('npx', ['tsx', join(__dirname, 'vault-fixture.ts'), dir], { timeout: 120_000 });
    if (r.status !== 0 || !existsSync(manifestPath)) throw new TestError(`vault-fixture failed: ${(r.err || r.out).slice(0, 200)}`);
  }
  return { dir, m: JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest };
}

/** Shared-harness adapter: a KeepMyProof check as a @seq23/device-gate check. The iPad walk (ipad/checks.ts) uses it too. */
export const adapt = (fn: (c: Ctx) => string, min = 1): SharedCheck => ({
  min,
  run: (shared: SharedCtx) => {
    const kmpSim = new Sim(shared.sim.udid, shared.log);
    const kmpUi = new Ui(kmpSim, join(shared.work, 'flows'), shared.log);
    const old: Fixture = { dir: OLD_FIXTURE_DIR, m: JSON.parse(readFileSync(join(OLD_FIXTURE_DIR, 'manifest.json'), 'utf8')) as Manifest };
    const cur = ensureCurFixture(shared.work);
    const kmpCtx: Ctx = {
      sim: kmpSim,
      ui: kmpUi,
      gateApp: shared.gateApp,
      storeApp: shared.storeApp,
      work: shared.work,
      cur,
      old,
      log: shared.log,
      ocr: shared.ocr,
      misses: shared.misses,
      shared,
    };
    const out = fn(kmpCtx);
    shared.ui.steps += kmpUi.steps;
    // A check given a real floor is held to the fingers it used; the others (some only read files) keep a floor of 1.
    if (min === 1) shared.ui.steps = Math.max(shared.ui.steps, 1);
    return out;
  },
});
export const CHECKS: Record<string, SharedCheck> = Object.fromEntries(Object.entries(RAW_CHECKS).map(([name, fn]) => [name, adapt(fn)]));
