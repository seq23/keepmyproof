// Every deliberate fault of the iPhone gate still applies to the app's code. The gate's plan step refuses a stale one
// before any phone starts (gate run 51620777082: a change to Restore moved the lines a patch names), so it is caught here first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { adapt } from '../scripts/device-gate/checks';
import { CHECKS as IPAD } from '../scripts/device-gate/ipad/checks';

const DIRS = ['scripts/device-gate/mutations/', 'scripts/device-gate/ipad/mutations/'];

test('every fault patch of the iPhone gate and the iPad walk applies to the code as it is', () => {
  for (const DIR of DIRS) {
    const patches = readdirSync(DIR).filter(f => f.endsWith('.patch'));
    assert.ok(patches.length > 0, `no fault patches found in ${DIR}`);
    const stale = patches.flatMap(p => { const r = spawnSync('git', ['apply', '--check', DIR + p], { encoding: 'utf8' }); return r.status === 0 ? [] : [`${p}: ${r.stderr}`]; });
    assert.deepEqual(stale, []);
  }
});

// The gate reads "# check:", "# breaks:", "# build:" and "# expect:" and silently ignores any other header, so a
// misspelt "# expect:" lets a broken app count as caught whatever made it fail.
test('the iPad fault patch says what the failure must name', () => {
  const dir = 'scripts/device-gate/ipad/mutations/';
  for (const p of readdirSync(dir).filter(f => f.endsWith('.patch'))) {
    const head = readFileSync(dir + p, 'utf8').split('\ndiff --git ')[0]!.split('\n');
    assert.deepEqual(head.filter(l => !/^# (check|breaks|build|expect): \S/.test(l)), [], `${p}: a header the gate does not read`);
    assert.ok(head.some(l => l.startsWith('# expect: ')), `${p}: no "# expect:" line`);
  }
});

test('the iPad walk is held to the finger actions that reached the simulator', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'kmp-steps-'));
  const path = process.env.PATH;
  try {
    mkdirSync(join(tmp, 'fixture'), { recursive: true });
    writeFileSync(join(tmp, 'fixture', 'manifest.json'), '{}');
    writeFileSync(join(tmp, 'axe'), '#!/bin/sh\nexit 0\n');
    chmodSync(join(tmp, 'axe'), 0o755);
    process.env.PATH = `${tmp}:${path}`;
    const shared = { sim: { udid: 'TEST' }, log() {}, work: join(tmp, 'a', 'b', 'c'), ui: { steps: 0 } };
    const walk = (taps: number) => {
      shared.ui.steps = 0;
      adapt(c => { for (let k = 0; k < taps; k++) (c.ui as unknown as { act(n: string, a: string[]): void }).act('tap', []); return 'walked'; }, IPAD['ipad-walk']!.min)
        .run(shared as never);
      return shared.ui.steps;
    };
    assert.ok(IPAD['ipad-walk']!.min >= 5, 'the walk has no real floor');
    assert.equal(walk(0), 0, 'a walk that tapped nothing must stay under its minimum');
    assert.equal(walk(6), 6);
  } finally { process.env.PATH = path; rmSync(tmp, { recursive: true, force: true }); }
});
