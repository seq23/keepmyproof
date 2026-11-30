// STORE SCREENSHOT DEMO ART (Mac, local, light: one headless Chrome render per picture). Writes the invented papers the
// store-screenshot vault holds (scripts/store/demo-vault.ts) to scripts/store/demo/*.jpg: receipts, a text thread, a
// bill and a pay stub. Every name, number, place and amount is made up (AGENTS.md: sample data is invented; the repo is
// public). The photos beside them (puppies, sunset, fern, ceiling-stain, sofa) are CC0 / public-domain pictures from
// Wikimedia Commons, listed in scripts/store/demo/SOURCES.md.
//   node scripts/store/demo-art.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = resolve(import.meta.dirname, '../..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(join(tmpdir(), 'kmp-art-'));
const paper = (w, h, body, bg = '#ECEAE4') => ({ w, h, html: `<!doctype html><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}
body{width:${w}px;height:${h}px;overflow:hidden;background:${bg};font:22px/1.35 -apple-system,Helvetica,Arial,sans-serif;color:#222}
.sheet{position:absolute;inset:40px 70px;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:40px 38px;transform:rotate(-1.2deg)}
.mono{font-family:Menlo,monospace;font-size:19px}.r{text-align:right}.c{text-align:center}.b{font-weight:700}hr{border:0;border-top:2px dashed #999;margin:14px 0}
table{width:100%;border-collapse:collapse}td{padding:3px 0}</style>${body}` });
const ART = {
  'receipt-tv': paper(640, 900, `<div class="sheet mono"><div class="c b" style="font-size:24px">BRIGHTWAY HOME ELECTRONICS</div><div class="c">Store 0417 · Example Ave</div><hr>
    <table><tr><td>55" 4K TV  QX55-R</td><td class="r">499.99</td></tr><tr><td>Serial QX5R-7731-0046</td><td></td></tr><tr><td>Wall mount kit</td><td class="r">39.99</td></tr>
    <tr><td>HDMI cable 2m</td><td class="r">12.99</td></tr></table><hr><table><tr><td>Subtotal</td><td class="r">552.97</td></tr><tr><td>Tax</td><td class="r">51.15</td></tr>
    <tr class="b"><td>TOTAL</td><td class="r">604.12</td></tr></table><hr><div>07/04/2026  14:22</div><div>VISA ****0000</div><div class="c" style="margin-top:18px">KEEP FOR WARRANTY</div></div>`),
  'receipt-deposit': paper(640, 900, `<div class="sheet"><div class="b" style="font-size:28px">Security Deposit Receipt</div><div style="color:#666">Birchwood Terrace Apartments (sample)</div><hr>
    <p>Received from: <b>Resident, Unit 4B</b></p><p>Amount: <b>$1,250.00</b></p><p>For: security deposit</p><p>Date: 06/01/2026</p><p>Paid by: money order #000123</p><hr>
    <p style="color:#666;font-size:18px">Deposit held per lease section 7. Move-in checklist attached.</p><p style="margin-top:40px;font-family:'Snell Roundhand',cursive;font-size:34px">J. Manager</p></div>`),
  'texts': paper(640, 1000, `<div style="position:absolute;inset:0;background:#fff;padding:60px 28px;font-size:23px">
    <div class="c" style="color:#888;font-size:17px;margin-bottom:20px">Thu, Nov 12 · 6:41 PM</div>
    ${[['l', 'Can we swap weekends this month? I have a work trip the 21st.'], ['r', 'That works. I\'ll take the 21st, you take the 28th.'], ['l', 'Thank you. I\'ll drop the kids at school Friday.'], ['r', 'Sounds good. Pickup 5:30 at school.'], ['l', '👍']]
      .map(([s, t]) => `<div style="display:flex;justify-content:${s === 'l' ? 'flex-start' : 'flex-end'};margin:10px 0"><div style="max-width:72%;padding:14px 18px;border-radius:22px;background:${s === 'l' ? '#E9E9EB' : '#34A853'};color:${s === 'l' ? '#111' : '#fff'}">${t}</div></div>`).join('')}</div>`),
  'bill-electric': paper(640, 900, `<div class="sheet"><div class="b" style="font-size:26px;color:#1f5f8b">Riverbend Power &amp; Light (sample)</div><div style="color:#666">Statement date 11/05/2026</div><hr>
    <table><tr><td>Previous balance</td><td class="r">$118.40</td></tr><tr><td>Payment received</td><td class="r">-$118.40</td></tr><tr><td>Electric service 10/03–11/02</td><td class="r">$96.12</td></tr>
    <tr><td>Delivery charge</td><td class="r">$14.80</td></tr><tr class="b"><td>Amount due</td><td class="r">$110.92</td></tr></table><hr>
    <div style="display:flex;gap:6px;align-items:flex-end;height:180px;margin-top:20px">${[60, 72, 90, 120, 140, 132, 98, 80, 70, 66, 74, 88].map(h => `<div style="flex:1;height:${h}px;background:#9cc3dc"></div>`).join('')}</div>
    <div style="color:#666;font-size:17px">Usage, last 12 months</div><p class="b" style="margin-top:16px">Due 11/25/2026</p></div>`),
  'paystub': paper(640, 900, `<div class="sheet"><div class="b" style="font-size:26px">Earnings Statement</div><div style="color:#666">Example Logistics Co. (sample) · Pay date 10/15/2026</div><hr>
    <table><tr class="b"><td>Earnings</td><td class="r">Hours</td><td class="r">Amount</td></tr><tr><td>Regular</td><td class="r">72.00</td><td class="r">1,440.00</td></tr>
    <tr><td>Overtime</td><td class="r">6.50</td><td class="r">195.00</td></tr><tr class="b"><td>Gross pay</td><td></td><td class="r">1,635.00</td></tr></table><hr>
    <table><tr><td>Federal tax</td><td class="r">-142.10</td></tr><tr><td>Social Security</td><td class="r">-101.37</td></tr><tr><td>Medicare</td><td class="r">-23.71</td></tr>
    <tr class="b"><td>Net pay</td><td class="r">1,367.82</td></tr></table></div>`),
  'rent-receipt': paper(640, 1000, `<div style="position:absolute;inset:0;background:#fff;padding:90px 40px;text-align:center">
    <div style="width:110px;height:110px;border-radius:55px;background:#0B6E4F;color:#fff;font-size:70px;line-height:110px;margin:0 auto">✓</div>
    <div class="b" style="font-size:34px;margin-top:28px">Payment sent</div><div style="font-size:56px;font-weight:700;margin-top:16px">$1,250.00</div>
    <div style="color:#666;margin-top:10px">November rent · Unit 4B</div><hr style="margin:40px 0"><table style="text-align:left"><tr><td>Date</td><td class="r">Nov 1, 2026 · 8:03 AM</td></tr>
    <tr><td>To</td><td class="r">Birchwood Terrace (sample)</td></tr><tr><td>Confirmation</td><td class="r">RX-20261101-0000</td></tr></table></div>`),
};
for (const [name, { w, h, html }] of Object.entries(ART)) {
  const f = join(tmp, `${name}.html`), png = join(tmp, `${name}.png`), out = join(ROOT, 'scripts/store/demo', `${name}.jpg`);
  writeFileSync(f, html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, `--screenshot=${png}`, `file://${f}`], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '72', png, '--out', out], { stdio: 'ignore' });
}
rmSync(tmp, { recursive: true, force: true });
console.log(`demo-art: ${Object.keys(ART).length} invented papers written to scripts/store/demo/.`);
