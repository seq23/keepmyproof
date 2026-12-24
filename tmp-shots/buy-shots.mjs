// Pictures and measurements of the buy screen from the scratch web build. Usage: node buy-shots.mjs <tag>
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const tag = process.argv[2], dist = process.argv[3], out = `buy-${tag}`;
mkdirSync(out, { recursive: true });
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.png': 'image/png', '.json': 'application/json' };
const server = createServer((q, r) => {
  let f = join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!existsSync(f) || f.endsWith('/')) f = join(dist, 'index.html');
  r.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }); r.end(readFileSync(f));
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const grow = ([scale, capBuy]) => {
  const els = [...document.querySelectorAll('div[dir],span,input,textarea')].filter(e => e.innerText || e.value);
  const was = els.map(e => { const c = getComputedStyle(e); let f = parseFloat(c.fontSize), l = parseFloat(c.lineHeight); if (e.grown && Math.abs(e.grown[2] - f) < 0.1) { [f, l] = e.grown; } return [e, f, l]; });
  for (const [e, f, l] of was) { const k = f === 21 || (capBuy && e.closest('[data-testid="kmp-buy"]')) ? Math.min(scale, 1.6) : scale; e.style.fontSize = `${f * k}px`; e.grown = [f, l, f * k]; if (l) e.style.lineHeight = `${l * k}px`; }
};
const cases = [];
for (const n of [5, 25]) for (const lang of ['en', 'es']) for (const dark of [false, true]) cases.push({ n, lang, dark, w: 390, h: 844, scale: 1 });
for (const lang of ['en', 'es']) for (const [scale, n] of [[1, 5], [2, 5], [3.1, 5], [3.1, 25]]) cases.push({ n, lang, dark: false, w: 320, h: 568, scale });
try {
  for (const c of []) {
    const name = `${c.n === 25 ? '25-kept' : 'buy'}-${c.lang}-${c.dark ? 'dark' : 'light'}-${c.w}-x${c.scale}`;
    const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 2, colorScheme: c.dark ? 'dark' : 'light', locale: 'en-US' });
    const p = await ctx.newPage(); p.setDefaultTimeout(60000);
    await p.goto(`${base}?n=${c.n}`);
    await p.getByText('Preview only: skip to a sample vault').click();
    await p.getByTestId('kmp-tabs').waitFor();
    if (c.lang === 'es') { await p.getByTestId('kmp-tab-settings').click(); await p.getByText('Español', { exact: false }).first().click(); await p.getByTestId('kmp-tab-home').click(); }
    await p.getByTestId('kmp-plan').getByRole('button').click();
    await p.getByTestId('kmp-buy').waitFor(); await p.waitForTimeout(600);
    if (c.scale > 1) await p.evaluate(grow, [c.scale, tag === 'after']);
    await p.waitForTimeout(200);
    const m = await p.evaluate(() => {
      const b = document.querySelector('[data-testid="kmp-buy"]').getBoundingClientRect(), wide = [...document.querySelectorAll('div[dir]')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.innerText.slice(0, 40));
      return { buyTop: Math.round(b.top), buyBottom: Math.round(b.bottom), buyHeight: Math.round(b.height), view: innerHeight, screensDown: +(b.bottom / innerHeight).toFixed(2), tooWide: wide };
    });
    console.log(name, JSON.stringify(m));
    await p.screenshot({ path: `${out}/${name}.png` });
    await p.getByTestId('kmp-buy').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/${name}-button.png` });
    if (c.w === 320) {
      await p.getByTestId('kmp-buy').click(); await p.getByTestId('kmp-store-note').waitFor(); await p.waitForTimeout(900);
      const seen = await p.evaluate(() => { const r = document.querySelector('[data-testid="kmp-store-note"]').getBoundingClientRect(), f = document.querySelector('[data-testid="kmp-footer"]')?.getBoundingClientRect(); return { answerTop: Math.round(r.top), roomEnds: Math.round(f ? f.top : innerHeight) }; });
      console.log(name, 'after the tap', JSON.stringify(seen)); await p.screenshot({ path: `${out}/${name}-answer.png` });
    }
    await ctx.close();
  }
  for (const lang of ['en', 'es']) for (const [w, h, scale, dark] of [[390, 844, 1, false], [390, 844, 1, true], [320, 568, 3.1, false]]) {
    const at = `${lang}-${dark ? 'dark' : 'light'}-${w}-x${scale}`, wide = () => [...document.querySelectorAll('div[dir]')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.innerText.slice(0, 40));
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light', locale: lang === 'es' ? 'es-MX' : 'en-US' });
    const p = await ctx.newPage(); p.setDefaultTimeout(60000);
    await p.goto(`${base}?n=24`);
    const skip = p.getByText('Preview only: skip to a sample vault'); await skip.waitFor(); await p.waitForTimeout(600);
    if (scale > 1) await p.evaluate(grow, [scale, true]);
    await p.screenshot({ path: `${out}/first-${at}.png` });
    console.log('first', at, JSON.stringify({ tooWide: await p.evaluate(wide), buttons: await p.evaluate(() => [...document.querySelectorAll('[role=button]')].map(b => { const r = b.getBoundingClientRect(); return [b.innerText.slice(0, 30), Math.round(r.top), Math.round(r.bottom)]; })) }));
    const first = p.getByText(lang === 'es' ? 'El depósito' : 'The deposit.', { exact: false }).first(); await first.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/first-${at}-line1.png` });
    await skip.click(); await p.getByTestId('kmp-tabs').waitFor();
    if (lang === 'es') { await p.getByTestId('kmp-tab-settings').click(); await p.getByText('Español', { exact: false }).first().click(); await p.getByTestId('kmp-tab-home').click(); }
    await p.getByTestId('kmp-add').first().click(); await p.getByTestId('kmp-pickPhoto').click(); await p.getByTestId('kmp-over-free').waitFor(); await p.waitForTimeout(600);
    const box = id => p.evaluate(i => { const r = document.querySelector(`[data-testid="${i}"]`).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), innerHeight]; }, id);
    if (scale > 1) await p.evaluate(grow, [scale, true]);
    await p.getByTestId('kmp-over-free').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/too-many-add-${at}.png` });
    console.log('too many, Add', at, 'save', JSON.stringify(await box('kmp-save')), JSON.stringify(await p.evaluate(wide)));
    await p.getByTestId('kmp-save').click(); await p.getByTestId('kmp-buy').waitFor(); await p.waitForTimeout(600);
    if (scale > 1) await p.evaluate(grow, [scale, true]);
    console.log('too many, Plus', at, 'buy', JSON.stringify(await box('kmp-buy')), 'line 16', JSON.stringify(await box('kmp-over-free')), JSON.stringify(await p.evaluate(wide)));
    await p.screenshot({ path: `${out}/too-many-plus-${at}.png` });
    await p.getByTestId('kmp-over-free').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/too-many-plus-${at}-line16.png` });
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
