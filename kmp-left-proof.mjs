// Temporary branch only: undo each fix of the pull request, run its tests, and say which went red.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const APP = 'app/index.tsx';
const rows = [
  ['typing kept before the lock', APP, '{ keepFormRef.current(); lock(); }', '{ lock(); }', 'held-photos'],
  ['typed form not brought back', 'src/core/pending.ts', 'if (typed) form = JSON.parse(decode(open(typed, key, PURPOSE)));', '', 'held-photos'],
  ['saved item leaves the waiting file behind', 'src/core/vault.ts', '}, !!change.file);', '});', 'held-photos'],
  ['recovery words not put aside', APP, "wordsAside.current = vault ? wordInputNow() : '';", '', 'held-photos'],
  ['over-25 line', 'src/core/screens.ts', "n > limit ? 'homeOver' : 'homeIntro'", "'homeIntro'", 'plan-banner'],
  ['Korean words joined', 'src/core/screens.ts', "m => m + '\\u2060'", 'm => m', 'plan-banner'],
  ['Save above the keyboard on Android', APP, 'behavior="padding"', "behavior={Platform.OS === 'ios' ? 'padding' : undefined}", 'android-screen'],
  ['Android status bar icons', APP, '<StatusBar barStyle="auto" />', '<StatusBar barStyle="light-content" />', 'android-screen'],
  ['Buy pinned at the bottom', APP, 'footer = <Button capped id="kmp-buy"', 'void <Button capped id="kmp-buy"', 'video-watch'],
  ['language buttons pinned at large text', APP, "if (ready && screen === 'first' && large) footer = starts;", '', 'large-text'],
  ['law figure', 'src/strings.ts', null, null, 'strings'],
  ['stale gate fault', 'scripts/device-gate/mutations/wrong-phrase-changes-nothing.patch', 'validate(JSON.parse(decode(open(restoreData,', 'validate(JSON.parse(decode(openOld(restoreData,', 'gate-patches'],
];
let bad = 0;
const run = t => { const r = spawnSync('npx', ['tsx', '--test', '--test-reporter=tap', `tests/${t}.test.ts`], { encoding: 'utf8' }); return { ok: r.status === 0, red: [...new Set(r.stdout.match(/^not ok \d+ - .*/gm) ?? [])] }; };
for (const t of new Set(rows.map(r => r[4]))) { const r = run(t); console.log('clean', t, r.ok ? 'green' : 'RED ' + r.red.join(' | ')); if (!r.ok) bad++; }
for (const [name, file, from, to, t] of rows) {
  const was = readFileSync(file, 'utf8');
  let now;
  if (from === null) { const i = was.indexOf('"plusLets"'), j = was.indexOf('3', i); now = was.slice(0, j) + '4' + was.slice(j + 1); }
  else { if (!was.includes(from)) { console.log('NOT FOUND', name); bad++; continue; } now = was.replace(from, () => to); }
  writeFileSync(file, now);
  const r = run(t);
  writeFileSync(file, was);
  console.log(r.ok ? 'STILL GREEN' : 'red', '|', name, '|', r.red.join(' ; ')); if (r.ok) bad++;
}
process.exit(bad ? 1 : 0);
