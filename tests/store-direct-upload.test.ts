// The store builds upload straight to Apple and Google (no Expo submission queue): these prove the two
// scripts never call a build "uploaded" on a failed read, and never leave a half-done Play edit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { judge } from '../scripts/store/asc-build-check.mjs';
import { internalTrack, upload } from '../scripts/store/play-internal-upload.mjs';

const b = (version: string, processingState: string) => ({ attributes: { version, processingState } });

test('ASC: only a VALID build with the same number counts as uploaded', () => {
  assert.equal(judge({ ok: true, builds: [b('15', 'VALID')] }, '15'), 'valid');
  assert.equal(judge({ ok: true, builds: [b('14', 'VALID')] }, '15'), 'missing');
  assert.equal(judge({ ok: true, builds: [] }, '15'), 'missing');
  assert.equal(judge({ ok: true, builds: [b('15', 'PROCESSING')] }, '15'), 'processing');
});

test('ASC: Apple rejecting the build in processing is invalid, even beside a VALID copy', () => {
  assert.equal(judge({ ok: true, builds: [b('15', 'INVALID')] }, '15'), 'invalid');
  assert.equal(judge({ ok: true, builds: [b('15', 'VALID'), b('15', 'FAILED')] }, '15'), 'invalid');
});

test('ASC: a failed or empty read is unknown, never valid', () => {
  assert.equal(judge({ ok: false }, '15'), 'unknown');
  assert.equal(judge({ ok: true }, '15'), 'unknown');
  assert.equal(judge(null, '15'), 'unknown');
});

test('ASC: the script stops by name without a key instead of passing', () => {
  const r = spawnSync(process.execPath, ['scripts/store/asc-build-check.mjs', '6834891698', '15'], {
    cwd: new URL('..', import.meta.url), env: { ...process.env, ASC_KEY_PATH: '', ASC_KEY_ID: '', ASC_ISSUER_ID: '' }, encoding: 'utf8',
  });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /NAMED STOP \[ASC_KEY_MISSING\]/);
});

test('Play internal track: testers keep every non-draft release; the one draft becomes the new code', () => {
  const now = { releases: [{ versionCodes: ['8'], status: 'draft' }, { versionCodes: ['4'], status: 'completed' }] };
  assert.deepEqual(internalTrack(now, 9), { track: 'internal', releases: [{ versionCodes: ['4'], status: 'completed' }, { versionCodes: ['9'], status: 'draft' }] });
  assert.deepEqual(internalTrack(undefined, 9).releases, [{ versionCodes: ['9'], status: 'draft' }]);
});

type Call = [string, string, unknown?, { url?: string; type?: string }?];
function fakePlay(o: { bundleCode?: number; failOn?: (c: Call) => boolean } = {}) {
  const calls: Call[] = [];
  const call = async (method: string, path: string, body?: unknown, opt?: { url?: string; type?: string }) => {
    const c: Call = [method, opt?.url ?? path, body, opt]; calls.push(c);
    if (o.failOn?.(c)) throw Error(`NAMED STOP [PLAY_API] ${method} answered HTTP 500`);
    if (method === 'POST' && path === '') return opt?.url ? { versionCode: o.bundleCode ?? 9 } : { id: '123456789' };
    if (method === 'GET') return { tracks: [{ track: 'internal', releases: [{ versionCodes: ['4'], status: 'completed' }] }] };
    return {};
  };
  return { calls, call };
}
const aab = new Uint8Array([80, 75, 3, 4]);

test('Play upload: bundle to the edit, internal draft, commit; nothing touches production', async () => {
  const p = fakePlay();
  await upload(9, aab, { call: p.call, log: () => {} });
  const seen = p.calls.map(([m, u]) => `${m} ${u}`);
  assert.ok(seen.some((s) => s.startsWith('POST https://androidpublisher.googleapis.com/upload/') && s.includes('/edits/123456789/bundles?uploadType=media')));
  assert.ok(seen.includes('PUT /123456789/tracks/internal'));
  assert.equal(seen.at(-1), 'POST /123456789:commit');
  assert.ok(!seen.some((s) => s.includes('production')));
  assert.ok(!seen.some((s) => s.startsWith('DELETE')), 'a committed edit is never deleted');
});

test('Play upload: a bundle Play reads as another versionCode commits nothing and deletes the edit', async () => {
  const p = fakePlay({ bundleCode: 8 });
  await assert.rejects(upload(9, aab, { call: p.call, log: () => {} }), /VERSION_CODE_MISMATCH.*nothing was committed/);
  const seen = p.calls.map(([m, u]) => `${m} ${u}`);
  assert.ok(!seen.some((s) => s.includes(':commit')));
  assert.equal(seen.at(-1), 'DELETE /123456789');
});

test('Play upload: Play failing mid-upload commits nothing and deletes the edit; an empty .aab opens no edit', async () => {
  const p = fakePlay({ failOn: ([m, u]) => m === 'PUT' && u.includes('tracks/internal') });
  await assert.rejects(upload(9, aab, { call: p.call, log: () => {} }), /PLAY_API.*nothing was committed/);
  assert.ok(!p.calls.some(([, u]) => u.includes(':commit')));
  assert.equal(p.calls.at(-1)?.[0], 'DELETE');
  const q = fakePlay();
  await assert.rejects(upload(9, new Uint8Array(), { call: q.call, log: () => {} }), /AAB_MISSING/);
  assert.equal(q.calls.length, 0);
});
