import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main, postHtml, readPage, runLane, RETIRED_STOPS, SECRETS, WPCOM_SITE, type Page } from '../scripts/syndicate.mjs';

const page = (n: number): Page => ({ url: `https://keepmyproof.com/divorce/x/state-${n}`, path: `/divorce/x/state-${n}`, title: `Guide ${n}`,
  answer: 'Invented answer for a test page.', bullets: ['One', 'Two', 'Three'], sources: [], checked: null, kind: 'state', folder: 'divorce' });
const pages = [page(1), page(2), page(3)];

function fakeHttp(status = 200) {
  const calls: { url: string; body?: string; auth?: string }[] = [];
  const http = async (url: string, init: { body?: string; headers?: Record<string, string> }) => {
    calls.push({ url, body: init.body, auth: init.headers?.authorization });
    const out = /token/.test(url) ? { access_token: 'access' } : { id: `post-${calls.length}`, URL: `https://example.invalid/${calls.length}` };
    return { ok: status < 400, status, text: async () => JSON.stringify(out) };
  };
  return { http, posts: () => calls.filter(c => !/token/.test(c.url)), calls };
}

for (const lane of ['wordpress'] as const) {
  test(`${lane}: missing secret is a named stop with no network; then 1 a day, never the same page twice`, async () => {
    const env = Object.fromEntries(SECRETS[lane].map(k => [k, 'set']));
    const day1 = new Date('2026-11-09T15:00:00Z'), day1late = new Date('2026-11-10T04:00:00Z'), day2 = new Date('2026-11-10T15:00:00Z');

    const none = fakeHttp(), ledger: any[] = [];
    const stop = await runLane(lane, { pages, ledger, env: { ...env, [SECRETS[lane][0]!]: '' }, http: none.http as any, now: day1, dry: false });
    assert.equal(stop.stop?.code, 'KMP_WORDPRESS_NOT_SET_UP');
    assert.equal(none.calls.length, 0);
    assert.equal(ledger.length, 0);

    const f = fakeHttp();
    const first = await runLane(lane, { pages, ledger, env, http: f.http as any, now: day1, dry: false });
    assert.equal(first.posted, 1);
    // Same Central day (23:00 CT): the cap holds, nothing is sent.
    const again = await runLane(lane, { pages, ledger, env, http: f.http as any, now: day1late, dry: false });
    assert.equal(again.posted, 0);
    assert.equal(f.posts().length, 1);
    // Next day: the next page, never page 1 again.
    await runLane(lane, { pages, ledger, env, http: f.http as any, now: day2, dry: false });
    assert.equal(f.posts().length, 2);
    assert.deepEqual(ledger.map(e => e.url), [pages[0]!.url, pages[1]!.url]);
    const sent = f.posts().map(p => JSON.parse(p.body!).content as string);
    assert.ok(sent[0]!.includes(`href="${pages[0]!.url}"`) && sent[1]!.includes(`href="${pages[1]!.url}"`));
  });
}

test('wordpress: one stored bearer token, no token call, posts only to keepmyproof.wordpress.com', async () => {
  assert.deepEqual(SECRETS.wordpress, ['KMP_WPCOM_ACCESS_TOKEN']);
  const f = fakeHttp(), ledger: any[] = [];
  const r = await runLane('wordpress', { pages, ledger, env: { KMP_WPCOM_ACCESS_TOKEN: 'stored-token' }, http: f.http as any, now: new Date('2026-11-09T15:00:00Z'), dry: false });
  assert.equal(r.posted, 1);
  assert.equal(f.calls.length, 1);
  assert.equal(WPCOM_SITE, 'keepmyproof.wordpress.com');
  assert.equal(f.calls[0]!.url, 'https://public-api.wordpress.com/rest/v1.1/sites/keepmyproof.wordpress.com/posts/new');
  assert.equal(f.calls[0]!.auth, 'Bearer stored-token');
  assert.ok(!f.calls.some(c => /oauth2\/token|grant_type|password/.test(c.url + (c.body ?? ''))));
});

for (const status of [401, 403]) {
  test(`wordpress: a ${status} on the stored token is the named stop WPCOM_TOKEN_REFUSED, nothing logged as posted`, async () => {
    const f = fakeHttp(status), ledger: any[] = [];
    const r = await runLane('wordpress', { pages, ledger, env: { KMP_WPCOM_ACCESS_TOKEN: 'revoked' }, http: f.http as any, now: new Date('2026-11-09T15:00:00Z'), dry: false });
    assert.equal(r.stop?.code, 'WPCOM_TOKEN_REFUSED');
    assert.equal(r.posted, 0);
    assert.equal(ledger.length, 0);
  });
}

test('wordpress: a 500 is still a refused post (red run), not a token stop', async () => {
  const f = fakeHttp(500), ledger: any[] = [];
  const r = await runLane('wordpress', { pages, ledger, env: { KMP_WPCOM_ACCESS_TOKEN: 't' }, http: f.http as any, now: new Date('2026-11-09T15:00:00Z'), dry: false });
  assert.equal(r.state, 'post_refused');
  assert.equal(r.stop, undefined);
});

// A built state page in the shape site/build.mjs writes since 25 Nov 2026 (#81): its only list of plain
// text is the sourced facts (<ul class="facts">, each with a "[n]" source mark); every plain <ul> is links.
const statePage = (path = '/divorce/child-support-guidelines/ohio') => `<html><head><link rel="canonical" href="https://keepmyproof.com${path}"></head><body>
<main><nav class="crumbs"><a href="/">Home</a></nav><h1>How child support works in Ohio</h1>
<p class="definition answer">Ohio child support ends at 18. Support continues up to age 19 in high school.</p>
<h2>What the official sources say</h2><ul class="facts"><li>Ohio child support ends at 18. <a href="https://court.example/a" rel="noopener" aria-label="Court A">[1]</a></li><li>Support continues up to age 19 in high school. <a href="https://court.example/a" rel="noopener" aria-label="Court A">[1]</a></li><li>The worksheet divides cash medical support by income share. <a href="https://court.example/b" rel="noopener" aria-label="Court B">[2]</a></li></ul>
<p class="sub">Sources:</p><ol class="sources"><li><a href="https://court.example/a">Court A</a></li><li><a href="https://court.example/b">Court B</a></li></ol>
<h2>More for Ohio</h2><ul><li><a href="/divorce/custody-and-parenting-plans/ohio">Custody in Ohio</a></li><li><a href="/divorce/divorce-records/ohio">Divorce records in Ohio</a></li><li><a href="/divorce-document-checklist">Checklist</a></li></ul>
<ul class="links"><li><a href="/divorce/child-support-guidelines/indiana">Indiana</a></li></ul></main></body></html>`;

test('a built state page is queued: its sourced facts are the list, without the [n] marks (run 47162960073: 7 pages, nothing posted)', () => {
  const p = readPage(statePage());
  assert.ok(p, 'the state page was not read as a guide');
  assert.equal(p.kind, 'state');
  assert.equal(p.folder, 'divorce');
  assert.deepEqual(p.bullets, ['Ohio child support ends at 18.', 'Support continues up to age 19 in high school.', 'The worksheet divides cash medical support by income share.']);
  assert.deepEqual(p.sources, ['Court A', 'Court B']);
});

test('a post never lists a fact its opening answer already says', () => {
  const html = postHtml(readPage(statePage())!);
  assert.equal(html.split('Ohio child support ends at 18.').length - 1, 1, html);
  assert.match(html, /<li>The worksheet divides cash medical support by income share\.<\/li>/);
  assert.ok(!/\[\d\]/.test(html), 'a [n] source mark reached the post');
});

test('a lane set up with room today and every queued page already posted exits 1 by name, never a quiet green day', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kmp-synd-')), dist = join(dir, 'dist'), ledgerPath = join(dir, 'ledger.json');
  mkdirSync(join(dist, 'divorce/child-support-guidelines'), { recursive: true });
  writeFileSync(join(dist, 'divorce/child-support-guidelines/ohio.html'), statePage());
  const url = 'https://keepmyproof.com/divorce/child-support-guidelines/ohio';
  writeFileSync(ledgerPath, JSON.stringify(['blogger', 'wordpress'].map(lane => ({ lane, url, day: '2026-11-24', at: '2026-11-24T15:00:00Z', id: 'x' }))));
  const env = Object.fromEntries(SECRETS.wordpress.map(k => [k, 'set']));
  const f = fakeHttp(), lines: string[] = [];
  const code = await main({ argv: [], env, http: f.http as any, now: new Date('2026-12-03T17:29:00Z'), dist, ledgerPath, log: (l: string) => lines.push(l) });
  assert.equal(code, 1, lines.join('\n'));
  assert.ok(lines.some(l => l.startsWith('NAMED STOP [SYNDICATE_QUEUE_EMPTY] wordpress')), lines.join('\n'));
  assert.equal(f.posts().length, 0);
});

test('Blogger is retired: a full run never calls Google even with old Blogger secrets, closes its old rows, and --lane blogger is refused', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kmp-synd-')), dist = join(dir, 'dist'), ledgerPath = join(dir, 'ledger.json');
  mkdirSync(join(dist, 'divorce/child-support-guidelines'), { recursive: true });
  writeFileSync(join(dist, 'divorce/child-support-guidelines/ohio.html'), statePage());
  const env = { KMP_WPCOM_ACCESS_TOKEN: 'set', BOSS_OPEN_LOOPS_TOKEN: 'set', KMP_BLOGGER_CLIENT_ID: 'set', KMP_BLOGGER_CLIENT_SECRET: 'set', KMP_BLOGGER_REFRESH_TOKEN: 'set', KMP_BLOGGER_BLOG_ID: 'set' };
  const f = fakeHttp(), lines: string[] = [];
  const code = await main({ argv: [], env, http: f.http as any, now: new Date('2026-12-11T15:00:00Z'), dist, ledgerPath, log: (l: string) => lines.push(l) });
  assert.equal(code, 0, lines.join('\n'));
  const host = (u: string) => new URL(u).hostname;
  assert.ok(!f.calls.some(c => /(^|\.)googleapis\.com$/.test(host(c.url))), f.calls.map(c => c.url).join('\n'));
  assert.equal(f.calls.filter(c => host(c.url) === 'public-api.wordpress.com').length, 1);
  const cleared = f.calls.filter(c => new URL(c.url).pathname.endsWith('/open-loops/intake')).map(c => JSON.parse(c.body!)).filter(b => b.cleared).map(b => b.stop);
  for (const code of RETIRED_STOPS) assert.ok(cleared.includes(code), `${code} not closed: ${cleared}`);

  const g = fakeHttp(), out: string[] = [];
  assert.equal(await main({ argv: ['--lane', 'blogger'], env, http: g.http as any, dist, ledgerPath, log: (l: string) => out.push(l) }), 1);
  assert.ok(out.some(l => l.startsWith('NAMED STOP [SYNDICATE_BAD_LANE] blogger')), out.join('\n'));
  assert.equal(g.calls.length, 0);
});
