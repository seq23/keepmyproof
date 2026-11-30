// THE STORE SCREENSHOT WALK (.github/workflows/store-shots.yml; never on the Mac). Puts the store-screenshot vault
// (scripts/store/demo-vault.ts) into the gate build of this commit on a booted Simulator, opens it in one language, walks
// the screens the store set shows and saves each one as the Simulator drew it (simctl io screenshot, the device's full
// pixel size). The words around them are added later by scripts/store/compose-shots.mjs.
//   tsx scripts/store/shots.ts --udid <udid> --app <gate KeepMyProof.app> --lang <en|es|zh|ko> --out <dir>
// Writes <out>/<name>.png for every screen in WALK (and <name>-b.png, the same screen scrolled down), <out>/walk.log.
// Rule 0: exits 1 when any screen the store set needs was not saved (NAMED STOP SHOT_MISSING), never 0 having saved none.
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { BID, Sim, run, type TestError } from '../device-gate/sim';
import { Ui, byId, type El } from '../device-gate/ui';
import { makeDemo, CODE, SEARCH } from './demo-vault';
import { copy } from '../../src/strings';

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const udid = arg('--udid'), app = arg('--app'), lang = arg('--lang') as 'en' | 'es' | 'zh' | 'ko', out = resolve(arg('--out') ?? 'shots');
if (!udid || !app || !['en', 'es', 'zh', 'ko'].includes(lang)) throw Error('usage: shots.ts --udid <udid> --app <app> --lang <en|es|zh|ko> --out <dir>');
mkdirSync(out, { recursive: true });
const log = (s: string) => { const l = `${new Date().toISOString().slice(11, 19)} ${s}`; console.log(l); appendFileSync(join(out, 'walk.log'), l + '\n'); };
const sim = new Sim(udid, log), ui = new Ui(sim, join(out, 'trees'), log);
const t = copy(lang);
const LOCALE = { en: 'en_US', es: 'es_US', zh: 'zh_CN', ko: 'ko_KR' }[lang];
const wait = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const on = (els: El[], s: string) => els.some(e => e.id === `kmp-screen-${s}`);
const view = () => ui.tree().find(e => e.id.startsWith('kmp-screen-'))?.box;

/** The screen as drawn, after the app has settled (no busy pill). */
function save(name: string) {
  ui.waitFor(els => !byId(els, 'kmp-busy'), 30_000, 'the app to settle', false); wait(900);
  sim.screenshot(join(out, `${name}.png`)); ui.saveTree(join(out, 'trees', `${name}.json`));
  log(`saved ${name}`);
}
/** Scrolls the open screen down by `share` of its height (a slow drag in the left margin, no fling). */
function scroll(share: number) {
  const v = view(); if (!v) return;
  const x = v.x1 + 10, dy = Math.round((v.y2 - v.y1) * share), y0 = Math.round(v.y1 + (v.y2 - v.y1) * 0.85);
  run('axe', ['swipe', '--start-x', String(x), '--start-y', String(y0), '--end-x', String(x), '--end-y', String(y0 - dy), '--duration', '1.5', '--udid', udid!]);
  wait(1500);
}
function go(id: string, screen: string) { ui.tap(id); ui.waitFor(els => on(els, screen), 30_000, `the ${screen} screen`); }
function home() { for (let k = 0; k < 4 && !on(ui.tree(), 'home'); k++) { const els = ui.tree(); ui.tap(byId(els, 'kmp-tabs') ? 'kmp-tab-home' : 'kmp-back'); wait(800); } }

// Each step saves one or more screens; a failed step is logged and the walk goes on to the next.
const WALK: [string, () => void][] = [
  ['lock', () => save('lock')],
  ['unlock', () => { ui.type('kmp-passcode', CODE, true); ui.tap('kmp-unlock'); ui.waitFor(els => on(els, 'home'), 60_000, 'Home'); }],
  ['home', () => { save('home'); scroll(0.45); save('home-b'); }],
  ['private', () => { home(); go('kmp-folder-private', 'folder'); save('private'); scroll(0.5); save('private-b'); }],
  ['divorce', () => { home(); go('kmp-folder-divorce-prep', 'folder'); save('divorce'); scroll(0.5); save('divorce-b'); }],
  ['pdf', () => { if (!on(ui.tree(), 'folder')) { home(); go('kmp-folder-divorce-prep', 'folder'); } go('kmp-folderPdf', 'pdf'); save('pdf'); }],
  ['detail', () => { home(); go('kmp-folder-tenant-repairs-deposit', 'folder'); save('tenant'); scroll(0.5); save('tenant-b'); go('kmp-open', 'detail'); save('detail'); scroll(0.4); save('detail-b'); }],
  ['inventory', () => { home(); go('kmp-folder-home-inventory', 'folder'); save('inventory'); scroll(0.5); save('inventory-b'); }],
  ['add', () => { home(); go('kmp-add', 'add'); save('add'); scroll(0.5); save('add-b'); ui.tap('kmp-back'); wait(800); }],
  ['search', () => {
    home(); const box = t('search'), q = SEARCH[lang];
    if (/^[\x20-\x7e]+$/.test(q)) ui.type(box, q);
    else {
      // AXe types US-keyboard characters only: the word goes on the Simulator's pasteboard and is pasted from the box's menu.
      run('xcrun', ['simctl', 'pbcopy', udid!], { input: q });
      const p = ui.clearPoint(box); ui.tapPoint(p.x, p.y, 'focus-search'); wait(600); ui.tapPoint(p.x, p.y, 'menu-search');
      const paste = ui.waitFor(els => els.find(e => ['Paste', 'Pegar', '粘贴', '붙여넣기'].includes(e.text)), 10_000, 'the Paste menu', false);
      if (!paste) throw Error('SEARCH_PASTE_MENU_MISSING');
      ui.tapPoint(Math.round((paste.box.x1 + paste.box.x2) / 2), Math.round((paste.box.y1 + paste.box.y2) / 2), 'paste');
      ui.waitFor(els => byId(els, box)?.value === q, 10_000, 'the search box to hold the word');
    }
    // The keyboard closes with a tap on the title; the results are under the box.
    const h = byId(ui.tree(), 'kmp-heading'); if (h) ui.tapPoint(Math.round((h.box.x1 + h.box.x2) / 2), Math.round((h.box.y1 + h.box.y2) / 2), 'close-keyboard');
    wait(800); save('search'); scroll(0.3); save('search-b');
  }],
  ['backup', () => { home(); go('kmp-tab-backup', 'backup'); save('backup'); scroll(0.45); save('backup-b'); }],
  ['settings', () => { go('kmp-tab-settings', 'settings'); save('settings'); scroll(0.45); save('settings-b'); }],
];
const NEEDED = ['lock', 'home', 'private', 'divorce', 'pdf', 'detail', 'add', 'search', 'backup', 'settings'];

async function main() {
  const fx = join(out, '..', `.fixture-${lang}`);
  const m = await makeDemo(fx, lang); log(`demo vault: ${m.items} items in ${lang}`);
  sim.freshInstall(resolve(app!));
  // The vault and its Keychain entries, Plus shown as owned (src/gate.ts), Face ID not enrolled (the lock screen keeps
  // its "Use Face ID" button instead of the system sheet), a clean status bar.
  const { cpSync, readFileSync } = await import('node:fs');
  const data = sim.container();
  cpSync(join(fx, 'vault'), join(data, 'Documents', 'vault'), { recursive: true });
  writeFileSync(join(sim.gateDir(), 'keychain.json'), readFileSync(join(fx, 'keychain.json')));
  writeFileSync(join(sim.gateDir(), 'plus'), 'store screenshots');
  sim.enrollFaceId(false);
  sim.simctl(['status_bar', udid!, 'override', '--time', '9:41', '--dataNetwork', 'wifi', '--wifiMode', 'active', '--wifiBars', '3',
    '--cellularMode', 'active', '--cellularBars', '4', '--batteryState', 'charged', '--batteryLevel', '100'], false);
  sim.terminate();
  sim.simctl(['launch', udid!, BID, '-AppleLanguages', `(${lang === 'zh' ? 'zh-Hans' : lang})`, '-AppleLocale', LOCALE]);
  ui.waitFor(els => on(els, 'lock'), 120_000, 'the lock screen');
  wait(4000); // the automatic Face ID try ends (not enrolled) and the screen is still
  for (const [name, step] of WALK) {
    try { step(); } catch (e) { log(`STEP FAILED ${name}: ${(e as Error | TestError).message}`); sim.screenshot(join(out, `failed-${name}.png`)); ui.saveTree(join(out, 'trees', `failed-${name}.json`)); }
  }
  const missing = NEEDED.filter(n => !existsSync(join(out, `${n}.png`)));
  if (missing.length) { log(`NAMED STOP [SHOT_MISSING] ${lang}: ${missing.join(', ')}`); process.exit(1); }
  log(`store shots ${lang}: ${NEEDED.length} screens saved`);
}
void main().catch(e => { log(`NAMED STOP [SHOT_WALK_FAILED] ${(e as Error).message}`); process.exit(1); });
