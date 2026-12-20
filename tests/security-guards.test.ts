import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { extractHtmlText } from '../site/lib/html-text.mjs';

type LockPkg = { version?: string };

const FLOORS: Record<string, (v: number[]) => boolean> = {
  'cross-spawn': ([a, b, c]) => a > 7 || (a === 7 && (b > 1 || (b === 1 && c >= 0))),
  glob: ([a, b, c]) => a > 14 || (a === 14 && (b > 0 || (b === 0 && c >= 6))),
  minimatch: ([a, b, c]) => a > 11 || (a === 11 && (b > 0 || (b === 0 && c >= 8))),
  semver: ([a, b, c]) =>
    a > 7 ||
    (a === 7 && (b > 8 || (b === 8 && c >= 6))) ||
    (a === 6 && (b > 3 || (b === 3 && c >= 2))),
  terser: ([a, b, c]) => a > 5 || (a === 5 && (b > 51 || (b === 51 && c >= 3))),
  ws: ([a, b, c]) =>
    a > 8 ||
    (a === 8 && (b > 23 || (b === 23 && c >= 0))) ||
    (a === 7 && (b > 5 || (b === 5 && c >= 14))),
};

function parseSemver(version: string): number[] {
  const parts = version.split('-')[0].split('.').map(Number);
  assert.equal(parts.length, 3, `unexpected semver: ${version}`);
  assert.ok(parts.every(Number.isFinite), `non-numeric semver: ${version}`);
  return parts;
}

function checkLockfile(packages: Record<string, LockPkg>): string[] {
  const entries = Object.entries(packages);
  assert.ok(entries.length > 0, 'Rule 0: lockfile must list installed packages');
  const violations: string[] = [];
  let examined = 0;
  for (const [key, pkg] of entries) {
    for (const [name, ok] of Object.entries(FLOORS)) {
      if (key === `node_modules/${name}` || key.endsWith(`/node_modules/${name}`)) {
        examined += 1;
        if (!pkg.version || !ok(parseSemver(pkg.version))) {
          violations.push(`${key}@${pkg.version ?? 'missing'}`);
        }
      }
    }
  }
  assert.ok(examined > 0, 'Rule 0: lockfile security check examined zero target packages');
  return violations;
}

test('extractHtmlText strips uppercase and space-terminated script/style blocks without tag regexes', () => {
  const upper = extractHtmlText('<p>Hello</p><SCRIPT>alert(1)</SCRIPT ><STYLE>body{}</STYLE><p>World</p>');
  assert.equal(upper.replace(/\s+/g, ' ').trim(), 'Hello World');
  const inline = extractHtmlText('<p>A<strong>B</strong>C</p><p>D</p>', {
    inlineTags: ['strong'],
    tagJoiner: '\n',
    skipJoiner: '',
  });
  assert.equal(inline.trim(), 'ABC\n\nD');
});

test('tools-client.js validates source link protocols before assigning href', () => {
  const src = fs.readFileSync(new URL('../site/tools-client.js', import.meta.url), 'utf8');
  assert.match(src, /new URL\(.*r\.src/);
  assert.match(src, /u\.protocol === 'https:' \|\| u\.protocol === 'http:'/);
});

test('lockfile keeps Dependabot security floors patched', () => {
  const lock = JSON.parse(fs.readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8')) as {
    packages?: Record<string, LockPkg>;
  };
  assert.deepEqual(checkLockfile(lock.packages ?? {}), []);
  assert.throws(() => checkLockfile({}), /Rule 0/);
  assert.throws(() => checkLockfile({ 'node_modules/unrelated': { version: '1.0.0' } }), /zero target packages/);
  assert.deepEqual(checkLockfile({
    'node_modules/semver': { version: '7.8.5' },
    'node_modules/parent/node_modules/semver': { version: '6.3.1' },
  }), ['node_modules/semver@7.8.5', 'node_modules/parent/node_modules/semver@6.3.1']);
  assert.deepEqual(checkLockfile({ 'node_modules/cross-spawn': { version: '7.0.6' } }), [
    'node_modules/cross-spawn@7.0.6',
  ]);
});
