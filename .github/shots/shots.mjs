// Throwaway (branch work/kmp-answers-shots only): render the built site, measure overflow, take pictures.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(join(process.env.PW_DIR, 'noop.js'));
const { chromium, webkit } = require('playwright');
const DIST = join(process.cwd(), 'site/dist');
const OUT = join(process.cwd(), 'shots');
mkdirSync(OUT, { recursive: true });
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', png: 'image/png', svg: 'image/svg+xml', webmanifest: 'application/manifest+json' };

const server = createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const found = [p, `${p}.html`, join(p, 'index.html')].map((x) => join(DIST, x)).find((x) => existsSync(x) && statSync(x).isFile());
  if (!found) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[found.split('.').pop()] ?? 'application/octet-stream' });
  res.end(readFileSync(found));
}).listen(4173);

const PAGES = {
  'apt-en': '/tenant/apartment-condition-app',
  'apt-es': '/es/inquilinos/app-estado-apartamento',
  'apt-zh': '/zh/tenant/apartment-condition-app',
  'apt-ko': '/ko/tenant/apartment-condition-app',
  'inv-en': '/home-inventory/app',
  'hub-en': '/tenant-move-in-move-out-checklist',
  'hub-es': '/es/lista-inquilino-entrada-salida',
};
const inventory = readFileSync(join(process.cwd(), 'site/landings-tenant.mjs'), 'utf8').match(/id: 'home-inventory-app',.*?es: '([^']+)'/)[1];
Object.assign(PAGES, { 'inv-es': inventory, 'inv-zh': '/zh/home-inventory/app', 'inv-ko': '/ko/home-inventory/app' });

let bad = 0;
for (const [engine, type, widths] of [['chromium', chromium, [320, 390, 768]], ['webkit', webkit, [320, 390]]]) {
  const browser = await type.launch();
  for (const width of widths) for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width, height: 740 }, colorScheme: scheme });
    const tab = await ctx.newPage();
    const errors = [];
    tab.on('pageerror', (e) => errors.push(e.message));
    for (const [name, path] of Object.entries(PAGES)) {
      const res = await tab.goto(`http://127.0.0.1:4173${path}`, { waitUntil: 'load' });
      if (res.status() !== 200) { console.log(`MISSING ${path} ${res.status()}`); bad++; continue; }
      const m = await tab.evaluate(() => {
        const w = document.documentElement.clientWidth;
        const tables = [...document.querySelectorAll('table')].map((t) => {
          let scrolls = false;
          for (let e = t; e && e !== document.body; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) scrolls = true;
          const off = [...t.querySelectorAll('th,td')].filter((c) => { const r = c.getBoundingClientRect(); return r.width && r.right > w + 1; }).length;
          return { cls: t.className, scrolls, off };
        });
        return { over: document.documentElement.scrollWidth - w, h1: document.querySelectorAll('h1').length, tables };
      });
      const stacked = m.tables.filter((t) => t.cls.includes('stack'));
      const fail = m.over > 0 || m.h1 !== 1 || stacked.some((t) => t.off || (width < 560 && t.scrolls));
      if (fail) bad++;
      console.log(`${fail ? 'BAD ' : 'ok  '}${engine} ${width} ${scheme} ${name} overflow=${m.over} h1=${m.h1} tables=${JSON.stringify(m.tables)}`);
      const wanted = engine === 'chromium' && (width === 320 || (width === 390 && scheme === 'light') || (width === 768 && scheme === 'light'));
      if (!wanted || /zh|ko/.test(name) && !(width === 320 && scheme === 'light')) continue;
      await tab.screenshot({ path: join(OUT, `${name}-${width}-${scheme}-top.png`) });
      if (name.startsWith('hub')) {
        const link = tab.locator(`a[href*="${name === 'hub-en' ? 'apartment-condition-app' : 'app-estado-apartamento'}"]`).first();
        await link.scrollIntoViewIfNeeded();
        await tab.screenshot({ path: join(OUT, `${name}-${width}-${scheme}-link.png`) });
        continue;
      }
      const n = await tab.locator('table.stack').count();
      for (let i = 0; i < n; i++) await tab.locator('table.stack').nth(i).screenshot({ path: join(OUT, `${name}-${width}-${scheme}-table${i + 1}.png`) });
    }
    if (errors.length) { console.log(`ERRORS ${engine} ${width} ${scheme} ${errors.join(' | ')}`); bad++; }
    await ctx.close();
  }
  await browser.close();
}
server.close();
console.log(`SHOTS_DONE bad=${bad}`);
process.exit(bad ? 1 : 0);
