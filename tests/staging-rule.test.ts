// Staging before production (docs/STAGING.md). KeepMyProof has no staging copy yet because its only server code
// is the store-review route (Pages Functions, site/functions/api/review + site/server/review.mjs + one D1
// migration). This check fails the moment the server grows (a new Function, server module, migration, Worker
// or wrangler config) or anything deploys a Worker or production by command, unless the staging pattern is
// built in the same PR (docs/STAGING.md says "Staging: built" and scripts/deploy/release.mjs exists, copied
// from approvalprep #254 / peace-be-still #232).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url).pathname;
const read = (p: string) => readFileSync(root + p, 'utf8');

/** Today's server code, by path. Changing these files is fine (tests/review-unlock.test.ts covers them); a new one is not. */
export const KNOWN_SERVER = [
  'site/functions/api/review/index.js',
  'site/functions/api/review/unlock.js',
  'site/migrations/0001_review.sql',
  'site/server/review.d.mts',
  'site/server/review.mjs',
];

/** A path that is server code: anything Cloudflare runs or binds, wherever it is added. */
export const isServerPath = (p: string) =>
  /^(site\/)?functions\//.test(p) || /^site\/(server|migrations)\//.test(p) || /(^|\/)migrations\/[^/]+\.sql$/.test(p)
  || /^workers?\//.test(p) || /(^|\/)wrangler\.(toml|json|jsonc)$/.test(p) || /(^|\/)_worker\.js$/.test(p);

/** New server paths beyond today's, or [] when staging is built. */
export function serverGrowth(tracked: string[], stagingBuilt: boolean): string[] {
  if (stagingBuilt) return [];
  return tracked.filter((p) => isServerPath(p) && !KNOWN_SERVER.includes(p));
}

/** A file that deploys a Worker or a production branch by command. The Pages preview publisher is allowed. */
export function deploysProduction(src: string): boolean {
  const code = src.replace(/^\s*(#|\/\/).*$/gm, '');
  return /wrangler[^\n]*\b(versions\s+)?deploy\b(?![^\n]*--branch[ =]["']?(?!main\b)[\w-])/.test(code)
    || /wrangler-action[\s\S]{0,400}command:\s*(pages\s+)?deploy\b/.test(code);
}

const stagingBuilt = () => existsSync(root + 'scripts/deploy/release.mjs') && /^Staging: built\b/m.test(read('docs/STAGING.md'));
const tracked = () => execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);

test('today: the server is only the review route, and the list is not empty', () => {
  const files = tracked();
  for (const p of KNOWN_SERVER) assert.ok(files.includes(p), `${p} is gone: update KNOWN_SERVER and docs/STAGING.md`);
  assert.equal(stagingBuilt(), false, 'staging is marked built: replace this check with the release test');
});

test('no new server code without staging (docs/STAGING.md)', () => {
  const grown = serverGrowth(tracked(), stagingBuilt());
  assert.deepEqual(grown, [], `new server code without a staging copy: ${grown.join(', ')}. Build staging first (docs/STAGING.md)`);
});

test('nothing deploys a Worker or production by command (Pages builds main itself; previews only by script)', () => {
  const files = tracked().filter((p) => (/^\.github\/workflows\/.+\.ya?ml$/.test(p) || /^scripts\/.+\.(mjs|js|ts|sh)$/.test(p) || p === 'package.json'));
  assert.ok(files.length > 20, `only ${files.length} files scanned`);
  const found = files.filter((p) => deploysProduction(read(p)));
  assert.deepEqual(found, [], `deploys around staging: ${found.join(', ')}`);
});

test('the check catches a new Function, migration, Worker or wrangler config, and lets them through once staging is built', () => {
  const planted = ['site/functions/api/backup.js', 'site/migrations/0002_backup.sql', 'worker/src/index.ts', 'site/wrangler.toml', 'functions/_middleware.js', 'site/server/backup.mjs'];
  assert.deepEqual(serverGrowth([...KNOWN_SERVER, ...planted, 'site/landings.mjs', 'src/billing/review.android.ts'], false), planted);
  assert.deepEqual(serverGrowth([...KNOWN_SERVER, ...planted], true), []);
});

test('the deploy scan catches a Worker or production deploy and passes a preview branch', () => {
  assert.equal(deploysProduction('run: npx wrangler deploy'), true);
  assert.equal(deploysProduction('run: npx wrangler versions deploy'), true);
  assert.equal(deploysProduction('run: npx wrangler pages deploy dist --project-name keepmyproof --branch main'), true);
  assert.equal(deploysProduction('      - uses: cloudflare/wrangler-action@v3\n        with:\n          command: pages deploy dist'), true);
  assert.equal(deploysProduction("invoke(['pages', 'deploy', dir, '--branch', branch])"), false);
  assert.equal(deploysProduction('run: npx wrangler pages deploy dist --project-name keepmyproof-app-preview --branch pr-12'), false);
  assert.equal(deploysProduction('# wrangler deploy is never run here'), false);
});
