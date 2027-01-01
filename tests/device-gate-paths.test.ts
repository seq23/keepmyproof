// The device gate (.github/workflows/device-gate.yml) runs when the app changes, never on a timer (her ruling 10 Dec
// 2026). "The app" is every file that ends up in the build, read here from the app's own imports as TypeScript resolves
// them (tsconfig paths, .ios/.native files, JSON), plus every relative require() (images, fonts) and every local file
// app.config.ts names (icons). Each must sit under the gate's build-paths (both
// triggers listing every build path is device-gate-groups.test.ts), or a change to it ships without the Simulator opening it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';

const APP = resolve(import.meta.dirname, '..');
const ROOT = APP;
const WF = readFileSync(join(ROOT, '.github/workflows/device-gate.yml'), 'utf8');
const BUILD_PATHS = WF.match(/^\s+build-paths: (.+)$/m)![1]!.split(/\s+/);

/** Every repo file the app's build reads: what its route files and app.config.ts import, followed through the repo. */
export function bundled(app = APP, root = ROOT): string[] {
  const parsed = ts.getParsedCommandLineOfConfigFile(join(app, 'tsconfig.json'), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: d => { throw new Error(String(d.messageText)); } })!;
  const walk = (d: string): string[] => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const entries = [...walk(join(app, 'app')).filter(f => /\.[jt]sx?$/.test(f)), join(app, 'app.config.ts')];
  const program = ts.createProgram(entries, { ...parsed.options, noEmit: true, allowJs: true, resolveJsonModule: true, moduleSuffixes: ['.ios', '.native', ''] });
  const out = new Set<string>();
  const local = (from: string, spec: string) => {
    const p = resolve(dirname(from), spec);
    const hit = [p, `${p}.js`, `${p}.ts`, join(p, 'index.js')].find(f => existsSync(f) && statSync(f).isFile());
    if (hit) out.add(hit);
  };
  for (const sf of program.getSourceFiles()) {
    if (sf.fileName.includes('/node_modules/')) continue;
    out.add(sf.fileName);
    const config = sf.fileName === join(app, 'app.config.ts');
    const visit = (n: ts.Node) => {
      if (config && ts.isStringLiteralLike(n) && /^\.\.?\//.test(n.text)) local(sf.fileName, n.text);
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'require' && n.arguments[0] && ts.isStringLiteral(n.arguments[0]) && /^\.\.?\//.test(n.arguments[0].text)) local(sf.fileName, n.arguments[0].text);
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return [...out].map(f => relative(root, f)).sort();
}
const under = (f: string, paths: string[]) => paths.some(p => f === p || f.startsWith(`${p}/`));

test('every file the app build reads is under the device gate\'s build-paths', () => {
  const files = bundled();
  // Rule 0: the walk must have seen the app, never pass on an empty list.
  for (const f of ['app/_layout.tsx', 'app.config.ts', 'src/core/aead.native.ts', 'assets/app/icon.png'])
    assert.ok(files.includes(f), `the walk never reached ${f}`);
  assert.deepEqual(files.filter(f => !under(f, BUILD_PATHS)), [], 'bundled files outside build-paths');
});


test('a store build walks an iPad Air 11-inch first, on the inputs of the iPhone gate; a landing does not', () => {
  const store = readFileSync(join(ROOT, '.github/workflows/ios-store-build.yml'), 'utf8');
  const jobs = (wf: string) => Object.fromEntries(wf.slice(wf.indexOf('\njobs:\n') + 7).split(/\n(?=  [a-z][\w-]*:\n)/).map(j => [j.trim().split(':')[0]!, j]));
  assert.doesNotMatch(WF, /^ +device:/m, 'a landing runs the iPhone gate only');
  const { ipad, build } = jobs(store);
  assert.match(ipad!, /^ +uses: \.\/\.github\/workflows\/ipad-walk\.yml$/m);
  assert.match(ipad!, /^ +mutate: \$\{\{ inputs\.mutate \|\| 'none' \}\}$/m);
  const { walk } = jobs(readFileSync(join(ROOT, '.github/workflows/ipad-walk.yml'), 'utf8'));
  assert.match(walk!, /^ +device: iPad Air 11-inch$/m);
  assert.match(walk!, /^ +label: ipad$/m);
  assert.match(walk!, /^ +gate-dir: scripts\/device-gate\/ipad$/m);
  assert.match(walk!, /^ +mutate: \$\{\{ inputs\.mutate \}\}$/m);
  const pin = (s: string) => s.match(/gate\.yml@([0-9a-f]{40})/)![1];
  assert.equal(pin(walk!), pin(WF), 'one release of device-gate');
  // the same app inputs word for word: the iPad job takes the app the iPhone gate already built
  const inputs = WF.slice(WF.indexOf('      app-name:'), WF.indexOf('      mutate: '));
  assert.match(inputs, /build-paths: .*[\s\S]*gate-build-env: [\s\S]*verify-builds: /);
  assert.ok(walk!.includes(inputs), 'the iPad job builds the app as the iPhone gate does');
  // no status function in the store build's condition: a failed, skipped or cancelled walk stops it
  assert.match(build!, /^ +needs: \[tested, ipad\]$/m);
  const when = build!.match(/^ {4}if: (.+)$/m)![1]!;
  assert.doesNotMatch(when, /always\(|cancelled\(|failure\(|success\(/);
  assert.match(when, /!inputs\.ipad_only && \(inputs\.mutate \|\| 'none'\) == 'none'/);
});
