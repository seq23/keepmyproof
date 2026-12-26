import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Script } from 'node:vm';
import ts from 'typescript';
import { feel, type HapticEngine } from '../src/core/haptics';
import * as screens from '../src/core/screens';
import { LANGS } from '../src/core/model';
import { copy } from '../src/strings';

// App feel, 23 Dec 2026: a main button answers the finger, its work answers when it ends, and a screen that
// throws shows our own words with a way back. react-native cannot load in node, so the real source is run here
// against stand-ins for it.
const app = readFileSync('app/index.tsx', 'utf8');
const between = (from: string, to: string) => {
  const a = app.indexOf(from), b = app.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `${from} ... ${to}`);
  return app.slice(a, b);
};
const transpile = (code: string) => ts.transpileModule(code, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
/** Runs a piece of app code with the names it reads passed in. */
function piece(code: string, returns: string, names: Record<string, unknown>): any {
  return new Script(`(function(${Object.keys(names).join(',')}){${transpile(code)}\nreturn ${returns};})`).runInThisContext()(...Object.values(names));
}
const felt: string[] = [];
const haptics = { tap: () => felt.push('tap'), success: () => felt.push('success'), error: () => felt.push('error') };
const settle = () => new Promise(done => setImmediate(done));

function engine(log: string[], fail?: 'reject' | 'throw'): HapticEngine {
  const call = (name: string) => () => {
    log.push(name);
    if (fail === 'throw') throw Error('no motor');
    return fail ? Promise.reject(Error('no motor')) : Promise.resolve();
  };
  return { android: kind => call(`android ${kind}`)(), impact: call('impact'), notify: kind => call(`notify ${kind}`)() };
}

test('iPhone uses the Taptic Engine, Android the system touch feedback (no vibrator call), the web nothing', async () => {
  for (const [os, expected] of [
    ['ios', ['impact', 'notify success', 'notify error']],
    ['android', ['android tap', 'android success', 'android error']],
    ['web', []],
  ] as const) {
    const log: string[] = [], say = feel(engine(log), os);
    say.tap(); say.success(); say.error();
    assert.deepEqual(log, expected, os);
  }
});

test('a phone that cannot buzz never fails the action', async () => {
  for (const fail of ['reject', 'throw'] as const) {
    for (const os of ['ios', 'android']) { const say = feel(engine([], fail), os); say.tap(); say.success(); say.error(); }
  }
  await settle();   // a rejection nobody caught would fail this test here
});

function button(props: Record<string, unknown>, press: () => void) {
  const stubs: Record<string, unknown> = {
    react: { createContext: (v: unknown) => ({ v }), useContext: (c: { v: unknown }) => c.v, useRef: (v: unknown) => ({ current: v }), useState: (v: unknown) => [v, () => {}], useEffect: () => {} },
    'react/jsx-runtime': { jsx: (type: unknown, p: unknown) => ({ type, props: p }), jsxs: (type: unknown, p: unknown) => ({ type, props: p }) },
    'react-native': { Pressable: 'Pressable', View: 'View', Text: 'Text', TextInput: 'TextInput', Platform: { OS: 'ios' }, StyleSheet: { create: (s: unknown) => s }, useColorScheme: () => 'light', useWindowDimensions: () => ({ fontScale: 1 }) },
    './core/dates': {}, './core/screens': screens, './anchor': { setPressedAnchor: () => {} }, './native/haptics': { haptics },
  };
  const out = { exports: {} as any };
  new Script(`(function(require,module,exports){${transpile(readFileSync('src/ui.tsx', 'utf8'))}\n})`).runInThisContext()((id: string) => {
    if (!(id in stubs)) throw Error(`unexpected import ${id}`);
    return stubs[id];
  }, out, out.exports);
  return out.exports.Button({ title: 'Save', onPress: press, ...props }).props;
}

test('a main button taps once per press and still does its work; quiet and plain buttons stay quiet', () => {
  for (const [props, expected] of [[{ primary: true }, ['tap', 'work']], [{}, ['work']], [{ quiet: true }, ['work']]] as const) {
    felt.length = 0;
    button(props, () => felt.push('work')).onPress();
    assert.deepEqual(felt, expected, JSON.stringify(props));
  }
});

/** The app's own run / doRun / doMain, with the screen's state stood in. */
function runner() {
  const said: string[] = [], went: string[] = [];
  class LockError extends Error { constructor(public seconds: number) { super('WAIT'); } }
  const made = piece(between('  async function run(', '  function chooseLang('), '{ doRun, doMain }', {
    haptics, LockError, busyRef: { current: false }, screenRef: { current: 'add' }, strings: {}, t: (k: string) => k,
    setBusyLabel: () => {}, setBusy: () => {}, setError: (s: string) => { if (s) said.push(s); }, setNotice: () => {},
    setPlusBack: () => {}, navigate: (s: string) => went.push(s), refresh: () => {}, afterPaint: async () => {}, flushFields: async () => {},
  });
  const go = async (wrap: 'doRun' | 'doMain', job: () => Promise<unknown>) => { felt.length = 0; said.length = 0; made[wrap](job)(); await settle(); await settle(); };
  return { go, said, went, LockError };
}

test('a main button\'s work answers success when it ends and error when it is refused; other buttons do not', async () => {
  const { go, said, went, LockError } = runner();
  await go('doMain', async () => {}); assert.deepEqual(felt, ['success']);
  await go('doMain', async () => false); assert.deepEqual(felt, [], 'it did not do what the button says');
  await go('doMain', async () => { throw Error('PASSCODE_INVALID'); }); assert.deepEqual(felt, ['error']); assert.equal(said.length, 1);
  await go('doMain', async () => { throw new LockError(30); }); assert.deepEqual(felt, ['error']); assert.deepEqual(said, ['waitSeconds']);
  await go('doMain', async () => { throw Object.assign(Error('no'), { userCancelled: true }); }); assert.deepEqual(felt, []); assert.deepEqual(said, []);
  await go('doMain', async () => { throw Error('ITEM_LIMIT'); }); assert.deepEqual(felt, []); assert.deepEqual(went, ['plus']);
  await go('doRun', async () => {}); assert.deepEqual(felt, []);
  await go('doRun', async () => { throw Error('x'); }); assert.deepEqual(felt, []);
});

test('Buy answers by touch only when the purchase ended: bought is success, failed is error', async () => {
  for (const [result, expected] of [['plus', ['success']], ['failed', ['error']], ['notPlus', ['error']], ['cancelled', []], ['pending', []], ['owned', []]] as const) {
    felt.length = 0;
    const buy = piece(between('  async function buy(', '  async function restorePlus('), 'buy', {
      haptics, billing: { purchase: async () => ({}), storeCheck: async () => '' }, withoutSwitcherCover: (job: () => unknown) => job(),
      setEnt: () => {}, buyResult: () => ({ result, code: '' }), withStoreCheck: () => '', setStoreNote: () => {}, t: (k: string) => k, storeName: 'store',
    });
    await buy({ id: 'lifetime' });
    assert.deepEqual(felt, expected, result);
  }
});

test('a refused date on Save says error and never success', () => {
  assert.match(between('async function saveDraft', 'async function pick('), /setDateError\([^\n]*haptics\.error\(\); return false; \}/);
});

test('the main buttons that save, unlock and finish are the ones that answer', () => {
  for (const key of ['finish', 'unlock', 'reset', 'restore', 'savePdf', 'saveCode', 'continue', 'createFolder']) assert.match(app, new RegExp(`btn\\('${key}', ?doMain\\(`), key);
  assert.match(app, /doMain\(saveDraft, 'workingSave'\)\} \/>/);
});

test('no touch answer is ever tied to scrolling, layout, a loop or an effect', () => {
  const files = ['app', 'src'].flatMap(dir => (readdirSync(dir, { recursive: true }) as string[]).filter(f => /\.tsx?$/.test(f)).map(f => `${dir}/${f}`));
  let calls = 0;
  for (const file of files) {
    const walk = (node: ts.Node, chain: ts.Node[]) => {
      if (ts.isCallExpression(node) && /^haptics\./.test(node.expression.getText())) {
        calls++;
        for (const up of chain) {
          assert.ok(!ts.isIterationStatement(up, false), `${file}: in a loop`);
          assert.ok(!(ts.isCallExpression(up) && /(^|\.)(map|forEach|useEffect|useLayoutEffect|setInterval)$/.test(up.expression.getText())), `${file}: repeats or runs by itself`);
          assert.ok(!(ts.isJsxAttribute(up) && /Scroll|Layout|Change/.test(up.name.getText())), `${file}: on scroll, layout or typing`);
        }
      }
      node.forEachChild(child => walk(child, [...chain, node]));
    };
    walk(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), []);
  }
  assert.ok(calls >= 5, `only ${calls} calls read`);
});

test('a screen that throws: the last half second of typing is sealed before the vault locks', () => {
  const order: string[] = [];
  let cleanup!: () => void;
  const vaultRef = { current: { lock: () => order.push('lock') } as { lock: () => void } | undefined };
  const names = {
    useEffect: (fn: () => () => void) => { cleanup = fn(); }, mounted: { current: false }, device: new Proxy({ startup: () => ({ fresh: false, done: new Promise(() => {}) }) } as Record<string, unknown>, { get: (own, name: string) => own[name] ?? new Proxy(() => new Promise(() => {}), { get: () => () => new Promise(() => {}) }) }),
    setBio: () => {}, bioKind: () => null, Platform: { OS: 'ios' }, setLang: () => {}, setError: () => {}, setReady: () => {}, setScreen: () => {}, setBiometric: () => {}, setHeard: () => {}, setSample: () => {}, setRemovePref: () => {}, setBackupShared: () => {},
    guardScreen: () => new Promise(() => {}), readHeard: () => new Promise(() => {}), readRemovePref: () => new Promise(() => {}), t: (k: string) => k, waiting: { current: {} }, resume: { current: 'home' },
    AppState: { addEventListener: () => ({ remove: () => {} }) }, lock: () => {}, tryBioRef: { current: () => {} }, formTimer: { current: undefined }, vaultRef,
    keepFormRef: { current: () => order.push('keep') },
  };
  const start = app.lastIndexOf('  useEffect(() => {', app.indexOf('mounted.current = true;'));
  piece(app.slice(start, app.indexOf('  // Face ID / Touch ID / fingerprint starts by itself')), 'null', names);
  cleanup();
  assert.deepEqual(order, ['keep', 'lock']);
  order.length = 0; vaultRef.current = undefined; cleanup();
  assert.deepEqual(order, [], 'locked already: there is nothing to seal');
});

/** The real ErrorScreen, rendered twice: before and after the saved language is read. */
async function errorScreen(saved: () => Promise<string | null>, retry: () => void) {
  let lang: unknown; let effect!: () => void;
  const el = (type: unknown, props: any) => ({ type, props });
  const stubs: Record<string, unknown> = {
    react: { default: {}, useState: (init: any) => { lang ??= typeof init === 'function' ? init() : init; return [lang, (v: unknown) => { lang = v; }]; }, useEffect: (fn: () => void) => { effect = fn; } },
    'react/jsx-runtime': { jsx: el, jsxs: el },
    'react-native': { View: 'View' }, 'expo-localization': { getLocales: () => [{ languageCode: 'es' }] },
    './strings': { copy }, './core/model': await import('../src/core/model'), './native/storage': { langChoice: { read: saved } },
    './ui': { Button: 'Button', P: 'P', usePalette: () => ({ bg: '#000' }), Theme: { Provider: 'Theme' }, LangContext: { Provider: 'Lang' } },
  };
  const out = { exports: {} as any };
  new Script(`(function(require,module,exports){${transpile(readFileSync('src/ErrorScreen.tsx', 'utf8'))}\n})`).runInThisContext()((id: string) => stubs[id], out, out.exports);
  out.exports.ErrorScreen({ retry }); effect(); await settle();
  const all: any[] = [];
  const walk = (n: any) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk); all.push(n); walk(n.props?.children); };
  walk(out.exports.ErrorScreen({ retry }));
  return { words: all.filter(n => n.type === 'P').map(n => n.props.children), button: all.find(n => n.type === 'Button')?.props };
}

test('the error screen speaks the chosen language, or the phone\'s when that cannot be read, and Try again retries', async () => {
  let tries = 0;
  const chosen = await errorScreen(async () => 'ko', () => tries++);
  assert.deepEqual(chosen.words, [copy('ko')('crashTitle'), copy('ko')('crashBody')]);
  assert.equal(chosen.button.title, copy('ko')('retry'));
  chosen.button.onPress(); assert.equal(tries, 1);
  const broken = await errorScreen(() => Promise.reject(Error('keychain')), () => {});
  assert.deepEqual(broken.words, [copy('es')('crashTitle'), copy('es')('crashBody')]);
  for (const l of LANGS) for (const key of ['crashTitle', 'crashBody'] as const) assert.ok(copy(l)(key).length > 3, `${l} ${key}`);
});

test('the root layout hands a thrown screen to the error screen', () => {
  const layout = readFileSync('app/_layout.tsx', 'utf8');
  assert.match(layout, /export function ErrorBoundary\(\{ retry \}: ErrorBoundaryProps\) \{\s*return <ErrorScreen retry=\{\(\) => void retry\(\)\} \/>;/);
});
