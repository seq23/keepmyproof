// The device gate's own logic (scripts/device-gate/ui.ts, checks.ts, gate.ts): a tap is made only where it reaches its
// target, Home's count is read only from the line the app writes, and a check's tries add up to pass only when the app
// never did the wrong thing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLIND, byId, clear, elements, keyboard, pressArgs, Ui, type AxNode, type El } from '../scripts/device-gate/ui';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileLabel, menuUp, parseBoxes, parseCount, pickerOpen, pickInPicker, pressAfter, ratingSheet, screenWords } from '../scripts/device-gate/checks';
import { Sim } from '../scripts/device-gate/sim';
import { ocrLines } from '@seq23/device-gate';
import { attempt, caught, decide, type Attempt } from '@seq23/device-gate';
import { copy } from '../src/strings';

// AXe's describe-ui shape: frames in points, the testID as AXUniqueId.
const frame = (b: string) => { const [x1, y1, x2, y2] = b.match(/-?\d+/g)!.map(Number) as [number, number, number, number]; return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 }; };
const el = (id: string, bounds: string, more: Partial<AxNode> = {}): AxNode => ({ AXUniqueId: id, frame: frame(bounds), ...more });
// A phone 402 x 874 pt: the scroll view from y 60 to 772, the tab bar 782-830 (gate run 46163383574, group B).
const screen = (...kids: AxNode[]): AxNode => ({ type: 'Application', frame: frame('[0,0][402,874]'), children: [el('kmp-screen-settings', '[0,60][402,772]'), ...kids] });
const tabs = el('kmp-tabs', '[10,782][392,830]');

test('AXe\'s tree: ids, words, values and the keyboard are read; zero-size elements are dropped', () => {
  const els = elements([screen(el('kmp-passcode', '[16,300][386,348]', { type: 'SecureTextField', AXValue: '••••••' }),
    { type: 'Keyboard', frame: frame('[0,539][402,874]') }, el('kmp-gone', '[0,0][0,0]'),
    el('kmp-tick', '[16,400][386,440]', { AXLabel: 'Bank statement', AXValue: '1' }))]);
  assert.equal(els.find(e => e.id === 'kmp-passcode')?.value, '••••••');
  assert.equal(keyboard(els)?.y1, 539);
  assert.equal(els.some(e => e.id === 'kmp-gone'), false);
  const tick = els.find(e => e.id === 'kmp-tick'); assert.equal(tick?.text, 'Bank statement'); assert.equal(tick?.checked, true);
});

test('a target in plain view is tapped at its centre', () => {
  assert.deepEqual(clear(elements(screen(tabs, el('kmp-lockNow', '[16,300][386,348]'))), 'kmp-lockNow'), { ok: true, x: 201, y: 324 });
});

test('a row under the tab bar is not clear (gate run 46112815437: the Restore link at y 793-841 pressed the Backup tab)', () => {
  const r = clear(elements(screen(tabs, el('kmp-restore', '[16,793][386,841]'))), 'kmp-restore');
  assert.equal(r.ok, false); assert.equal(!r.ok && r.why, 'tabs');
  // A switch scrolled behind the bar lies inside the bar's box but is page content, not the bar (gate run 46181196558, group B).
  const page = (...kids: AxNode[]): AxNode => ({ type: 'Application', frame: frame('[0,0][402,874]'), children: [{ ...el('kmp-screen-settings', '[0,60][402,772]'), children: kids }, tabs, el('kmp-tab-backup', '[140,786][262,826]')] });
  const behind = clear(elements(page(el('kmp-biometrics', '[33,786][89,818]'))), 'kmp-biometrics');
  assert.equal(behind.ok, false); assert.equal(!behind.ok && behind.why, 'tabs');
  // The tab itself is the bar's, nested under it or listed beside it as AXe really does (gate run 46183295834): clear.
  assert.equal(clear(elements(screen({ ...tabs, children: [el('kmp-tab-backup', '[140,786][262,826]')] })), 'kmp-tab-backup').ok, true);
  assert.equal(clear(elements(page()), 'kmp-tab-backup').ok, true);
});

test('a field under the Save bar or the keyboard is not clear; the Save button inside the bar is', () => {
  const footer = { ...el('kmp-footer', '[16,459][386,527]'), children: [el('kmp-save', '[16,469][386,517]')] };
  const kb = el('inputView', '[0,539][402,874]');
  const els = elements(screen(footer, kb, el('kmp-name', '[17,507][385,553]'), el('kmp-pick', '[16,200][386,248]')));
  assert.equal(keyboard(els)?.y1, 539);
  const name = clear(els, 'kmp-name'); assert.equal(!name.ok && name.why, 'footer');
  assert.deepEqual(clear(els, 'kmp-save'), { ok: true, x: 201, y: 493 });
  assert.equal(clear(els, 'kmp-pick').ok, true);
  const under = clear(elements(screen(kb, el('kmp-unlock', '[16,600][386,648]'))), 'kmp-unlock');
  assert.equal(!under.ok && under.why, 'keyboard');
  // Its centre clear but its bottom under the keyboard top: scrolled, not tapped half under.
  const edge = clear(elements(screen(kb, el('kmp-unlock', '[16,500][386,560]'))), 'kmp-unlock');
  assert.equal(edge.ok, false);
});

test('a target off the scroll view is scrolled to, and a missing one is never tapped', () => {
  const below = clear(elements(screen(el('kmp-lockNow', '[16,900][386,948]'))), 'kmp-lockNow');
  assert.equal(!below.ok && below.why, 'below');
  const above = clear(elements(screen(el('kmp-lockNow', '[16,10][386,58]'))), 'kmp-lockNow');
  assert.equal(!above.ok && above.why, 'above');
  assert.deepEqual(clear(elements(screen()), 'kmp-lockNow'), { ok: false, why: 'missing' });
});

test('Home\'s count is read only from the line the app writes', () => {
  const t = copy('en');
  assert.equal(parseCount(t('homeIntro', { n: 4 })), 4);
  assert.equal(parseCount(t('plusCount', { n: 34 })), 34);
  assert.equal(parseCount('Free plan: 4 of 25 items used'), null, 'a changed line is not guessed at');
  assert.equal(parseCount(t('homeIntro', { n: 'x' })), null);
});

const A = (result: Attempt['result'], why: string = result): Attempt => ({ result, why });
test('a check\'s tries: pass only with no app failure; a failure twice is a suspected app bug; not-run is never a pass', () => {
  assert.deepEqual(decide([A('pass', 'ok')]), { result: 'pass', why: 'ok' });
  assert.equal(decide([A('not-run'), A('pass')]).result, 'pass', 'a harness problem before a pass is not the app');
  assert.equal(decide([A('fail')]).result, 'again');
  const twice = decide([A('fail', 'count 3'), A('fail', 'count 3')]);
  assert.equal(twice.result, 'fail'); assert.match(twice.why, /^SUSPECTED APP BUG: failed twice the same way/);
  assert.match(decide([A('fail', 'a'), A('fail', 'b')]).why, /failed twice on a clean state: a \| b/);
  const unstable = decide([A('fail', 'count 3'), A('pass')]);
  assert.equal(unstable.result, 'fail'); assert.match(unstable.why, /unstable/);
  assert.equal(decide([A('not-run'), A('not-run')]).result, 'again');
  assert.equal(decide([A('not-run'), A('not-run'), A('not-run')]).result, 'not-run');
  assert.equal(decide([A('fail'), A('not-run'), A('not-run')]).result, 'fail');
  assert.equal(decide([]).result, 'again');
});

test('a crash report of the app during a try is found and read as one line; an older one or another app\'s is not', async () => {
  const { mkdtempSync, writeFileSync: w, utimesSync } = await import('node:fs');
  const { join: j } = await import('node:path'); const { tmpdir } = await import('node:os');
  const { crashReports, crashSummary } = await import('../node_modules/@seq23/device-gate/src/gate');
  const d = mkdtempSync(j(tmpdir(), 'crash-')), now = Date.now();
  const body = { exception: { type: 'EXC_CRASH', signal: 'SIGABRT' }, faultingThread: 0, threads: [{ frames: [{ symbol: 'abort' }, { symbol: 'RCTFatal' }] }] };
  w(j(d, 'KeepMyProof-2026-11-28-194100.ips'), `{"app_name":"KeepMyProof"}\n${JSON.stringify(body)}`);
  w(j(d, 'Safari-2026-11-28-194100.ips'), '{}\n{}');
  w(j(d, 'KeepMyProof-2026-11-27-100000.ips'), '{}\n{}'); utimesSync(j(d, 'KeepMyProof-2026-11-27-100000.ips'), new Date(now - 86_400_000), new Date(now - 86_400_000));
  const found = crashReports(now, 'KeepMyProof', d);
  assert.deepEqual(found.map(f => f.split('/').pop()), ['KeepMyProof-2026-11-28-194100.ips']);
  assert.equal(crashSummary(found[0]!), 'EXC_CRASH | SIGABRT | abort < RCTFatal');
  assert.deepEqual(crashReports(now, 'KeepMyProof', j(d, 'none')), []);
});

test('the file picker is read with OCR: a box from the top-left becomes its centre in points', () => {
  // OCR of the picker in gate run 46188281479 (store-build-smoke try 1): "Browse" in the picker's bottom bar.
  const words = parseBoxes('0.4132 0.1164 0.1736 0.0219\tRecents\n0.6667 0.9509 0.1000 0.0123\tBrowse\nnoise line', 402, 874);
  assert.deepEqual(words.map(w => w.text), ['Recents', 'Browse']);
  assert.deepEqual(words[1], { text: 'Browse', x: 288, y: 836 });
});

test('a file name the picker wraps under its icon is found by joining it with the line below, never by its first half alone', () => {
  // OCR of the picker in gate run 46191723448 (store-build-smoke try 1, picker-1-1.txt): the name wraps after "gate-smoke-".
  const words = parseBoxes('0.0883 0.2921 0.1136 0.0031\tinvented cale babe\n0.0631 0.3561 0.2271 0.0160\tgate-smoke-\n0.1262 0.3808 0.1009 0.0131\tpaper\n0.1041 0.4214 0.1420 0.0146\t419 bytes', 402, 874);
  assert.equal(fileLabel(words, 'gate-smoke-paper')?.text, 'gate-smoke-');
  assert.equal(fileLabel(words, 'gate-smoke-backup'), undefined);
  assert.equal(fileLabel(parseBoxes('0.1 0.3 0.4 0.02\tgate-smoke-backup.kmpbackup', 402, 874), 'gate-smoke-backup')?.text, 'gate-smoke-backup.kmpbackup');
});

test('the picker is open only while its own chrome is on screen; the picked file\'s name on the Add screen means it closed', () => {
  // OCR from gate run 46204111643 (store-build-smoke try 3): the picker on On My iPhone (picker-1-2.txt), and the Add
  // screen after the first tap was taken (picker-1-closed-0.txt), which shows the file's name twice.
  const picker = parseBoxes('0.3626 0.1159 0.2747 0.0225\tOn My iPhone\n0.0631 0.3561 0.2271 0.0160\tgate-smoke-\n0.1262 0.3808 0.1009 0.0131\tpaper\n0.2362 0.9498 0.0985 0.0117\tRecents\n0.6688 0.9520 0.0915 0.0087\tBrowse', 402, 874);
  const added = parseBoxes('0.4069 0.4084 0.1388 0.0291\tFile\n0.3596 0.4782 0.2776 0.0176\tChoose a file ›\n0.0694 0.5494 0.3912 0.0189\tgate-smoke-paper.pdf\n0.0726 0.5843 0.6215 0.0175\tKept exactly as it is. Nothing is uploaded.\n0.0441 0.6394 0.1168 0.0118\tName it\n0.0694 0.6817 0.3912 0.0189\tgate-smoke-paper.pdf', 402, 874);
  assert.equal(pickerOpen(picker), true);
  assert.equal(pickerOpen(parseBoxes('0.2364 0.9502 0.0982 0.0110\tRecents\n0.4573 0.9504 0.0854 0.0106\tShared', 402, 874)), true);
  assert.ok(fileLabel(added, 'gate-smoke-paper'), 'the Add screen does show the name, so the name cannot decide');
  assert.equal(pickerOpen(added), false);
  assert.equal(pickerOpen([]), false);
});

test('a screen AXe reads as empty is said at once as AXe gone blind, so the gate reboots; a drawn screen waits its time', () => {
  const was = Ui.blankMs; Ui.blankMs = 300;
  try {
    const blind = Object.create(Ui.prototype) as Ui; blind.tree = () => [];
    assert.throws(() => blind.waitFor(() => false, 5_000, 'the lock screen'), (e: Error) => e.message.startsWith(BLIND));
    const drawn = Object.create(Ui.prototype) as Ui; drawn.tree = () => elements(screen(tabs));
    assert.throws(() => drawn.waitFor(() => false, 600, 'the lock screen'), (e: Error) => e.message === 'waited 1 s for the lock screen');
  } finally { Ui.blankMs = was; }
});

test('the app\'s answer is taken only when two reads agree: a read torn while "Working…" gives way to the answer is read again (gate run 46231925125 B)', () => {
  const notice = (words: string) => elements(screen(tabs, el('kmp-notice', '[16,90][386,120]', { AXLabel: words })));
  const feed = (reads: El[][]) => { const ui = Object.create(Ui.prototype) as Ui; const seen: string[] = []; let k = 0;
    ui.tree = () => reads[Math.min(k++, reads.length - 1)]!; (ui as unknown as { log: (s: string) => void }).log = s => seen.push(s); return { ui, seen, reads: () => k }; };
  const pick = (els: El[]) => byId(els, 'kmp-notice')?.text;
  const torn = feed([notice('Working…'), notice('✓ Backup checked.'), notice('✓ Backup checked.')]);
  assert.equal(torn.ui.settled(pick, 10_000, 'the check'), '✓ Backup checked.');
  assert.match(torn.seen.join('\n'), /read "Working…", then "✓ Backup checked."/);
  const was = Ui.blankMs; Ui.blankMs = 300;
  try {
    const flapping = feed(Array.from({ length: 6 }, (_, i) => notice(i % 2 ? 'A' : 'B')));
    assert.throws(() => flapping.ui.settled(pick, 1_500, 'the check'), (e: Error) => e.message === 'waited 2 s for the check');
  } finally { Ui.blankMs = was; }
  const text = feed([notice('Working…'), notice('✓ Backup checked.'), notice('✓ Backup checked.')]);
  assert.equal(text.ui.text('kmp-notice'), '✓ Backup checked.');
  const gone = feed([elements(screen(tabs)), elements(screen(tabs))]);
  assert.equal(gone.ui.text('kmp-notice'), undefined);
});

test('a check walks past a miss and fails once at its end with every miss; a miss then a harness error is still a fail (her rule 28 Nov 2026)', async () => {
  const { AppFail, TestError } = await import('../scripts/device-gate/sim');
  const two = ['the backup file is not the whole vault: 0 items titled "Gate invented lease"', 'the backup file is not the whole vault: 0 items titled "Gate invented photo"'];
  const walked = (misses: string[], end: () => string) => attempt(() => { misses.push(...two); return end(); }, misses);
  const a = walked([], () => 'walked to the end');
  assert.equal(a.result, 'fail'); assert.match(a.why, /^2 misses: .*lease.* · .*photo/);
  const b = walked([], () => { throw new TestError('waited 20 s for the lock screen'); });
  assert.equal(b.result, 'fail'); assert.match(b.why, /lease.*photo.*; then test error: waited 20 s/);
  const c = walked([], () => { throw new AppFail('passcode 246802 did not open the vault'); });
  assert.equal(c.result, 'fail'); assert.match(c.why, /photo"; then passcode 246802/);
  assert.deepEqual(attempt(() => 'clean', []), { result: 'pass', why: 'clean' });
  assert.equal(attempt(() => { throw new TestError('AXe blind'); }, []).result, 'not-run');
  // The mutation proof: a fail counts only when its why names every break the patch lists.
  assert.equal(caught([a], ['items titled "Gate invented lease"', 'items titled "Gate invented photo"']), true);
  assert.equal(caught([{ result: 'fail', why: '1 miss: 0 items titled "Gate invented lease"' }], ['Gate invented lease', 'Gate invented photo']), false);
  assert.equal(caught([{ result: 'not-run', why: 'x' }], []), false);
});

// OCR (src/ocr.swift --boxes) of gate run 48425493271's store-build-smoke try-1 final.png: iOS's rating sheet over the
// folder after the save, which took six taps on Back.
const RATING_OCR = [
  '0.3407 0.1090 0.3123 0.0161\t< Back to Home',
  '0.0379 0.2121 0.7855 0.0161\tStart with whatever you have. Every line is optional.',
  '0.1767 0.4752 0.4700 0.0206\tEnjoying KeepMyProof?',
  '0.1735 0.5072 0.6309 0.0175\tTap a star to rate it on the App Store.',
  '0.4163 0.6377 0.1675 0.0167\tNot Now',
  '0.3274 0.7342 0.3390 0.0248\t+ Add something',
].join('\n');

test('iOS\'s rating sheet is found by its title and its Not Now, and its Not Now is tapped where OCR read it', () => {
  const lines = ocrLines(RATING_OCR, 402, 874);
  const nn = ratingSheet(lines);
  assert.ok(nn, 'the sheet on the failing run\'s screen is seen');
  assert.equal(nn.text, 'Not Now');
  // The tap lands inside the Not Now button of the 402 x 874 pt screen (button centre ~201,564).
  assert.ok(Math.abs(nn.x + nn.w / 2 - 201) < 10 && Math.abs(nn.y + nn.h / 2 - 564) < 15, `tap at ${nn.x + nn.w / 2},${nn.y + nn.h / 2}`);
  // The app's own Plus screen says "Not now" with no sheet title: never read as the sheet.
  assert.equal(ratingSheet(ocrLines('0.4 0.9 0.2 0.02\tNot now\n0.4 0.95 0.2 0.02\tNot Now', 402, 874)), undefined);
  // The folder with the sheet gone: nothing to close.
  assert.equal(ratingSheet(ocrLines(RATING_OCR.split('\n').filter(l => !/Enjoying|Tap a star|Not Now/.test(l)).join('\n'), 402, 874)), undefined);
});

test('on an iPad the picker is seen and a tap lands at its own 2 pixels to the point', () => {
  // The picker's sidebar as OCR read it on an iPad Air 11-inch (run 53154007658, picker-1-0.txt).
  assert.equal(pickerOpen([{ text: 'On My iPad' }]), true);
  const dir = mkdtempSync(join(tmpdir(), 'kmp-scale-'));
  const ocr = join(dir, 'ocr');
  writeFileSync(ocr, "#!/bin/sh\nprintf '0.4000 0.5000 0.2000 0.0000\\tCancel\\n'\n"); chmodSync(ocr, 0o755);
  const png = Buffer.alloc(24); png.writeUInt32BE(1640, 16); png.writeUInt32BE(2360, 20);
  const sim = { screenshot: (f: string) => writeFileSync(f, png), screenScale: () => 2 };
  assert.deepEqual(screenWords({ work: dir, ocr, sim } as never, 'shot'), [{ text: 'Cancel', x: 410, y: 590 }]);
});

test('an iPad\'s Touch ID gets a finger, and an unread screen scale is never a guess', () => {
  const calls: string[] = [];
  const sim = new Sim('udid');
  let scale = '2.000000\n';
  sim.simctl = (args: string[]) => { calls.push(args.join(' ')); return { status: 0, out: scale, err: '' }; };
  sim.face(true);
  assert.ok(calls.includes('spawn udid notifyutil -p com.apple.BiometricKit_Sim.fingerTouch.match'), calls.join('\n'));
  assert.ok(calls.includes('spawn udid notifyutil -p com.apple.BiometricKit_Sim.pearl.match'), calls.join('\n'));
  assert.equal(sim.screenScale(), 2);
  scale = '\n';
  assert.throws(() => sim.screenScale(), /no screen scale/);
});

// The iPad picker as OCR read it after a press that was held too long (run 53164788436, picker-1-1.txt): the row's menu
// is up and the row reads "• On MyiPad". Only a press other than the 0.15 s rest is taken as a press.
test('a picker press read as a long press: the menu is closed and the next press is a different one', () => {
  const menu = ['• On MyiPad', 'Get Info', 'XRemove from Sidebar'];
  assert.equal(menuUp(menu.map(text => ({ text }))), true);
  assert.equal(menuUp([{ text: 'On My iPad' }]), false);
  assert.equal(pickerOpen([{ text: '• On MyiPad' }]), true);
  const dir = mkdtempSync(join(tmpdir(), 'kmp-menu-'));
  const screen = join(dir, 'screen');
  const ocr = join(dir, 'ocr');
  writeFileSync(ocr, `#!/bin/sh\ncat ${screen}\n`); chmodSync(ocr, 0o755);
  const line = (text: string, x: number, y: number) => `${x} ${y} 0.0000 0.0000\t${text}\n`;
  const show = (state: string) => writeFileSync(screen, state === 'menu' ? line('Get Info', 0.1, 0.3)
    : state === 'sidebar' ? line('On My iPad', 0.15, 0.27)
    : state === 'folder' ? line('On My iPad', 0.15, 0.27) + line('gate-smoke-paper', 0.5, 0.2)
    : line('Add', 0.5, 0.1));
  const png = Buffer.alloc(24); png.writeUInt32BE(1640, 16); png.writeUInt32BE(2360, 20);
  let state = 'sidebar', ignored = ''; const presses: string[] = [];
  const ui = {
    tap: () => { state = 'sidebar'; show(state); },
    tree: () => [{ box: { x1: 0, y1: 0, x2: 820, y2: 1180 } }],
    touchPoint: (_x: number, _y: number, name: string, how: string) => {
      presses.push(`${name}:${how}`);
      if (name === 'picker-menu-close') state = 'sidebar';
      else if (how === 'rest') state = 'menu';
      else if (how === ignored) return;
      else if (name === 'picker-on-my-iphone') state = 'folder';
      else if (name === 'picker-file-icon') state = 'app';
      show(state);
    },
    waitFor: () => true,
  };
  const sim = { screenshot: (f: string) => writeFileSync(f, png), screenScale: () => 2 };
  const pick = () => pickInPicker({ work: dir, ocr, sim, ui, log: () => {} } as never, 'kmp-pick', 'gate-smoke-paper', () => true, 'the paper');
  pick();
  assert.deepEqual(presses, ['picker-on-my-iphone:rest', 'picker-menu-close:tap', 'picker-on-my-iphone:tap', 'picker-file-icon:tap']);
  // Where the plain tap is ignored, the next picker presses another way.
  ignored = 'tap'; presses.length = 0;
  pick();
  assert.equal(presses.at(-1), 'picker-file-icon:short', presses.join(' '));
});

test('each way of pressing is its own AXe command, and the iPhone press is unchanged', () => {
  assert.deepEqual(pressArgs(1, 2, 'rest'), ['touch', '-x', '1', '-y', '2', '--down', '--up', '--delay', '0.15']);
  assert.deepEqual(pressArgs(1, 2, 'short'), ['touch', '-x', '1', '-y', '2', '--down', '--up', '--delay', '0.05']);
  assert.deepEqual(pressArgs(1, 2, 'physical'), ['tap', '-x', '1', '-y', '2', '--tap-style', 'physical']);
  assert.deepEqual(pressArgs(1, 2, 'tap'), ['tap', '-x', '1', '-y', '2']);
  assert.deepEqual([0, 1, 2, 3, 4].map(pressAfter), ['rest', 'tap', 'short', 'physical', 'tap']);
});
