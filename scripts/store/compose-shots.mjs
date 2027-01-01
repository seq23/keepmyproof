// STORE SCREENSHOTS, FINISHED (Mac, local and light: one headless Chrome render per picture; nothing is sent anywhere).
// Puts each raw Simulator screen from the store-shots workflow (.github/workflows/store-shots.yml, artifact
// store-shots-iphone / store-shots-ipad) under its headline (scripts/store/shot-copy.mjs) in the KeepMyProof look
// (design-keepmyproof: archive background, Noto Serif 700 headline, lockbox green rule, brass seal):
//   store/app-store/<lang>/iphone-NN.png  1320 x 2868 (6.9" iPhone)  x10
//   store/app-store/<lang>/ipad-NN.png    2048 x 2732 (13" iPad)     x10
//   store/play/<lang>/phone-NN.png        1080 x 1920 (phone, 9:16)  x8, from the iPhone screens, status bar cut
//   node scripts/store/compose-shots.mjs <raw dir holding iphone/<lang>/ and ipad/<lang>/> <CJK font dir> [--pick name=variant ...]
// The CJK font dir holds NotoSerifSC-Bold.otf, NotoSerifKR-Bold.otf, NotoSansSC-Regular.otf, NotoSansKR-Regular.otf
// (github.com/notofonts/noto-cjk, OFL; not kept in the repo: 40 MB). A missing raw screen is a NAMED STOP, never a gap.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { LANGS, SHOTS, PLAY, frame } from './shot-copy.mjs';
import { priceHits } from './price-words.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [rawDir, fontDir] = process.argv.slice(2).map(p => p && resolve(p));
if (!rawDir || !fontDir) throw Error('usage: compose-shots.mjs <raw dir> <CJK font dir> [--pick screen=variant]');
// --pick private=private-b: use the scrolled variant of a screen (scripts/store/shots.ts saves <name> and <name>-b).
const PICK = Object.fromEntries(process.argv.flatMap((a, i) => a === '--pick' ? [process.argv[i + 1].split('=')] : []));
const tmp = mkdtempSync(join(tmpdir(), 'kmp-shots-'));
const url = p => `url(file://${p})`;
const FONTS = `@font-face{font-family:Serif;font-weight:700;src:${url(join(ROOT, 'assets/site/noto-serif-700.woff2'))}}
@font-face{font-family:Sans;src:${url(join(ROOT, 'assets/site/noto-sans.woff2'))}}
@font-face{font-family:SerifZh;font-weight:700;src:${url(join(fontDir, 'NotoSerifSC-Bold.otf'))}}@font-face{font-family:SerifKo;font-weight:700;src:${url(join(fontDir, 'NotoSerifKR-Bold.otf'))}}
@font-face{font-family:SansZh;src:${url(join(fontDir, 'NotoSansSC-Regular.otf'))}}@font-face{font-family:SansKo;src:${url(join(fontDir, 'NotoSansKR-Regular.otf'))}}`;
const serif = l => `Serif,${l === 'zh' ? 'SerifZh,' : l === 'ko' ? 'SerifKo,' : ''}serif`;
const sans = l => `Sans,${l === 'zh' ? 'SansZh,' : l === 'ko' ? 'SansKo,' : ''}sans-serif`;
const SEAL = `<svg viewBox="0 0 56 56"><rect width="56" height="56" rx="13" fill="#0B6E4F"/><circle cx="28" cy="28" r="17" fill="none" stroke="#D9A441" stroke-width="5"/><circle cx="28" cy="24.5" r="4.6" fill="#D9A441"/><path d="M25.4 27 h5.2 l1.6 9 h-8.4 z" fill="#D9A441"/></svg>`;
// Sizes in px. cut: the share of the Simulator screen's height the card leaves out at the top (the status bar).
const KINDS = {
  iphone: { w: 1320, h: 2868, pad: 92, top: 168, head: 112, sub: 52, gap: 70, radius: 70, cut: 0.058, zoom: 1, src: 'iphone' },
  ipad: { w: 2048, h: 2732, pad: 170, top: 170, head: 120, sub: 56, gap: 80, radius: 48, cut: 0.026, zoom: 1.7, src: 'ipad' },
  play: { w: 1080, h: 1920, pad: 70, top: 110, head: 80, sub: 38, gap: 48, radius: 52, cut: 0.058, zoom: 1, src: 'iphone' },
};
function size(png) {
  return ['pixelWidth', 'pixelHeight'].map(k => Number(/: (\d+)/.exec(execFileSync('sips', ['-g', k, png], { encoding: 'utf8' }))[1]));
}
// Apple 2.3.7: the app's own screens may say "free" or name a price (a build already in review cannot be reworded), so
// each picture is framed to leave that text outside it. The walk saves every screen's element tree (frames in points):
// text with a price word near the top is cut off above the card; text lower down falls below the picture's edge.
// check-pictures.mjs then reads the finished picture, so a miss here is a stop, not a published claim.
function priceText(treeFile, ih) {
  if (!existsSync(treeFile)) throw Error(`NAMED STOP [SHOT_TREE_MISSING] ${treeFile}: the picture cannot be framed without it`);
  const tree = JSON.parse(readFileSync(treeFile, 'utf8')), roots = Array.isArray(tree) ? tree : [tree];
  const points = roots[0]?.frame?.height;
  if (!points) throw Error(`NAMED STOP [SHOT_TREE_UNREAD] ${treeFile}`);
  const px = ih / points, found = [], tops = [];
  const walk = n => {
    const f = n.frame, text = n.AXLabel || n.title || n.AXValue || '';
    const leaf = f?.height > 0 && !(n.children ?? []).length;
    if (leaf) tops.push(f.y * px);
    if (leaf && f.y < points && priceHits(text).length) found.push({ top: f.y * px, bottom: (f.y + f.height) * px, px });
    (n.children ?? []).forEach(walk);
  };
  roots.forEach(walk);
  // Where to cut above the card: just over the next thing on screen, so the box the price sits in goes with it.
  return found.map(p => { const next = Math.min(...tops.filter(t => t >= p.bottom)); return { ...p, cut: Number.isFinite(next) ? Math.max(next - 8 * p.px, p.bottom + 6 * p.px) : p.bottom + 6 * p.px }; });
}
function render(kind, lang, s, play, dest) {
  const k = KINDS[kind], name = PICK[s.screen] ?? s.screen, src = join(rawDir, k.src, lang, `${name}.png`);
  if (!existsSync(src)) throw Error(`NAMED STOP [SHOT_SOURCE_MISSING] ${src}`);
  const [iw, ih] = size(src), card = k.w - 2 * k.pad, scale = card / iw;
  const f = frame(s, lang, play, kind === 'ipad');
  const head = f.head.split('|').map(x => `<span style="display:inline-block">${x}</span>`).join(''), sub = f.sub?.split('|').map(x => `<span style="display:inline-block">${x}</span>`).join('');
  const cjk = lang === 'zh' || lang === 'ko';
  // Korean wraps between words (keep-all); Chinese has no spaces, so it may break between any two characters.
  const keep = lang === 'ko' ? 'word-break:keep-all;' : '';
  const headLine = `font:700 ${k.head}px/1.16 ${serif(lang)};color:#1E2326;text-wrap:balance;${keep}letter-spacing:${cjk ? '0' : '-0.01em'}`;
  const subLine = `font:400 ${k.sub}px/1.35 ${sans(lang)};color:#4A5257;margin-top:${Math.round(k.sub * 0.5)}px;text-wrap:balance;${keep}`;
  const bullets = s.why ? `<div style="margin-top:${Math.round(k.gap * 0.6)}px;display:grid;gap:${Math.round(k.sub * 0.42)}px">${s.bullets[lang].map(b =>
    `<div style="display:flex;align-items:center;gap:${Math.round(k.sub * 0.5)}px;font:400 ${Math.round(k.sub * 0.98)}px/1.25 ${sans(lang)};color:#1E2326"><span style="flex:none;width:${Math.round(k.sub * 0.95)}px;height:${Math.round(k.sub * 0.95)}px;border-radius:50%;background:#0B6E4F;color:#F3F4F1;display:grid;place-items:center;font:700 ${Math.round(k.sub * 0.6)}px/1 Sans">✓</span>${b}</div>`).join('')}</div>` : '';
  const prices = priceText(join(rawDir, k.src, lang, 'trees', `${name}.json`), ih);
  const high = prices.filter(p => p.bottom < ih * 0.4), cut = Math.max(k.cut, ...high.map(p => p.cut / ih));
  // The first price text left below the cut: it must fall under the picture's edge (`lowest` rows of the screen show).
  const low = prices.filter(p => p.bottom >= ih * 0.4), lowest = low.length ? Math.min(...low.map(p => p.top - 6 * p.px)) : null;
  const html = join(tmp, 'shot.html'), out = join(tmp, 'shot.png');
  // The headline block is measured by the browser; the screen card starts under it and runs off the bottom edge.
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${FONTS}*{margin:0;box-sizing:border-box}html,body{width:${k.w}px;height:${k.h}px;overflow:hidden;background:#F3F4F1}
#copy{position:absolute;left:${k.pad}px;top:${k.top + f.drop / 2}px;width:${card}px}
#card{position:absolute;left:${k.pad}px;width:${card}px;height:${k.h}px;border-radius:${k.radius}px;overflow:hidden;border:3px solid #DADDD6;box-shadow:0 24px 70px rgba(30,35,38,.14);background:#F3F4F1}
#card img{display:block;width:100%;margin-top:-${Math.round(cut * ih * scale)}px${kind === 'ipad' ? ';clip-path:polygon(0 0,100% 0,100% 96.5%,96% 96.5%,96% 100%,0 100%)' : ''}}</style>
<div id="copy"><div style="display:flex;align-items:center;gap:${Math.round(k.head * 0.25)}px;margin-bottom:${Math.round(k.head * 0.42)}px">
<div style="width:${Math.round(k.head * 0.62)}px;height:${Math.round(k.head * 0.62)}px">${SEAL}</div><div style="width:${Math.round(k.head * 0.9)}px;height:${Math.max(6, Math.round(k.head / 14))}px;background:#0B6E4F;border-radius:6px"></div></div>
<div style="${headLine}">${head}</div>${sub ? `<div style="${subLine}">${sub}</div>` : ''}${bullets}</div>
<div id="card"><img decoding="sync" src="file://${src}"></div>
<script>const c=document.getElementById('copy'),card=document.getElementById('card'),img=card.querySelector('img');let y=c.offsetTop+c.offsetHeight+${k.gap + f.drop / 2};
const lowest=${lowest};
if(lowest!==null){const rows=lowest-${cut * ih},room=${k.h}-y;
// An iPad screen is a narrow column between wide margins: enlarge it (sides cropped) until the line is past the edge.
const zoom=Math.min(${k.zoom},Math.max(1,room/(rows*${scale})));
img.style.width=(zoom*100)+'%';img.style.marginLeft=-((zoom-1)*${card}/2)+'px';img.style.marginTop=-Math.round(${cut * ih * scale}*zoom)+'px';
// What enlarging cannot do, moving the card lower does.
y+=Math.max(0,room-rows*${scale}*zoom);}
card.style.top=y+'px'</script>`);
  const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--run-all-compositor-stages-before-draw', '--disable-checker-imaging', '--force-device-scale-factor=1', '--virtual-time-budget=4000', `--window-size=${k.w},${k.h}`, `--screenshot=${out}`, '--dump-dom', `file://${html}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  // A page script that does not run leaves the screen card over the headline, and the picture still renders.
  if (!/<div id="card" style="top: [\d.]+px/.test(dom)) throw Error(`NAMED STOP [SHOT_LAYOUT_NOT_RUN] ${dest}: the card was never placed under the headline`);
  // The stores refuse an alpha channel: a JPEG round trip through sips drops it, then PNG again.
  const jpg = join(tmp, 'flat.jpg');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '95', out, '--out', jpg], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'png', jpg, '--out', dest], { stdio: 'ignore' });
  const [w, h] = size(dest);
  if (w !== k.w || h !== k.h) throw Error(`NAMED STOP [SHOT_WRONG_SIZE] ${dest} is ${w}x${h}, not ${k.w}x${k.h}`);
}
let n = 0;
for (const lang of LANGS) {
  const asc = join(ROOT, 'store/app-store', lang), play = join(ROOT, 'store/play', lang);
  mkdirSync(asc, { recursive: true }); mkdirSync(play, { recursive: true });
  for (const s of SHOTS) {
    render('iphone', lang, s, false, join(asc, `iphone-${s.n}.png`)); render('ipad', lang, s, false, join(asc, `ipad-${s.n}.png`)); n += 2;
  }
  PLAY.forEach((id, i) => { render('play', lang, SHOTS.find(s => s.n === id), true, join(play, `phone-${String(i + 1).padStart(2, '0')}.png`)); n += 1; });
}
rmSync(tmp, { recursive: true, force: true });
console.log(`compose-shots: ${n} screenshots written (${LANGS.length} languages: 10 iPhone, 10 iPad, ${PLAY.length} Play each).`);
