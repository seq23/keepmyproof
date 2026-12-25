import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { strings, type StringKey } from '../src/strings';
import { backupDestinationKey } from '../src/core/store';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const appKeys = Object.keys(strings) as StringKey[];

test('Android never reads iCloud: its backup line names Google Drive in every language', () => {
  const line = strings[backupDestinationKey('android')];
  assert.equal(line.length, 4);
  for (const text of line) {
    assert.doesNotMatch(text, /icloud/i);
    assert.match(text, /Google/);
  }
});

test('iPhone and the web preview still read both iCloud Drive and Google Drive', () => {
  for (const os of ['ios', 'web']) for (const text of strings[backupDestinationKey(os)]) {
    assert.match(text, /iCloud/);
    assert.match(text, /Google/);
  }
});

test('the only app line naming iCloud is the iPhone backup line, and the screen picks it by phone', () => {
  assert.deepEqual(appKeys.filter(key => strings[key].some(text => /icloud/i.test(text))), [backupDestinationKey('ios')]);
  const screen = read('app/index.tsx');
  assert.ok(screen.includes('t(backupDestinationKey(Platform.OS))'), 'the backup screen asks which phone it is on');
  assert.ok(!/['"`]backupDestination/.test(screen), 'no screen names one phone’s backup line directly');
});

// The website is read on both phones, so it may not offer iCloud Drive as if every reader had it.
const webFiles = () => [
  'site/copy.mjs', 'site/cluster-copy.mjs', 'search-loop.config.json',
  ...readdirSync(new URL('../site/questions', import.meta.url)).map(d => `site/questions/${d}/index.html`),
  ...readdirSync(new URL('../data/search-loop/drafts', import.meta.url)).map(f => `data/search-loop/drafts/${f}`),
].filter(f => existsSync(new URL(`../${f}`, import.meta.url)));

test('the website never offers "iCloud Drive or Google Drive" without saying iCloud Drive is the iPhone one', () => {
  const files = webFiles();
  assert.ok(files.length > 20, `read ${files.length} files`);
  assert.ok(files.some(f => read(f).includes('Google Drive (or iCloud Drive on iPhone)')), 'the labelled wording was read');
  assert.deepEqual(files.filter(f => /iCloud Drive (or|o) Google Drive/.test(read(f))), []);
});

// Spanish says "agregar", the US word, for every add. The boundary matters: "dañado" holds the same letters.
const anadir = /(?<!\p{L})añad(ir|irse|a|e|ieron)(?!\p{L})/iu;

test('Spanish uses one verb for adding: agregar, never añadir', () => {
  assert.match('antes de añadir nada', anadir);
  assert.doesNotMatch('un marco dañado', anadir);
  assert.deepEqual(appKeys.filter(key => anadir.test(strings[key][1])), []);
  const spanishFiles = ['site/copy.mjs', 'site/cluster-copy.mjs', 'store/es.md', 'store/google-play.json',
    'site/questions/salario-minimo-en-carolina-del-norte/index.html', 'data/search-loop/drafts/salario-minimo-en-carolina-del-norte.json'];
  for (const file of spanishFiles) assert.doesNotMatch(read(file), anadir, file);
});
