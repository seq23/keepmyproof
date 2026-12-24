// Her yes of 27 Nov 2026: the store purchase-and-restore check is met by her own TestFlight sandbox Buy + Restore on a
// real iPhone. So a TestFlight upload (the EAS store build, stage 'upload') may go with that one check pending, and
// Submit for Review (stage 'submit', `npm run submit-gate -- <build>`) is refused until it is recorded on that build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stops, DEVICE_CHECKS, SIMULATOR_CHECKS, PURCHASE_CHECK, knownHere } from '../scripts/release-gate.mjs';
import { record, recordPurchase, recordWaiver } from '../scripts/device-gate/record.mjs';

const now = Date.parse('2026-11-28T12:00:00Z');
// A copy of the repo for a real-path test. Each is about 145 MB and filled the Mac's disk (24 Dec 2026), so the test
// that made it removes it when it ends, pass or fail.
const copies: string[] = [];
function repoCopy(t: { after: (fn: () => void) => void }, prefix: string) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  copies.push(dir);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const p of ['scripts', 'site', 'src', 'store', 'release', 'app.config.ts', 'eas.json', 'package.json']) cpSync(p, join(dir, p), { recursive: true });
  return dir;
}
const result = (over: Record<string, string> = {}) => ({ device: 'iPhone 17 Simulator, iOS-26-5', commit: 'abc',
  checks: Object.fromEntries([...DEVICE_CHECKS, 'store-build-smoke'].map(c => [c, { result: over[c] ?? (c === PURCHASE_CHECK ? 'testflight' : 'pass'), evidence: 'e' }])) });
const simRecord = (version = '1.0') => record(result(), { run: 'r', version });
// The real-path test copies the real app.config.ts, so its record names the version that file ships.
const shipping = /version: '([^']+)'/.exec(readFileSync('app.config.ts', 'utf8'))?.[1] ?? 'APP_VERSION_UNREAD';
const bought = (o: Record<string, unknown> = {}) => recordPurchase(simRecord(), { build: '8', date: '2026-11-28', by: 'owner', restored: true, version: '1.0', now, ...o });
const base = (device: unknown) => ({ env: { EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY: 'appl_x', EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY: 'goog_x' }, version: '1.0', now,
  readJson: (p: string) => p.includes('device') ? device : p.includes('price') ? { checkedOn: '2026-11-27', incumbentLifetimeUSD: 39.99 } : null,
  probe: async () => 200, supportEmail: 'support@keepmyproof.com', mx: async () => 1 });
const codes = async (device: unknown, o: Record<string, unknown> = {}) => (await stops({ ...base(device), ...o })).map(s => s.code);

test('a Simulator record without the purchase: the TestFlight upload is clear, submitting is refused', async () => {
  const sim = simRecord();
  assert.equal(sim.checks[PURCHASE_CHECK], false);
  assert.equal(SIMULATOR_CHECKS.length, DEVICE_CHECKS.length - 1);
  assert.deepEqual(await codes(sim, { stage: 'upload' }), []);
  assert.deepEqual(await codes(sim, { stage: 'submit', build: '8' }), ['TESTFLIGHT_PURCHASE_UNRECORDED']);
  // The default stage is the strict one: a caller that names no stage is judged as a submission.
  assert.deepEqual(await codes(sim, { build: '8' }), ['TESTFLIGHT_PURCHASE_UNRECORDED']);
});

test('the upload still needs every Simulator check: one missing stops it', async () => {
  for (const c of SIMULATOR_CHECKS) {
    const sim = simRecord(); sim.checks[c] = false;
    assert.deepEqual(await codes(sim, { stage: 'upload' }), ['DEVICE_RELEASE_GATE_PENDING'], c);
  }
  assert.deepEqual(await codes(null, { stage: 'upload' }), ['DEVICE_RELEASE_GATE_PENDING']);
  assert.deepEqual(await codes(simRecord(), { stage: 'upload', version: '1.1' }), ['DEVICE_RELEASE_GATE_PENDING']);
  await assert.rejects(() => stops({ ...base(simRecord()), stage: 'tester' }), /UNKNOWN_STAGE/);
});

test('submitting clears only with her Buy + Restore recorded on the very build submitted', async () => {
  assert.deepEqual(await codes(bought(), { build: '8' }), []);
  assert.deepEqual(await codes(bought(), { build: '9' }), ['TESTFLIGHT_PURCHASE_UNRECORDED'], 'a purchase on build 8 does not clear build 9');
  assert.deepEqual(await codes(bought(), {}), ['TESTFLIGHT_PURCHASE_UNRECORDED'], 'no build named is never clear');
  // A forged record: purchase block present but the check not marked, or the check marked with no purchase block.
  const unmarked = bought(); unmarked.checks[PURCHASE_CHECK] = false;
  assert.deepEqual(await codes(unmarked, { build: '8' }), ['TESTFLIGHT_PURCHASE_UNRECORDED']);
  const noBlock = { ...simRecord() } as Record<string, any>; noBlock.checks[PURCHASE_CHECK] = true;
  assert.deepEqual(await codes(noBlock, { build: '8' }), ['TESTFLIGHT_PURCHASE_UNRECORDED']);
  for (const [k, v] of [['restored', false], ['tappedBy', ' '], ['date', '28 Nov'], ['date', '2026-12-05'], ['build', '0']] as const) {
    const bad = bought(); (bad.purchase as Record<string, unknown>)[k] = v;
    assert.deepEqual(await codes(bad, { build: '8' }), ['TESTFLIGHT_PURCHASE_UNRECORDED'], `${k}=${v}`);
  }
  // A purchase never covers a missing Simulator check.
  const gap = bought(); gap.checks['wrong-phrase-changes-nothing'] = false;
  assert.deepEqual(await codes(gap, { build: '8' }), ['DEVICE_RELEASE_GATE_PENDING']);
});

test('the recorder refuses a purchase that is not whole, or one with no Simulator record under it', () => {
  assert.equal(bought().checks[PURCHASE_CHECK], true);
  assert.equal(bought().purchase.build, '8');
  for (const o of [{ restored: false }, { by: '' }, { date: '' }, { date: '2026-12-31' }, { build: undefined }, { build: 'eight' }])
    assert.throws(() => bought(o), /PURCHASE_NOT_RECORDED/, JSON.stringify(o));
  assert.throws(() => recordPurchase(null, { build: '8', date: '2026-11-28', by: 'owner', restored: true, version: '1.0', now }), /SIMULATOR_GATE_NOT_RECORDED/);
  assert.throws(() => recordPurchase(simRecord(), { build: '8', date: '2026-11-28', by: 'owner', restored: true, version: '1.1', now }), /SIMULATOR_GATE_NOT_RECORDED/);
  const half = simRecord(); half.checks['full-disk-changes-nothing'] = false;
  assert.throws(() => recordPurchase(half, { build: '8', date: '2026-11-28', by: 'owner', restored: true, version: '1.0', now }), /SIMULATOR_GATE_NOT_RECORDED/);
  // A Simulator run that "passed" the purchase check is never taken as her purchase.
  assert.equal(record(result({ [PURCHASE_CHECK]: 'pass' }), { run: 'r', version: '1.0' }).checks[PURCHASE_CHECK], false);
});

test('the upload stage neither raises nor clears the purchase stop on Open Loops; the daily report does', () => {
  assert.ok(!knownHere(true, 'upload').includes('TESTFLIGHT_PURCHASE_UNRECORDED'));
  assert.ok(knownHere(false, 'submit').includes('TESTFLIGHT_PURCHASE_UNRECORDED'));
  assert.ok(knownHere(true, 'upload').includes('DEVICE_RELEASE_GATE_PENDING'));
});

// The real commands, on a copy of the repo's files with a Simulator-only record: the EAS hook on the testflight
// profile does not stop on the purchase, and `npm run submit-gate` does.
test('real path: the EAS TestFlight hook passes the purchase by; submit-gate refuses it, then clears on the right build', (t) => {
  const dir = repoCopy(t, 'kmp-gate-');
  writeFileSync(join(dir, 'release/device-gate.json'), JSON.stringify(simRecord(shipping)));
  const env = { ...process.env, EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY: 'appl_x', EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY: 'goog_x', BOSS_OPEN_LOOPS_TOKEN: '' } as NodeJS.ProcessEnv;
  delete env.EXPO_PUBLIC_KMP_PREVIEW;
  const run = (args: string[], extra: Record<string, string> = {}) => { const r = spawnSync(process.execPath, ['scripts/release-gate.mjs', ...args], { cwd: dir, env: { ...env, ...extra }, encoding: 'utf8', timeout: 90_000 }); return { code: r.status, out: r.stdout + r.stderr }; };
  const upload = run(['--if-store-build'], { EAS_BUILD_PROFILE: 'testflight', EAS_BUILD_PLATFORM: 'ios' });
  assert.match(upload.out, /full gate for the testflight ios store build/);
  assert.doesNotMatch(upload.out, /TESTFLIGHT_PURCHASE_UNRECORDED|DEVICE_RELEASE_GATE_PENDING/, upload.out);
  const submit = run(['--submit', '8']);
  assert.equal(submit.code, 2, submit.out); assert.match(submit.out, /NAMED STOP \[TESTFLIGHT_PURCHASE_UNRECORDED\]/);
  const unnamed = run(['--submit']);
  assert.notEqual(unnamed.code, 0); assert.match(unnamed.out, /SUBMIT_BUILD_UNNAMED/);
  writeFileSync(join(dir, 'release/device-gate.json'), JSON.stringify(recordPurchase(simRecord(shipping), { build: '8', date: '2026-11-28', by: 'owner', restored: true, version: shipping })));
  const after = run(['--submit', '8']);
  assert.doesNotMatch(after.out, /TESTFLIGHT_PURCHASE_UNRECORDED|DEVICE_RELEASE_GATE_PENDING/, after.out);
  assert.match(run(['--submit', '9']).out, /NAMED STOP \[TESTFLIGHT_PURCHASE_UNRECORDED\][^\n]*build 8, not build 9/);
  assert.equal(JSON.parse(readFileSync(join(dir, 'release/device-gate.json'), 'utf8')).purchase.build, '8');
});

// Her owner waiver (29 Nov 2026, "Yes, submit now"): the purchase check is waived for ONE named build only.
const waived = (o: Record<string, unknown> = {}) => recordWaiver(simRecord(), { build: '14', by: 'Yes, submit now', date: '2026-11-29', version: '1.0', now: Date.parse('2026-11-29T12:00:00Z'), ...o });
test('an owner waiver lets only its own build past the purchase check, and never marks the check passed', async () => {
  const w = waived();
  assert.equal(w.checks[PURCHASE_CHECK], false);
  assert.equal(w.ownerWaiver.build, '14');
  assert.deepEqual(await codes(w, { build: '14' }), []);
  assert.deepEqual(await codes(w, { build: '15' }), ['TESTFLIGHT_PURCHASE_UNRECORDED'], 'a waiver for build 14 does not pass build 15');
  assert.deepEqual(await codes(w, {}), ['TESTFLIGHT_PURCHASE_UNRECORDED'], 'no build named is never waived');
  assert.deepEqual(await codes(simRecord(), { build: '14' }), ['TESTFLIGHT_PURCHASE_UNRECORDED'], 'no waiver still refuses');
  for (const [k, v] of [['by', ''], ['by', '  '], ['build', '0'], ['date', '29 Nov'], ['check', 'item-26-refused']] as const) {
    const bad = waived(); (bad.ownerWaiver as Record<string, unknown>)[k] = v;
    assert.deepEqual(await codes(bad, { build: '14' }), ['TESTFLIGHT_PURCHASE_UNRECORDED'], `${k}=${v}`);
  }
  // A waiver covers only the purchase: a missing Simulator check still stops it.
  const gap = waived(); gap.checks['wrong-phrase-changes-nothing'] = false;
  assert.deepEqual(await codes(gap, { build: '14' }), ['DEVICE_RELEASE_GATE_PENDING']);
});

test('the recorder refuses a waiver without her words, a build or a date', () => {
  for (const o of [{ by: '' }, { by: '   ' }, { by: undefined }, { build: undefined }, { build: 'fourteen' }, { date: '' }, { date: '2026-12-31' }])
    assert.throws(() => waived(o), /WAIVER_NOT_RECORDED/, JSON.stringify(o));
  assert.throws(() => recordWaiver(null, { build: '14', by: 'yes', date: '2026-11-29', version: '1.0' }), /SIMULATOR_GATE_NOT_RECORDED/);
});

test('real path: submit-gate prints the waiver loudly for its build and still refuses any other build', (t) => {
  const dir = repoCopy(t, 'kmp-waiver-');
  writeFileSync(join(dir, 'release/device-gate.json'), JSON.stringify(simRecord(shipping)));
  const env = { ...process.env, EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY: 'appl_x', EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY: 'goog_x', BOSS_OPEN_LOOPS_TOKEN: '' } as NodeJS.ProcessEnv;
  delete env.EXPO_PUBLIC_KMP_PREVIEW;
  const node = (script: string, args: string[]) => { const r = spawnSync(process.execPath, [script, ...args], { cwd: dir, env, encoding: 'utf8', timeout: 90_000 }); return { code: r.status, out: r.stdout + r.stderr }; };
  const empty = node('scripts/device-gate/record.mjs', ['--owner-waiver', '--build', '14', '--by', '', '--date', '2026-11-29']);
  assert.notEqual(empty.code, 0); assert.match(empty.out, /WAIVER_NOT_RECORDED/);
  const rec = node('scripts/device-gate/record.mjs', ['--owner-waiver', '--build', '14', '--by', 'Yes, submit now', '--date', '2026-11-29']);
  assert.equal(rec.code, 0, rec.out);
  const ok = node('scripts/release-gate.mjs', ['--submit', '14']);
  assert.match(ok.out, /PURCHASE NOT PROVEN — owner waiver: "Yes, submit now" \(build 14/, ok.out);
  assert.doesNotMatch(ok.out, /TESTFLIGHT_PURCHASE_UNRECORDED/, ok.out);
  const other = node('scripts/release-gate.mjs', ['--submit', '15']);
  assert.equal(other.code, 2, other.out);
  assert.match(other.out, /NAMED STOP \[TESTFLIGHT_PURCHASE_UNRECORDED\]/);
  assert.doesNotMatch(other.out, /owner waiver: "/);
});

test('the repo copies the tests above made are gone when they end', () => {
  assert.equal(copies.length, 2);
  assert.deepEqual(copies.filter(d => existsSync(d)), []);
});
