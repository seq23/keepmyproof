// Photos chosen and not saved yet (src/core/pending.ts). A lock, a restart or the phone closing the app must not
// lose them, nothing is readable on the disk, and whatever cannot be kept is named. Invented papers only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as lock from '../src/core/lock';
import * as crypto from '../src/core/crypto';
import * as cleanup from '../src/core/cleanup';
import * as vaultCore from '../src/core/vault';
import * as pending from '../src/core/pending';
import * as model from '../src/core/model';
import * as backup from '../src/core/backup';
import { readAssets, type Picked, type ReadFile } from '../src/core/camera';
import { copy } from '../src/strings';
import { random, draft } from './helpers';

/** The app's own src/native/storage.ts, run over a real SQLite database (node:sqlite stands in for expo-sqlite). */
function phone(disk = new DatabaseSync(':memory:'), keychain = new Map<string, string>([['kmp-key-v1', crypto.b64(random(32))]])) {
  const state = { failOn: null as RegExp | null, keychainLocked: false };
  // Lets a test hold a keychain read open, and hear a keychain write.
  const hook = {} as { read?: (k: string) => Promise<void>; wrote?: (k: string) => void };
  const sql = (q: string) => { if (state.failOn?.test(q)) throw Error('disk'); return q; };
  const db = {
    execAsync: async (q: string) => { disk.exec(sql(q)); },
    runAsync: async (q: string, ...args: any[]) => { disk.prepare(sql(q)).run(...args); },
    getFirstAsync: async (q: string, ...args: any[]) => disk.prepare(sql(q)).get(...args) ?? null,
    getAllAsync: async (q: string, ...args: any[]) => disk.prepare(sql(q)).all(...args),
    withExclusiveTransactionAsync: async (job: (tx: unknown) => Promise<void>) => {
      disk.exec('BEGIN IMMEDIATE');
      try { await job(db); disk.exec('COMMIT'); } catch (e) { disk.exec('ROLLBACK'); throw e; }
    },
  };
  const modules: Record<string, unknown> = {
    'expo-sqlite': { openDatabaseAsync: async () => db },
    'expo-secure-store': { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1, getItemAsync: async (k: string) => { if (state.keychainLocked) throw Error('keychain'); const value = keychain.get(k) ?? null; await hook.read?.(k); return value; },
      setItemAsync: async (k: string, v: string) => { keychain.set(k, v); hook.wrote?.(k); }, deleteItemAsync: async (k: string) => { keychain.delete(k); } },
    'expo-crypto': { getRandomBytes: random },
    'expo-local-authentication': {},
    'expo-file-system': { File: class {}, Directory: class { uri = 'file:///vault'; create() {} }, Paths: { document: 'file:///doc' } },
    'react-native': { Platform: { OS: 'android' } },
    '../core/lock': lock, '../core/crypto': { ...crypto, setPbkdf2: () => {} }, './kdf': {}, '../core/cleanup': cleanup, '../core/vault': vaultCore,
    '../core/pending': pending, '../core/model': model, '../core/backup': backup, './backup': { excludeFromBackup: async () => true },
  };
  const compiled = ts.transpileModule(readFileSync(new URL('../src/native/storage.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports: any = {};
  runInNewContext(compiled, { exports, console, process: { env: {} }, require: (name: string) => {
    assert.ok(name in modules, `storage.ts imports ${name}, which this test does not stand in for`); return modules[name];
  } });
  const held = exports.held as pending.HeldBatch;
  const rows = () => disk.prepare('SELECT slot, ciphertext FROM held ORDER BY slot').all() as { slot: number; ciphertext: string }[];
  return { disk, keychain, state, hook, held, rows, store: () => exports.database(), eraseAll: exports.eraseAll as (code: string) => Promise<void> };
}
const photo = (n: number): Picked => ({ filename: `kitchen-damage-${n}.jpg`, mime: 'image/jpeg', bytes: crypto.b64(new Uint8Array(200).fill(n)), assetId: `asset-${n}`, takenOn: '2026-12-01' });
const eight = Array.from({ length: 8 }, (_, i) => photo(i + 1));
// Cross-realm objects: compare what was stored, not prototypes.
const plain = (v: unknown) => JSON.parse(JSON.stringify(v));

test('eight photos waiting to be saved survive the app being closed: all of them, in order, with their folder', async () => {
  const first = phone();
  await first.store();
  await first.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [{ n: 9, name: 'IMG_9.heic', tooLarge: false }] });
  const again = phone(first.disk, first.keychain);
  const found = plain(await again.held.find());
  assert.deepEqual(found, { held: { folder: 'tenant-repairs-deposit', unread: [{ n: 9, name: 'IMG_9.heic', tooLarge: false }], photos: eight }, lost: false });
});

test('nothing waiting is readable on the disk: no file name, no photo bytes, no folder', async () => {
  const p = phone(); await p.store();
  await p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight.slice(0, 2), unread: [] });
  const disk = JSON.stringify(p.rows());
  for (const secret of ['kitchen-damage', eight[0].bytes.slice(0, 40), 'tenant-repairs-deposit', 'image/jpeg']) assert.ok(!disk.includes(secret), `the disk holds ${secret}`);
});

test('a key that cannot be read, or rows that cannot be read, is unknown, never "nothing was waiting"', async () => {
  const p = phone(); await p.store();
  await p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] });
  p.state.keychainLocked = true;
  await assert.rejects(p.held.find(), /keychain/);
  p.state.keychainLocked = false; p.state.failOn = /SELECT ciphertext FROM held/;
  await assert.rejects(p.held.find(), /disk/);
  p.state.failOn = null;
  assert.equal((await p.held.find()).held?.photos.length, 8, 'and the photos are still there afterwards');
});

test('rows that another key sealed are reported as lost once and left where they are', async () => {
  const p = phone(); await p.store();
  const sealedWith = p.keychain.get('kmp-key-v1')!, sealedRows = () => p.rows().filter(r => r.slot >= 0).length;
  await p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] });
  p.keychain.set('kmp-key-v1', crypto.b64(random(32)));
  assert.deepEqual(plain(await p.held.find()), { held: null, lost: true });
  assert.deepEqual(plain(await p.held.find()), { held: null, lost: false }, 'not said again on the next unlock');
  const again = phone(p.disk, p.keychain); await again.store();
  assert.equal((await again.held.find()).lost, false, 'nor after the app restarts');
  assert.equal(sealedRows(), 9, 'never deleted');
  await p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] });
  p.keychain.set('kmp-key-v1', sealedWith);
  assert.equal((await p.held.find()).lost, true, 'a new batch that cannot be opened is said again');
});

test('an app closed while the phone\'s picker was open says so once', async () => {
  const p = phone(); await p.store();
  await p.held.choosing(true);
  const again = phone(p.disk, p.keychain); await again.store();
  assert.deepEqual(plain(await again.held.find()), { held: null, lost: true });
  assert.deepEqual(plain(await again.held.find()), { held: null, lost: false });
  await again.held.choosing(true); await again.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] });
  assert.equal((await again.held.find()).lost, false, 'holding the pick takes the mark off');
});

test('a drop asked for after a hold is never overtaken by it', async () => {
  const p = phone(); await p.store();
  await Promise.all([p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] }), p.held.drop()]);
  assert.equal(p.rows().length, 0);
});

test('saving puts the photos in the vault and takes them off the waiting list in one step, or neither', async () => {
  const p = phone(); const store = await p.store();
  const vault = new vaultCore.Vault(store, random(32), random); await vault.load();
  await p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] });
  const drafts = eight.map(x => draft({ folder: 'tenant-repairs-deposit', kind: 'photo', filename: x.filename, mime: x.mime, bytes: x.bytes }));
  p.state.failOn = /DELETE FROM held/;
  await assert.rejects(vault.addMany(drafts, false, true), /disk/);
  assert.equal(p.rows().length, 9, 'still waiting');
  p.state.failOn = null;
  const again = new vaultCore.Vault(store, random(32), random);
  assert.equal(p.disk.prepare('SELECT COUNT(*) AS n FROM vault').get()!.n, 0, 'and nothing was half saved'); void again;
  await vault.addMany(drafts, false, true);
  assert.equal(vault.snapshot().items.length, 8);
  assert.equal(p.rows().length, 0, 'saved photos do not come back and save twice');
});

test('the free limit saves none of a batch that does not fit, and the whole batch stays waiting', async () => {
  const p = phone(); const store = await p.store();
  const vault = new vaultCore.Vault(store, random(32), random); await vault.load();
  for (let i = 0; i < 20; i++) await vault.add(draft(), false);
  await p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] });
  await assert.rejects(vault.addMany(eight.map(() => draft({ folder: 'tenant-repairs-deposit' })), false, true), /ITEM_LIMIT/);
  assert.equal(vault.snapshot().items.length, 20);
  assert.equal(p.rows().length, 9);
});

test('Erase everything also erases what was waiting', async () => {
  const p = phone(); const store = await p.store();
  await p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] });
  await store.erase();
  assert.equal(p.rows().length, 0);
});

test('a hold still queued when Erase everything runs writes nothing after the erase', async () => {
  const p = phone(); await p.store();
  p.keychain.set('kmp-lock-v1', JSON.stringify(await lock.createLock('123456', crypto.phrase(random), false, random)));
  // The hold has its key and is about to write when the person confirms the erase.
  const { hook } = p;
  let release = () => {}; const gate = new Promise<void>(r => { release = r; });
  let unlocked = () => {}; const passed = new Promise<void>(r => { unlocked = r; });
  hook.read = async k => { if (k === 'kmp-key-v1') await gate; };
  hook.wrote = k => { if (k === 'kmp-lock-v1') unlocked(); };
  const holding = p.held.hold({ folder: 'tenant-repairs-deposit', photos: eight, unread: [] });
  const erasing = p.eraseAll('123456');
  await passed; await new Promise(r => setTimeout(r, 100));
  release(); await Promise.all([holding, erasing]);
  assert.equal(p.rows().length, 0, 'no sealed photo is left after the erase');
});

test('a photo that cannot be read never takes the others with it, and is named by its place and file name', async () => {
  const assets = [1, 2, 3].map(n => ({ uri: `file:///${n}.jpg`, mimeType: 'image/jpeg', fileName: n === 2 ? 'IMG_0002.jpg' : null }));
  const read: ReadFile = async (uri, filename, mime) => { if (uri.includes('/2.')) throw Error('gone'); if (uri.includes('/3.')) throw Error('FILE_TOO_LARGE'); return { filename, mime, bytes: 'aW52ZW50ZWQ=' }; };
  const got = await readAssets(assets, read);
  assert.equal(got.picked.length, 1);
  assert.deepEqual(got.unread, [{ n: 2, name: 'IMG_0002.jpg', tooLarge: false }, { n: 3, name: null, tooLarge: true }]);
});

test('the notes about waiting photos fill in their numbers and names in every language', () => {
  for (const lang of model.LANGS) {
    const t = copy(lang);
    for (const line of [t('stillHere', { n: 8 }), t('overFree', { limit: 25, have: 20, n: 8 }), t('photosUnread', { list: 'IMG_2.jpg' })]) assert.doesNotMatch(line, /[{}]/, `${lang}: ${line}`);
    assert.match(t('overFree', { limit: 25, have: 20, n: 8 }), /25[\s\S]*20[\s\S]*8|20[\s\S]*8[\s\S]*25|8[\s\S]*20[\s\S]*25|25[\s\S]*8[\s\S]*20/, `${lang} says all three numbers`);
    assert.match(t('photosUnread', { list: 'IMG_2.jpg' }), /IMG_2\.jpg/);
  }
});

// The screen (app/index.tsx) has no test renderer: these read the source. The same steps run for real on the
// Simulator and in the web build (the PR's pictures).
const app = readFileSync('app/index.tsx', 'utf8');
const between = (from: string, to: string) => { const a = app.indexOf(from), b = app.indexOf(to, a + from.length); assert.ok(a > 0 && b > a, from); return app.slice(a, b); };

test('locking the app keeps what was chosen and not saved (it cleared it: the lost photos)', () => {
  const body = between('function lock() {', '\n  useEffect(');
  assert.doesNotMatch(body, /setPicked|setReplacement|setUnread|leavePicked|held\.drop/);
});

test('every unlock brings the waiting photos back, and a pick is sealed before the next step', () => {
  assert.match(between('const acceptVault', 'function lock()'), /void bringBack\(\);/);
  assert.match(between('async function accept(', 'function show('), /await keep\(\{ folder: draftNow\(\)\.folder, photos: got, unread: missed \}\);/);
  assert.match(between('async function bringBack()', 'function leavePicked'), /device\.held\.find\(\)[\s\S]*t\('heldCheckFailed'\)[\s\S]*t\('pickLost'\)[\s\S]*setScreen\('add'\)/);
});

test('a save that finishes after a lock does not leave the same photos ready to save again', () => {
  const save = between('async function saveDraft', 'async function pick(');
  assert.match(save, /vault\.addMany\(drafts, ent\.plus, picked\.length > 0\)/);
  assert.ok(save.indexOf('leavePicked()') > 0 && save.indexOf('leavePicked()') < save.indexOf('vaultRef.current !== vault'));
  assert.match(save, /resume\.current = 'folder'/);
});

const typed: pending.HeldForm = { item: null, folder: 'tenant-repairs-deposit', checklist: 'leak', kind: 'photo', title: 'Kitchen ceiling',
  note: 'Landlord texted back 3 May', date: '05/03/2026', time: '9:15 AM', unknown: false, tags: 'leak, kitchen' };

test('the name, date and note typed beside a photo survive the app being closed, sealed on the disk', async () => {
  const first = phone(); await first.store();
  await first.held.hold({ folder: typed.folder, photos: [photo(1)], unread: [] });
  await first.held.holdForm(typed);
  for (const r of first.rows()) assert.doesNotMatch(r.ciphertext, /Kitchen|Landlord|05\/03|tenant/);
  const again = phone(first.disk, first.keychain); await again.store();
  const found = plain(await again.held.find());
  assert.deepEqual(found.form, typed);
  assert.deepEqual(found.held.photos, [photo(1)]);
  // Choosing other photos does not cost what was typed, and taking the form off leaves the photos.
  await again.held.hold({ folder: typed.folder, photos: eight, unread: [] });
  assert.deepEqual(plain(await again.held.find()).form, typed);
  await again.held.holdForm(null);
  const left = plain(await again.held.find());
  assert.equal(left.form, undefined); assert.equal(left.held.photos.length, 8); assert.equal(left.lost, false);
});

test('a note typed with no photo comes back too, and Cancel lets it go', async () => {
  const p = phone(); await p.store();
  await p.held.holdForm({ ...typed, kind: 'note' });
  assert.deepEqual(plain(await p.held.find()), { held: null, lost: false, form: { ...typed, kind: 'note' } });
  await p.held.drop();
  assert.deepEqual(plain(await p.held.find()), { held: null, lost: false });
});

test('a replacement file chosen while changing an item comes back with the item it is for', async () => {
  const p = phone(); await p.store();
  await p.held.holdForm({ ...typed, item: 'item-1' });
  await p.held.hold({ folder: typed.folder, photos: [photo(2)], unread: [], item: 'item-1' });
  const found = plain(await p.held.find());
  assert.equal(found.held.item, 'item-1'); assert.equal(found.form.item, 'item-1'); assert.deepEqual(found.held.photos, [photo(2)]);
});

test('typing that cannot be opened again is said once, never read as nothing there', async () => {
  const p = phone(); await p.store();
  await p.held.holdForm(typed);
  p.disk.prepare("UPDATE held SET ciphertext = 'broken' WHERE slot = -3").run();
  assert.deepEqual(plain(await p.held.find()), { held: null, lost: true });
  assert.deepEqual(plain(await p.held.find()), { held: null, lost: false });
});

test('a saved item takes what was typed and the replacement off the waiting list in the same step', async () => {
  const p = phone(); const store = await p.store();
  const vault = new vaultCore.Vault(store, random(32), random); await vault.load();
  await p.held.holdForm(typed);
  const first = photo(1);
  const id = await vault.add(draft({ folder: 'tenant-repairs-deposit', kind: 'photo', filename: first.filename, mime: first.mime, bytes: first.bytes }), false);
  assert.equal(p.rows().length, 0, 'the typed form went with the save');
  const edited = { title: 'New', note: '', happenedOn: null, checklist: null, tags: [], folder: 'tenant-repairs-deposit' };
  await p.held.hold({ folder: edited.folder, photos: [photo(2)], unread: [], item: id });
  await p.held.holdForm({ ...typed, item: id });
  // A save the disk refuses keeps both.
  p.state.failOn = /INTO vault|UPDATE vault/;
  const { filename, mime, bytes } = photo(2);
  await assert.rejects(vault.edit(id, { ...edited, file: { filename, mime, bytes } }, true, false), /disk/);
  p.state.failOn = null;
  assert.equal(p.rows().length, 3);
  await vault.edit(id, { ...edited, file: { filename, mime, bytes } }, true, false);
  assert.equal(p.rows().length, 0);
  assert.equal(vault.snapshot().items[0].filename, filename);
});

test('Erase everything also erases what was typed', async () => {
  const p = phone(); const store = await p.store();
  await p.held.holdForm(typed); await store.erase();
  assert.equal(p.rows().length, 0);
});

test('the Add screen keeps typing before the lock, brings it back after the unlock, and writes none while saving', () => {
  assert.match(app, /if \(state === 'background' && vaultRef\.current\) \{ keepFormRef\.current\(\); lock\(\); \}/);
  assert.match(between('function keepForm()', 'const keepFormRef'), /saving\.current\) return;/);
  const save = between('async function saveDraft', 'async function pick(');
  assert.ok(save.indexOf('saving.current = true') < save.indexOf('vault.edit(') && /finally \{ saving\.current = false; \}/.test(save));
  const back = between('async function bringBack()', 'function leavePicked');
  assert.match(back, /found\.form/); assert.match(back, /if \(form\.current \|\| !vaultRef\.current\) return;/);
  // Tapping another kind lets the photos go, not the name and date.
  assert.match(app, /onPress=\{\(\) => \{ leavePicked\(true\); setDraft\(d => \(\{\.\.\.d,kind,/);
  assert.match(between('async function accept(', 'function show('), /unread: \[\], item: itemId \}\)/);
});

test('the recovery words typed on Restore wait out Android\'s file screen, off the box the lock screen shares', () => {
  assert.match(between('btn(\'restoreChoose\'', '</>'), /wordsAside\.current = vault \? wordInputNow\(\) : ''[\s\S]*finally \{ if \(vaultRef\.current\) wordsAside\.current = ''; \}/);
  assert.match(between('const acceptVault', 'function lock()'), /setWordInput\(resume\.current === 'restore' \? wordsAside\.current : ''\); wordsAside\.current = '';/);
  assert.doesNotMatch(between('function lock() {', '\n  useEffect('), /wordsAside/);
});
