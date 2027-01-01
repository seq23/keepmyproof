// Every deliberate fault of the iPhone gate still applies to the app's code. The gate's plan step refuses a stale one
// before any phone starts (gate run 51620777082: a change to Restore moved the lines a patch names), so it is caught here first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const DIRS = ['scripts/device-gate/mutations/', 'scripts/device-gate/ipad/mutations/'];

test('every fault patch of the iPhone gate and the iPad walk applies to the code as it is', () => {
  for (const DIR of DIRS) {
    const patches = readdirSync(DIR).filter(f => f.endsWith('.patch'));
    assert.ok(patches.length > 0, `no fault patches found in ${DIR}`);
    const stale = patches.flatMap(p => { const r = spawnSync('git', ['apply', '--check', DIR + p], { encoding: 'utf8' }); return r.status === 0 ? [] : [`${p}: ${r.stderr}`]; });
    assert.deepEqual(stale, []);
  }
});
