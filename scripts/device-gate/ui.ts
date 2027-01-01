// THE DEVICE GATE's eyes and finger (scripts/device-gate/checks.ts). Elements are found by their test id (app/index.tsx,
// src/ui.tsx: kmp-…), never by their words. Maestro's own "visible" counts an element inside the screen as visible even
// where the keyboard, the Save bar or the tab bar covers it (gate runs 46112815437, 46163383574: taps pressed a tab).
// So every tap here first reads the screen tree, makes the target's centre clear of the keyboard, the footer, the tab
// bar and the scroll view's edges (dismissing the keyboard or scrolling), checks it again, and taps that exact point.
// A target that cannot be made clear is a TestError (not-run), never an app failure.
// Driven by AXe (github.com/cameroncooke/AXe, 28 Nov 2026): one short command per read, tap or type, about a second each.
// It replaced one `maestro` process per action, which restarted Maestro's iPhone driver every time: 3-6 minutes per
// action and flaky typing (gate run 46172617809: 1.3 checks in 50 minutes; "the box does not hold what was typed").
import { mkdirSync, writeFileSync } from 'node:fs';
import { run, sleep, TestError, type Sim } from './sim';

export interface Box { x1: number; y1: number; x2: number; y2: number }
export interface El { id: string; text: string; box: Box; checked: boolean; enabled: boolean; value: string; inside: string[] }

/** Every element with a size, in tree order. */
export interface AxNode { AXUniqueId?: string | null; AXLabel?: string | null; AXValue?: string | null; title?: string | null; type?: string | null;
  role?: string | null; enabled?: boolean; traits?: unknown; frame?: { x: number; y: number; width: number; height: number }; children?: AxNode[] }
const truthy = (v: unknown) => v === '1' || v === 'checked' || v === 'on' || v === 'true';
/** Every element with a size, in tree order (AXe's describe-ui: frames in points, testID = AXUniqueId). */
export function elements(root: AxNode | AxNode[]): El[] {
  const out: El[] = [];
  const walk = (n: AxNode, inside: string[]) => {
    const f = n.frame, box = f && f.width > 0 && f.height > 0 ? { x1: Math.round(f.x), y1: Math.round(f.y), x2: Math.round(f.x + f.width), y2: Math.round(f.y + f.height) } : null;
    const kb = /keyboard/i.test(`${n.type ?? ''} ${n.role ?? ''}`) ? 'inputView' : '';
    if (box) out.push({ id: n.AXUniqueId || kb, text: n.AXLabel || n.title || n.AXValue || '', box,
      checked: truthy(n.AXValue) || /selected/i.test(JSON.stringify(n.traits ?? '')), enabled: n.enabled !== false, value: n.AXValue ?? '', inside });
    const next = n.AXUniqueId ? [...inside, n.AXUniqueId] : inside;
    for (const c of n.children ?? []) walk(c, next);
  };
  for (const r of Array.isArray(root) ? root : [root]) walk(r, []);
  return out;
}
export const byId = (els: El[], id: string) => els.find(e => e.id === id);
export const center = (b: Box) => ({ x: Math.round((b.x1 + b.x2) / 2), y: Math.round((b.y1 + b.y2) / 2) });
const within = (a: Box, b: Box) => a.x1 >= b.x1 && a.x2 <= b.x2 && a.y1 >= b.y1 && a.y2 <= b.y2;
// The iOS keyboard as Maestro reports it (gate run 46163383574 hierarchies: inputView, SystemInputAssistantView).
const KEYBOARD = new Set(['inputView', 'SystemInputAssistantView', 'UIKeyboardLayoutStar Preview']);
export function keyboard(els: El[]): Box | null {
  const ks = els.filter(e => KEYBOARD.has(e.id)).map(e => e.box);
  return ks.length ? { x1: Math.min(...ks.map(b => b.x1)), y1: Math.min(...ks.map(b => b.y1)), x2: Math.max(...ks.map(b => b.x2)), y2: Math.max(...ks.map(b => b.y2)) } : null;
}
export const screenOf = (els: El[]) => els.find(e => e.id.startsWith('kmp-screen-'))?.id.slice('kmp-screen-'.length);

export type Clear = { ok: true; x: number; y: number } | { ok: false; why: 'missing' | 'keyboard' | 'tabs' | 'footer' | 'above' | 'below'; target?: Box; view?: Box };
/** Can a tap at the target's centre reach it? Not when any part of it lies under the footer (Save bar) or the tab bar
 *  it is not part of, under the keyboard, or outside the scroll view it lives in: it is scrolled clear first (a centre
 *  just clear of a bar was still pressed through it on the Simulator, gate run 46163383574). */
export function clear(els: El[], id: string): Clear {
  const t = byId(els, id);
  if (!t) return { ok: false, why: 'missing' };
  const c = center(t.box), kb = keyboard(els);
  for (const [bar, why] of [['kmp-tabs', 'tabs'], ['kmp-footer', 'footer']] as const) {
    const b = byId(els, bar)?.box;
    // Part of the bar when the tree nests it there, or when it lies in the bar's box and is not page content. AXe lists
    // the tab buttons beside kmp-tabs, not under it, while page content is nested under its kmp-screen-* scroll view
    // (gate run 46183295834: every tab tap refused). A settings switch scrolled behind the bar is page content, so
    // it is not the bar (gate run 46181196558, group B: kmp-biometrics tapped at 61,791 pressed the Folders tab).
    const page = t.inside.some(i => i.startsWith('kmp-screen-'));
    if (b && (t.inside.includes(bar) || (!page && within(t.box, b)))) return kb && overlaps(t.box, kb) ? { ok: false, why: 'keyboard', target: t.box } : { ok: true, ...c };
    if (b && overlaps(t.box, b)) return { ok: false, why, target: t.box };
  }
  if (kb && overlaps(t.box, kb)) return { ok: false, why: 'keyboard', target: t.box };
  const view = els.find(e => e.id.startsWith('kmp-screen-'))?.box;
  if (view && !within(t.box, view)) return { ok: false, why: c.y < (view.y1 + view.y2) / 2 ? 'above' : 'below', target: t.box, view };
  return { ok: true, ...c };
}
const overlaps = (a: Box, b: Box) => Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 2 && Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > 2;

/** The words a try ends with when AXe cannot see the screen; gate.ts reboots the Simulator before the next try. */
export const BLIND = 'AXe saw nothing on screen';
/** The four ways AXe can press a point. 'rest' is the iPhone's; the others are for a Simulator that read it as a long
 *  press (see pickInPicker in checks.ts). */
export type Press = 'rest' | 'short' | 'physical' | 'tap';
export const pressArgs = (x: number, y: number, press: Press): string[] => {
  const at = ['-x', String(x), '-y', String(y)];
  if (press === 'tap') return ['tap', ...at];
  if (press === 'physical') return ['tap', ...at, '--tap-style', 'physical'];
  return ['touch', ...at, '--down', '--up', '--delay', press === 'short' ? '0.05' : '0.15'];
};
export class Ui {
  static blankMs = 20_000;
  constructor(private sim: Sim, private dir: string, private log: (s: string) => void) { mkdirSync(dir, { recursive: true }); }
  /** The screen tree now (AXe's accessibility tree of the whole screen, system alerts and the keyboard included). */
  tree(): El[] {
    for (let k = 0; k < 3; k++) {
      const r = this.axe(['describe-ui']);
      const at = r.out.search(/[[{]/);
      if (r.status === 0 && at >= 0) { try { this.last = r.out.slice(at); return elements(JSON.parse(this.last)); } catch { /* retried */ } }
      this.log(`screen read failed (${r.status}): ${(r.err || r.out).trim().slice(-300)}`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
    }
    throw new TestError(`${BLIND}: AXe could not read the screen 3 times`);
  }
  private axe(args: string[]) { return run('axe', [...args, '--udid', this.sim.udid], { timeout: 60_000 }); }
  private act(name: string, args: string[]) {
    const r = this.axe(args);
    if (r.status !== 0) throw new TestError(`${name} failed (${r.status}): ${(r.err || r.out).trim().slice(-300)}`);
    this.steps++;
  }
  /** Finger actions (taps, typing, swipes) that reached the simulator. */
  steps = 0;
  last = '';
  saveTree(file: string) { try { this.tree(); } catch { /* keep the last one read */ } writeFileSync(file, this.last || '{}'); }
  tapPoint(x: number, y: number, name = 'tap') { this.act(name, ['tap', '-x', String(x), '-y', String(y)]); this.settle(); }
  /** A finger-length touch at a point, for views drawn by another process (the Files picker, the Face ID sheet). They
   *  ignore AXe's simulator tap (gate run 46194572011) and its instant physical tap too: in gate run 46197309987 the
   *  touch server delivered every down and up to com.apple.DocumentManager.Service, yet neither a file nor the close
   *  button was taken. A real tap rests about a tenth of a second; this one rests 0.15 s before it lifts. */
  touchPoint(x: number, y: number, name = 'touch', press: Press = 'rest') { this.act(name, pressArgs(x, y, press)); this.settle(); }
  /** A short pause for the tap's animation (screen change, keyboard) before the next read. */
  private settle(ms = 700) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
  private swipe(view: Box, dy: number) {
    // A slow drag in the scroll view's left margin (no button there), so the content moves by about dy, no fling.
    const x = view.x1 + 8, mid = Math.round((view.y1 + view.y2) / 2), half = Math.max(-((view.y2 - view.y1) / 2 - 20), Math.min((view.y2 - view.y1) / 2 - 20, dy / 2));
    this.act('scroll', ['swipe', '--start-x', String(x), '--start-y', String(Math.round(mid + half)), '--end-x', String(x), '--end-y', String(Math.round(mid - half)), '--duration', '1.2']);
    this.settle(1200);
  }
  /** Makes the element's centre clear (see clear()) and returns the point to tap. */
  clearPoint(id: string): { x: number; y: number } {
    let seen = '';
    for (let k = 0; k < 8; k++) {
      const els = this.tree(), c = clear(els, id);
      if (c.ok) return c;
      seen += ` ${c.why}`;
      const view = els.find(e => e.id.startsWith('kmp-screen-'))?.box;
      if (c.why === 'keyboard') {
        // The keyboard is closed by a tap on the screen title (a plain text: the scroll view lets it close the keyboard).
        const h = byId(els, 'kmp-heading'), kb = keyboard(els);
        if (h && kb && center(h.box).y < kb.y1 && (!view || within(h.box, view))) { const p = center(h.box); this.tapPoint(p.x, p.y, 'close-keyboard'); }
        else if (view) this.swipe(view, -(view.y2 - view.y1));
        else throw new TestError(`${id}: under the keyboard, and no title to close it with`);
      } else if (!view) throw new TestError(`${id}: ${c.why}, and no scroll view to move it`);
      else if (c.why === 'missing') this.swipe(view, (k < 3 ? 1 : -1) * (view.y2 - view.y1) * 0.6); // down three times, then up
      else {
        // Bring the target's centre to the middle of the part of the scroll view that is not covered.
        const bars = ['kmp-tabs', 'kmp-footer'].map(b => byId(els, b)?.box).filter((b): b is Box => !!b && b.y1 > view.y1);
        const kb = keyboard(els), bottom = Math.min(view.y2, ...bars.map(b => b.y1), kb ? kb.y1 : view.y2);
        this.swipe(view, center(c.target!).y - Math.round((view.y1 + bottom) / 2));
      }
    }
    throw new TestError(`${id}: could not be made clear to tap (${seen.trim()})`);
  }
  /** Scrolls the screen down until an element whose words include one of `texts` lies inside the scroll view; returns
   *  the words found. For rows with no test id (a folder's papers, app/index.tsx 'newest' list). */
  showText(texts: string[]): string {
    const want = texts.map(x => x.toLowerCase());
    for (let k = 0; k < 6; k++) {
      const els = this.tree(), view = els.find(e => e.id.startsWith('kmp-screen-'))?.box;
      const hit = els.find(e => want.some(w => e.text.toLowerCase().includes(w)) && (!view || within(e.box, view)));
      if (hit) return hit.text;
      if (!view) throw new TestError(`none of ${texts.join(', ')} on screen, and no scroll view to move`);
      this.swipe(view, (view.y2 - view.y1) * 0.6);
    }
    throw new TestError(`none of ${texts.join(', ')} came into view after 6 scrolls`);
  }
  tap(id: string) { const p = this.clearPoint(id); this.log(`tap ${id} at ${p.x},${p.y}`); this.tapPoint(p.x, p.y, `tap-${id}`); }
  /** A switch takes a real touch, never AXe's simulator tap (gate runs 46188281479 and 46191723448: the Face ID switch was
   *  tapped at its centre three times a try, the app got each gesture and the switch never moved; AXe's README: a tap by
   *  point is a simulator tap, and only `--tap-style physical` sends the touch a UISwitch toggles on). */
  tapSwitch(id: string) {
    const p = this.clearPoint(id); this.log(`tap switch ${id} at ${p.x},${p.y}`);
    this.act(`tap-${id}`, ['tap', '-x', String(p.x), '-y', String(p.y), '--tap-style', 'physical']); this.settle();
  }
  /** Types into a text box (found and made clear like a tap), then checks the box holds it. */
  type(id: string, text: string, secret = false) {
    const p = this.clearPoint(id), had = byId(this.tree(), id)?.value.length ?? 0; this.log(`type into ${id}`);
    // A box that already holds text (a refused passcode, a title the app filled in) is emptied first.
    this.tapPoint(p.x, p.y, `focus-${id}`);
    if (had) this.act(`erase-${id}`, ['key-sequence', '--keycodes', Array(had + 10).fill('42').join(',')]); // 42 = Delete
    this.act(`type-${id}`, ['type', text]); this.settle(400);
    const got = this.waitFor(els => { const e = byId(els, id); return e && (secret ? e.value.replace(/[^•●]/g, '').length === text.length || e.value === text : e.value.trim() === text.trim()) ? e : undefined; }, 40_000, `${id} to hold what was typed`, false);
    if (!got) throw new TestError(`${id}: the box does not hold what was typed (it shows "${byId(this.tree(), id)?.value ?? '—'}")`);
  }
  /** Polls the screen until `pick` returns something; undefined after `ms` (or a TestError when `must`). */
  waitFor<T>(pick: (els: El[]) => T | undefined | false | null, ms: number, what: string, must = true): T | undefined {
    const end = Date.now() + ms;
    let blankSince = 0;
    for (;;) {
      const els = this.tree();
      const v = pick(els);
      if (v) return v;
      // A screen with no element at all for 20 s is AXe gone blind, never the app (gate run 46188281479: 90 s waits
      // on a lock screen that was drawn the whole time). Said at once, so the gate reboots before the next try.
      if (els.length) blankSince = 0; else if (!blankSince) blankSince = Date.now();
      else if (Date.now() - blankSince > Ui.blankMs) throw new TestError(`${BLIND}: AXe read no element for ${Math.round(Ui.blankMs / 1000)} s while waiting for ${what}`);
      if (Date.now() > end) { if (must) throw new TestError(`waited ${Math.round(ms / 1000)} s for ${what}`); return undefined; }
      // eslint-disable-next-line no-await-in-loop
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
    }
  }
  /** waitFor for the app's ANSWER (a notice, a refusal, the vault open), as words: taken only when two reads in a row
   *  give the same answer. AXe builds one read element by element, so a read taken while the app swaps its busy line
   *  for the answer can carry the busy line's words under the answer's id (gate run 46231925125, group B,
   *  full-test-vault-backed-up try 1: kmp-notice read "Working…", while the app had written "Last backup checked:
   *  7:02:44 AM" within 1.3 s of the 07:02:43.68 touch and the video shows "✓ Backup checked." one second later).
   *  An answer that changes on every read never settles: waitFor's time runs out (not-run), never a pass. */
  settled(pick: (els: El[]) => string | undefined | false | null, ms: number, what: string, must = true): string | undefined {
    let prev: string | undefined;
    return this.waitFor(els => {
      const now = pick(els) || undefined;
      if (now !== undefined && prev !== undefined && now !== prev) this.log?.(`${what}: read "${prev}", then "${now}"; reading again`);
      const same = now !== undefined && now === prev; prev = now; return same ? now : undefined;
    }, ms, what, must);
  }
  screen(): string | undefined { return screenOf(this.tree()); }
  /** An element's words once two reads in a row agree (undefined: not on screen in both), for the same reason as settled(). */
  text(id: string): string | undefined {
    let prev: string | undefined;
    for (let k = 0; k < 5; k++) {
      const now = byId(this.tree(), id)?.text;
      if (k > 0 && now === prev) return now;
      if (k > 0) this.log?.(`${id}: read "${prev ?? '(none)'}", then "${now ?? '(none)'}"; reading again`);
      prev = now;
    }
    throw new TestError(`${id} read differently on each of 5 reads`);
  }
}
export { sleep };
