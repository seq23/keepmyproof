// The device gate runs its checks in 5 groups side by side (scripts/device-gate/groups.json, device-gate.yml matrix).
// A check in no group would never run; one in two groups would be judged twice; a group that uploads nothing, a check
// not reached and the store-build smoke check not passed must each fail the merged result, never pass it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIMULATOR_CHECKS, PURCHASE_CHECK } from '../scripts/release-gate.mjs';
// @ts-ignore plain JavaScript module
import { join, lines, passed, groupsOf } from '../node_modules/@seq23/device-gate/src/result.mjs';
import { CHECKS } from '../scripts/device-gate/checks';

const GROUPS = JSON.parse(readFileSync('scripts/device-gate/groups.json', 'utf8')) as Record<string, string[]>;
const SMOKE = 'store-build-smoke';
const groups = Object.entries(groupsOf(GROUPS)) as [string, string[]][];
const ALL = [...SIMULATOR_CHECKS, SMOKE];

test('every Simulator check and the store-build smoke check is in exactly one group; the purchase check in none', () => {
  const seen = groups.flatMap(([, l]) => l);
  for (const c of ALL) assert.equal(seen.filter(x => x === c).length, 1, c);
  assert.equal(seen.length, ALL.length);
  assert.ok(!seen.includes(PURCHASE_CHECK));
  assert.ok(groups.length <= 5, 'the free plan runs 5 macOS jobs at once');
});

test('every grouped check has its code in checks.ts and checks.ts has no check outside the groups', () => {
  assert.deepEqual(Object.keys(CHECKS).sort(), [...ALL].sort());
  const wf = readFileSync('.github/workflows/device-gate.yml', 'utf8');
  assert.match(wf, /seq23\/device-gate\/\.github\/workflows\/gate\.yml@[0-9a-f]{40}/, 'workflow pins shared device-gate by commit SHA');
  assert.match(wf, /# v1\.1\.1/);
  assert.match(wf, /workflow_dispatch:/);
});

// Her ruling 10 Dec 2026: the gate runs when the app changes (a pull request or a merge to main touching it), never
// on a timer over unchanged code; each trigger's paths must cover every build path, or an app change goes unproven.
test('the device gate runs on app changes, never on a timer', () => {
  const wf = readFileSync('.github/workflows/device-gate.yml', 'utf8');
  const on = wf.slice(wf.indexOf('\non:'), wf.search(/\n(permissions|concurrency|jobs):/));
  assert.doesNotMatch(on, /^\s*schedule:/m, 'no daily run of unchanged code');
  const pathsOf = (trigger: string) => {
    const block = on.split(new RegExp(`^  ${trigger}:\\n`, 'm'))[1]?.split(/^  \S/m)[0] ?? '';
    return { block, paths: [...block.matchAll(/^\s+- '([^']+)'/gm)].map(m => m[1]) };
  };
  const buildPaths = wf.match(/^\s+build-paths: (.+)$/m)![1].split(/\s+/);
  const covers = (paths: string[], p: string) => paths.includes(p) || paths.includes(`${p}/**`);
  for (const trigger of ['pull_request', 'push']) {
    const { paths } = pathsOf(trigger);
    for (const p of [...buildPaths, 'scripts/device-gate', '.github/workflows/device-gate.yml'])
      assert.ok(covers(paths, p), `${trigger} paths miss ${p}`);
  }
  assert.match(pathsOf('push').block, /branches: \[main, 'device-gate\/mutate\*\*'\]/);
  // the full test starts once, at land: a push to a PR starts none and only cancels the older commit's run
  assert.match(pathsOf('pull_request').block, /^    types: \[synchronize\]$/m);
  assert.match(wf, /^    if: github\.event_name != 'pull_request'(\s+#.*)?$/m);
  assert.match(wf, /^  group: device-gate-.*\|\| github\.head_ref \|\| github\.ref_name \}\}$/m);
});

const tsv = (rows: [string, string][]) => rows.map(([c, v]) => `${c}\t${v}\tevidence`).join('\n') + '\n';
const allPass = Object.fromEntries(groups.map(([g, l]) => [g, tsv(l.map(c => [c, 'pass']))]));
const files = (skip?: string) => Object.fromEntries(groups.map(([g]) => [g, g === skip ? null : g]));
const G = groupsOf(GROUPS);

test('five passing groups join into one passing result with every check and the smoke check', () => {
  const f = files(), r = join(G, f, (g: string) => allPass[g]!);
  assert.deepEqual(r.problems, []);
  for (const c of ALL) assert.equal(r.checks[c].result, 'pass', c);
  assert.equal(passed(r, f), true);
});

test('a fail, a not-run, or the smoke check not passing fails the run', () => {
  const f = files();
  for (const [c, v] of [['old-data-upgraded', 'fail'], ['full-disk-changes-nothing', 'not-run'], [SMOKE, 'fail'], [SMOKE, 'not-run'], ['app-switcher-preview-hidden', 'look']] as const) {
    const g = groups.find(([, l]) => l.includes(c))![0];
    const r = join(G, f, (x: string) => x === g ? tsv(G[g].map((k: string) => [k, k === c ? v : 'pass'])) : allPass[x]!);
    assert.equal(passed(r, f), false, `${c} ${v}`);
  }
});

test('a group that uploaded no file, or an empty one, leaves its checks not-run and is a problem', () => {
  let r = join(G, files('E'), (g: string) => allPass[g]!);
  assert.ok(r.problems.some((p: string) => p.startsWith('group E')));
  assert.equal(r.checks['full-disk-changes-nothing'].result, 'not-run');
  assert.equal(passed(r, files('E')), false);
  r = join(G, files(), (g: string) => (g === 'C' ? '' : allPass[g]!));
  assert.ok(r.problems.some((p: string) => p.includes('group C') && p.includes('no row')));
  assert.equal(r.checks['every-file-hash-matches'].result, 'not-run');
});

test('a row for another group\'s check is ignored, so a group cannot pass a check it does not own', () => {
  const { checks } = join(G, { A: 'A' }, () => tsv([['old-data-upgraded', 'fail'], ['restore-twice-no-duplicates', 'pass']]));
  assert.equal(checks['restore-twice-no-duplicates'].result, 'not-run');
  assert.equal(checks['old-data-upgraded'].result, 'fail');
});

test('one group\'s job prints only its own checks, so a passing group is never red on the others\' not-run', () => {
  const one = { C: 'C' };
  const printed = lines(join(G, one, (g: string) => allPass[g]!), one);
  const own = G.C as string[];
  for (const c of own) assert.ok(printed.some((l: string) => l.startsWith('pass') && l.includes(` ${c}: `)), c);
  assert.ok(!printed.some((l: string) => /^(fail|not-run|problem) /.test(l)), printed.join('\n'));
  for (const c of ALL.filter(c => !own.includes(c))) assert.ok(!printed.some((l: string) => l.includes(` ${c}: `)), c);
  assert.equal(passed(join(G, one, (g: string) => allPass[g]!), one), true);
  const half = join(G, one, () => tsv([[own[0]!, 'pass']]));
  assert.ok(lines(half, one).some((l: string) => l.startsWith('not-run') && l.includes(` ${own[1]}: `)));
  assert.equal(passed(half, one), false);
  const all = files('E');
  const merged = lines(join(G, all, (g: string) => allPass[g]!), all);
  for (const c of ALL) assert.ok(merged.some((l: string) => l.includes(` ${c}: `)), c);
  assert.ok(merged.some((l: string) => l.startsWith('problem group E')));
});
