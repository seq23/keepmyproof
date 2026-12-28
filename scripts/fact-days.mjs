#!/usr/bin/env node
// Records the day each fact value appeared: node scripts/fact-days.mjs (run after editing a fact or a
// translation, and commit site/data/fact-days.json with it). A value already in git history gets the
// day it arrived there; a value not committed yet is changing now, so it gets today.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFacts, buildDay } from '../site/build.mjs';
import { valuesOf } from '../site/lib/fact-days.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RECORD = join(ROOT, 'site', 'data', 'fact-days.json');
const DIRS = ['site/data/facts', 'site/data/translations'];

const run = (cwd) => (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 });

/** The facts and translations as they were at one commit. */
function at(git, sha) {
  const facts = {}, translations = {};
  for (const path of git('ls-tree', '-r', '--name-only', sha, '--', ...DIRS).split('\n').filter((p) => p.endsWith('.json'))) {
    const [, , kind, folder] = path.split('/'), data = JSON.parse(git('show', `${sha}:${path}`));
    if (kind === 'facts') (facts[folder] ||= []).push(data);
    else (translations[folder] ||= {})[`${data.subtopic}.${data.lang}`] = data;
  }
  return { facts, translations };
}

/** For every value in HEAD: the day it arrived and has stayed since. */
export function arrivalDays(root = ROOT) {
  const git = run(root);
  if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') throw Error('NAMED STOP [SHALLOW_HISTORY] fetch the full history first (git fetch --unshallow)');
  const since = new Map();
  for (const line of git('log', '--reverse', '--first-parent', '--format=%H %cs', '--', ...DIRS).split('\n').filter(Boolean)) {
    const [sha, day] = line.split(' '), now = valuesOf(at(git, sha));
    for (const key of now) if (!since.has(key)) since.set(key, day);
    for (const key of [...since.keys()]) if (!now.has(key)) since.delete(key);
  }
  if (!since.size) throw Error('NAMED STOP [NO_HISTORY] no fact value found in git history');
  return since;
}

export const readRecord = () => JSON.parse(readFileSync(RECORD, 'utf8')).days;

/** The record for the values as they are now: a recorded day is kept, a new value gets history or today. */
export function stamp(values, record, history, today) {
  return Object.fromEntries([...values].sort().map((key) => [key, record[key] || history.get(key) || today]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let record = {};
  try { record = readRecord(); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const values = valuesOf(loadFacts()), fresh = [...values].filter((key) => !record[key]);
  const days = stamp(values, record, fresh.length ? arrivalDays() : new Map(), buildDay());
  writeFileSync(RECORD, `${JSON.stringify({ schema: 'kmp-fact-days-v1', days }, null, 1)}\n`);
  console.log(`fact-days: ${values.size} values, ${fresh.length} newly recorded`);
}
