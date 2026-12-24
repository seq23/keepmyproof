// How verify-facts.mjs reads its sources: concurrently, at most 2 per host, inside a total time limit.
// The servers run in their own processes, as real ones do, and the real fetch path (curl) reads them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchSourceText, handList, verifyFacts } from '../scripts/verify-facts.mjs';
import { factKey } from '../site/lib/gate.mjs';

const QUOTE = 'You may file for divorce after six months of residence in this county.';
// Answers every request after DELAY ms with a page holding QUOTE; DELAY "never" holds it open.
// GET /peak answers at once with the most requests it ever held at the same time.
const SERVER = `
const http = require('node:http'); let now = 0, peak = 0;
const s = http.createServer((req, res) => {
  if (req.url === '/peak') return res.end(String(peak));
  peak = Math.max(peak, ++now);
  if (process.env.DELAY !== 'never') setTimeout(() => { now--; res.end('<html><body><p>' + process.env.QUOTE + '</p>' + ' filler'.repeat(40) + '</body></html>'); }, Number(process.env.DELAY));
});
s.listen(0, '127.0.0.1', () => console.log(s.address().port));`;
async function server(delay: number | 'never'): Promise<{ base: string; stop: () => void }> {
  const child: ChildProcess = spawn(process.execPath, ['-e', SERVER], { env: { ...process.env, DELAY: String(delay), QUOTE } });
  const port = await new Promise<string>((ok) => child.stdout!.once('data', (d) => ok(String(d).trim())));
  return { base: `http://127.0.0.1:${port}`, stop: () => child.kill('SIGKILL') };
}

const fact = (url: string) => ({ claim_en: 'You may file after six months.', claim_es: 'Puede presentar después de six meses.', source_url: url, source_name: 'County court', quote: QUOTE });
const files = (urls: string[]) => [{ folder: 'divorce', file: 'divorce/x.json', data: { folder: 'divorce', subtopic: 'residency', states: { TX: { facts: urls.map(fact) } } } }];
const pages = (host: string, n: number) => Array.from({ length: n }, (_, i) => `https://${host}/p${i}`);
/** The facts name official .gov pages (the gate requires it); the real fetcher reads the local server instead. */
const via = (map: Record<string, string>) => (url: string, opts: { signal?: AbortSignal }) => {
  const u = new URL(url);
  return fetchSourceText(map[u.host] + u.pathname, opts);
};

test('sources are read at the same time, never more than 2 at once on one host', { timeout: 30000 }, async (t) => {
  const a = await server(700), b = await server(700);
  t.after(() => { a.stop(); b.stop(); });
  const started = Date.now();
  const res = await verifyFacts(files([...pages('a.gov', 6), ...pages('b.gov', 6)]), { fetchText: via({ 'a.gov': a.base, 'b.gov': b.base }), today: '2026-12-22' });
  const ms = Date.now() - started;
  assert.equal(Object.keys(res.divorce.facts).length, 12, res.divorce.stops.join('\n'));
  // One at a time this is 12 x 0.7 s = 8.4 s; two per host on two hosts is 3 rounds, about 2.1 s.
  assert.ok(ms < 6000, `12 reads took ${ms} ms`);
  for (const s of [a, b]) assert.equal(await (await fetch(`${s.base}/peak`)).text(), '2');
});

test('a hung host ends at the total time limit: its facts keep their old date or are refused, the rest are read', { timeout: 30000 }, async (t) => {
  const hung = await server('never'), good = await server(50);
  t.after(() => { hung.stop(); good.stop(); });
  const kept = 'https://hung.gov/p0', fresh = 'https://hung.gov/p1';
  const started = Date.now();
  const res = await verifyFacts(files([kept, fresh, ...pages('hung.gov', 40).slice(2), ...pages('good.gov', 4)]), {
    fetchText: via({ 'hung.gov': hung.base, 'good.gov': good.base }), today: '2026-12-22',
    previous: { divorce: { facts: { [factKey(fact(kept))]: '2026-12-14' } } }, keepOnFetchError: true, signal: AbortSignal.timeout(2500),
  });
  const ms = Date.now() - started, r = res.divorce;
  assert.ok(ms < 8000, `the run took ${ms} ms`);
  assert.equal(r.facts[factKey(fact(kept))], '2026-12-14', 'kept at its last check date, never re-dated');
  assert.equal(r.facts[factKey(fact(fresh))], undefined, 'never verified, so never published');
  assert.ok(r.stops.some((s) => /FETCH_FAILED_KEPT.*#1: FETCH_FAILED TIME_LIMIT/.test(s)), r.stops[0]);
  assert.ok(r.stops.some((s) => /NAMED STOP \[FETCH_FAILED\].*#2: .*TIME_LIMIT/.test(s)));
  for (const u of pages('good.gov', 4)) assert.equal(r.facts[factKey(fact(u))], '2026-12-22', u);
});

test('a page that refuses the plain read is asked once, and goes on the open-by-hand list, never counted as checked', { timeout: 30000 }, async (t) => {
  // Refuses everything and counts who asked, and as what.
  const child = spawn(process.execPath, ['-e', `
    const http = require('node:http'), asked = [];
    const s = http.createServer((q, r) => { if (q.url === '/asked') return r.end(JSON.stringify(asked)); asked.push(q.headers['user-agent']); r.writeHead(403); r.end('no'); });
    s.listen(0, '127.0.0.1', () => console.log(s.address().port));`]);
  t.after(() => child.kill('SIGKILL'));
  const base = `http://127.0.0.1:${await new Promise<string>((ok) => child.stdout!.once('data', (d) => ok(String(d).trim())))}`;
  const good = await server(0); t.after(() => good.stop());
  const refused = 'https://refuses.gov/p0', read = 'https://good.gov/p0';
  const r = (await verifyFacts(files([refused, read]), {
    fetchText: via({ 'refuses.gov': base, 'good.gov': good.base }), today: '2026-12-22',
    previous: { divorce: { facts: { [factKey(fact(refused))]: '2026-12-14' } } }, keepOnFetchError: true,
  })).divorce;
  const asked = await (await fetch(`${base}/asked`)).json() as string[];
  assert.equal(asked.length, 1, `asked ${asked.length} times`);
  assert.match(asked[0], /^curl\//, 'as what it is, not a browser');
  assert.equal(r.checked, 1, 'only the page that was read counts as checked');
  assert.deepEqual(r.byHand, { [refused]: { why: 'HTTP 403', facts: 1, last: '2026-12-14' } });
  assert.equal(r.facts[factKey(fact(refused))], '2026-12-14', 'its page stays up at its old date');
  assert.deepEqual(handList([r, r]), ['COULD NOT READ, OPEN BY HAND: 1 address, not checked in this run', `- ${refused} (HTTP 403; 2 facts, last read 2026-12-14)`]);
});

test('reading concurrently gives the same facts and the same stop lines, in the same order, as one at a time', async () => {
  const urls = [...pages('a.gov', 8), ...pages('b.gov', 8), ...pages('c.gov', 8)];
  const answer = (url: string) => {
    const n = Number(url.slice(url.lastIndexOf('p') + 1));
    if (n % 4 === 1) throw Error('FETCH_FAILED HTTP 503');
    return n % 4 === 2 ? 'the page no longer says it' : QUOTE;
  };
  const previous = { divorce: { facts: Object.fromEntries(urls.map((u) => [factKey(fact(u)), '2026-12-14'])) } };
  const run = (concurrency: number, perHost: number) => verifyFacts(files(urls), {
    fetchText: async (u) => { await new Promise((ok) => setTimeout(ok, Math.random() * 20)); return answer(u); },
    today: '2026-12-22', previous, keepOnFetchError: true, concurrency, perHost,
  });
  const one = await run(1, 1), many = await run(10, 2);
  assert.deepEqual(many, one);
  assert.equal(many.divorce.stops.filter((s) => s.includes('QUOTE_NOT_ON_PAGE')).length, 6, 'a page without the quote still drops the fact');
  assert.equal(many.divorce.stops.filter((s) => s.includes('FETCH_FAILED_KEPT')).length, 6, 'a fetch error still keeps the last check');
});

test('a run that hits its time limit writes what it honestly has and exits 3, not 0', () => {
  const out = mkdtempSync(join(tmpdir(), 'kmp-facts-'));
  try {
    const repo = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
    copyFileSync(repo('site/data/verified/tenant.json'), join(out, 'tenant.json'));
    // 1 ms: the limit fires before any server can answer, so this run reads nothing.
    const r = spawnSync(process.execPath, [repo('scripts/verify-facts.mjs'), '--folder', 'tenant', '--keep-on-fetch-error'], { env: { ...process.env, KMP_VERIFIED_DIR: out, KMP_FACTS_TIME_LIMIT_MS: '1' }, encoding: 'utf8', timeout: 60000 });
    assert.equal(r.status, 3, r.stdout + r.stderr);
    assert.match(r.stderr, /NAMED STOP \[TIME_LIMIT\] \d+ fact checks/);
    const now = JSON.parse(readFileSync(join(out, 'tenant.json'), 'utf8')), before = JSON.parse(readFileSync(repo('site/data/verified/tenant.json'), 'utf8'));
    for (const [k, date] of Object.entries(now.facts)) assert.equal(date, before.facts[k], 'an unread fact keeps its old date');
  } finally { rmSync(out, { recursive: true, force: true }); }
});

// The script itself, offline: curl is pointed at `proxy` and Node's fetch is made to fail, so only what
// the proxy answers can be read.
async function runScript(proxy: string, seeded: string[], urls: string[], args: string[]) {
  const dir = mkdtempSync(join(tmpdir(), 'kmp-facts-')), out = join(dir, 'verified');
  mkdirSync(join(dir, 'facts', 'divorce'), { recursive: true });
  mkdirSync(out);
  const facts = urls.map((u, i) => ({ ...fact(u), claim_en: `You may file after six months (${['first', 'second', 'third'][i]} rule).` }));
  writeFileSync(join(dir, 'facts', 'divorce', 'residency.json'), JSON.stringify({ folder: 'divorce', subtopic: 'residency', states: { TX: { facts } } }));
  for (const name of seeded) writeFileSync(join(out, name), JSON.stringify({ schema: 'kmp-verified-v1', folder: name.slice(0, -5), facts: Object.fromEntries(facts.map((f) => [factKey(f), '2026-12-14'])), stops: [] }));
  const before = Object.fromEntries(seeded.map((n) => [n, readFileSync(join(out, n), 'utf8')]));
  const script = fileURLToPath(new URL('../scripts/verify-facts.mjs', import.meta.url));
  const child = spawn(process.execPath, ['--import', 'data:text/javascript,globalThis.fetch=async()=>{throw Error("offline")}', script, ...args], {
    env: { ...process.env, KMP_FACTS_DIR: join(dir, 'facts'), KMP_VERIFIED_DIR: out, http_proxy: proxy, https_proxy: proxy, HTTPS_PROXY: proxy, ALL_PROXY: proxy, no_proxy: '', NO_PROXY: '' },
  });
  let stderr = '';
  child.stderr.on('data', (d) => (stderr += d));
  child.stdout.resume();
  const status = await new Promise<number | null>((ok) => child.on('close', ok));
  const after = Object.fromEntries(readdirSync(out).map((n) => [n, readFileSync(join(out, n), 'utf8')]));
  rmSync(dir, { recursive: true, force: true });
  return { status, stderr, before, after, facts };
}

test('every source unreachable is a named stop that writes, changes and deletes nothing', { timeout: 120000 }, async () => {
  // Port 9 on this machine refuses the connection: no source answers. A full run also reads the tool facts.
  for (const args of [['--keep-on-fetch-error'], []]) {
    const r = await runScript('http://127.0.0.1:9', ['divorce.json', 'tools.json'], pages('a.gov', 3), args);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /NAMED STOP \[NOTHING_READ\]/);
    assert.deepEqual(r.after, r.before, 'no manifest is rewritten, added or removed');
  }
});

test('one source read is enough to write the manifest', { timeout: 60000 }, async (t) => {
  const s = await server(0);
  t.after(() => s.stop());
  // http://, so curl sends the request for a.gov to the local server as its proxy.
  const r = await runScript(s.base, [], [0, 1, 2].map((i) => `http://a.gov/p${i}`), ['--folder', 'divorce']);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(Object.keys(JSON.parse(r.after['divorce.json']).facts).sort(), r.facts.map((f) => factKey(f)).sort());
});

test('a facts refresh started on a branch can never push to main', () => {
  const yml = readFileSync(new URL('../.github/workflows/facts-refresh.yml', import.meta.url), 'utf8');
  const pushing = yml.split(/\n      - /).filter((step) => step.includes('git push'));
  assert.equal(pushing.length, 1);
  assert.match(pushing[0], /\n        if: github\.ref == 'refs\/heads\/main'\n/);
});

test('a page that is still loading was not read; a finished page without the words drops the fact', async () => {
  const urls = pages('a.gov', 3), prev = { divorce: { facts: Object.fromEntries(urls.map((u) => [factKey(fact(u)), '2026-12-14'])) } };
  const run = async (text: string) => (await verifyFacts(files(urls), { fetchText: async () => text, previous: prev, keepOnFetchError: true, today: '2026-12-24' } as any)).divorce;
  const loading = await run('Court forms Menu Loading... Before you head to court');
  assert.equal(loading.checked, 0);
  assert.deepEqual(Object.values(loading.facts), ['2026-12-14', '2026-12-14', '2026-12-14']);
  assert.equal(handList([loading]).length, 4, 'all three addresses are listed to open by hand');
  const gone = await run('Court forms Menu Before you head to court');
  assert.equal(gone.checked, 3);
  assert.deepEqual(gone.facts, {});
  const there = await run(`Menu Loading... ${QUOTE}`);
  assert.deepEqual(Object.values(there.facts), ['2026-12-24', '2026-12-24', '2026-12-24']);
});
