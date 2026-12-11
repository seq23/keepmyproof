import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { storeFields, setMatches, localShots, NEW_LOCALE } from '../scripts/store/asc-shots.mjs';
import { run } from '../scripts/store/play-shots.mjs';
import { softMin } from '../scripts/lib/soft-limit.mjs';

// The 29 Nov 2026 screenshot upload: asc-shots.mjs (App Store) and play-shots.mjs (Google Play).
const md = (l: string) => readFileSync(new URL(`../store/${l}.md`, import.meta.url), 'utf8');

test('a new App Store language is added only from store/<lang>.md App Store fields, inside Apple limits', () => {
  for (const l of ['es', 'zh', 'ko']) {
    const f = storeFields(md(l), l)!;
    assert.ok(f, l);
    assert.ok([...f.name].length <= 30 && [...f.subtitle].length <= 30 && [...f.keywords].length <= 100 && [...f.promotionalText].length <= 170, l);
    assert.ok(f.description.trim() !== '' && !f.description.includes('## '), `${l}: description is the listing only`);
    softMin(f.description.length, 200, `${l} App Store description`);
  }
  assert.equal(NEW_LOCALE.es, 'es-MX', 'Spanish is added as es-MX');
  assert.equal(storeFields(md('es').replace(/^Subtítulo .*\n/m, ''), 'es'), null, 'a listing missing one App Store field is never added');
  assert.ok(!storeFields(md('es'), 'es')!.description.includes('Privacidad'), 'es: description stops before the Privacy section');
  assert.throws(() => storeFields(md('zh').replace(/(Subtitle[^：]*：).*/, '$1' + '长'.repeat(31)), 'zh'), /ASC_FIELD_TOO_LONG/);
});

test('an App Store set matches only with the same files, in order, all COMPLETE', () => {
  const files = localShots('en', 'iphone');
  assert.equal(files.length, 10);
  const live = files.map(f => ({ attributes: { sourceFileChecksum: f.md5, assetDeliveryState: { state: 'COMPLETE' } } }));
  assert.equal(setMatches(live, files), true);
  assert.equal(setMatches([live[1], live[0], ...live.slice(2)], files), false);
  assert.equal(setMatches(live.slice(0, 9), files), false);
  assert.equal(setMatches(live.map((s, i) => i ? s : { attributes: { ...s.attributes, assetDeliveryState: { state: 'UPLOAD_COMPLETE' } } }), files), false);
});

function fakePlay({ failUpload = false } = {}) {
  const live: Record<string, string[]> = { 'en-US': ['a'], 'es-US': ['a'], 'zh-CN': ['a'], 'ko-KR': ['a'] };
  const edits: Record<string, Record<string, string[]>> = {}; let n = 0; const calls: string[] = [];
  const call = async (method: string, path: string, body?: any, o: { url?: string } = {}) => {
    calls.push(`${method} ${o.url ?? path}`);
    if (o.url) { if (failUpload) throw Error('HTTP 500'); const [, id, loc] = /edits\/(\d+)\/listings\/([^/]+)\//.exec(o.url)!; edits[id]![loc]!.push(createHash('sha256').update(body).digest('hex')); return {}; }
    if (method === 'POST' && path === '') { const id = String(++n); edits[id] = structuredClone(live); return { id }; }
    const [, id, rest = ''] = /^\/(\d+)(.*)$/.exec(path)!;
    if (rest === ':commit') { Object.assign(live, edits[id]); delete edits[id]; return {}; }
    if (method === 'DELETE' && !rest) { delete edits[id]; return null; }
    if (rest === '/listings') return { listings: Object.keys(edits[id]!).map(language => ({ language })) };
    const m = /^\/listings\/([^/]+)\/phoneScreenshots$/.exec(rest)!;
    if (method === 'DELETE') { edits[id]![m[1]!] = []; return null; }
    return { images: edits[id]![m[1]!]!.map(sha256 => ({ sha256 })) };
  };
  return { live, edits, calls, call };
}
const files = Object.fromEntries(['en', 'es', 'zh', 'ko'].map(l => [l, [1, 2].map(i => { const bytes = Buffer.from(`${l}${i}`); return { bytes, sha: createHash('sha256').update(bytes).digest('hex') }; })]));
const quiet = () => {};

test('Play: status writes nothing; upload puts each language its own set and reads it back', async () => {
  const p = fakePlay();
  assert.equal(await run('status', { call: p.call, files, log: quiet }), 0);
  assert.deepEqual(p.live['en-US'], ['a']);
  assert.ok(!p.calls.some(c => c.includes(':commit') || c.startsWith('DELETE /1/listings')));
  const lines: string[] = [];
  assert.equal(await run('upload', { call: p.call, files, log: l => lines.push(l) }), 0, lines.join('\n'));
  assert.deepEqual(p.live['zh-CN'], files.zh!.map(f => f.sha));
  assert.deepEqual(p.live['ko-KR'], files.ko!.map(f => f.sha));
  assert.match(lines.at(-1)!, /^OUTPUT play screenshots: 4 languages/);
  assert.deepEqual(Object.keys(p.edits), [], 'every edit closed');
  assert.ok(!p.calls.some(c => /tracks|details/.test(c)), 'no track or listing touched');
});

test('Play: a failed upload commits nothing', async () => {
  const p = fakePlay({ failUpload: true });
  await assert.rejects(run('upload', { call: p.call, files, log: quiet }), /nothing was committed/);
  assert.deepEqual(p.live['en-US'], ['a']);
  assert.ok(!p.calls.some(c => c.includes(':commit')));
});
