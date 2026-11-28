import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { whenActive, type AppStateLike } from '../src/core/whenActive';

function fakeAppState(start: string) {
  const listeners = new Set<(s: string) => void>();
  const app: AppStateLike & { currentState: string; set(s: string): void; listening(): number } = {
    currentState: start,
    addEventListener: (_t, l) => { listeners.add(l); return { remove: () => { listeners.delete(l); } }; },
    set(s) { this.currentState = s; for (const l of [...listeners]) l(s); },
    listening: () => listeners.size,
  };
  return app;
}
const track = () => { const seen: string[] = []; return { seen, open: () => seen.push('open'), lock: () => seen.push('lock') }; };

describe('an unlocked vault opens only while the app is on screen', () => {
  it('opens at once when active', () => {
    const t = track(); whenActive(fakeAppState('active'), () => true, t.open, t.lock);
    assert.deepEqual(t.seen, ['open']);
  });
  it('after Face ID (inactive for a moment) it waits, then opens when the app is active again', () => {
    const app = fakeAppState('inactive'), t = track();
    whenActive(app, () => true, t.open, t.lock);
    assert.deepEqual(t.seen, []);
    app.set('active');
    assert.deepEqual(t.seen, ['open']);
    assert.equal(app.listening(), 0);
  });
  it('locks unshown if the app goes to the background instead, and never opens later', () => {
    const app = fakeAppState('inactive'), t = track();
    whenActive(app, () => true, t.open, t.lock);
    app.set('background'); app.set('active');
    assert.deepEqual(t.seen, ['lock']);
  });
  it('locks when already in the background, or when the screen is gone', () => {
    const a = track(); whenActive(fakeAppState('background'), () => true, a.open, a.lock);
    const b = track(); whenActive(fakeAppState('active'), () => false, b.open, b.lock);
    const app = fakeAppState('inactive'), c = track(); let alive = true;
    whenActive(app, () => alive, c.open, c.lock); alive = false; app.set('active');
    assert.deepEqual([a.seen, b.seen, c.seen], [['lock'], ['lock'], ['lock']]);
  });
});
