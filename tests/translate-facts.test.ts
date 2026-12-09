// scripts/translate-facts.mjs asks the one model plan (kind 4) through search-loop/free-reader:
// it never names a model, a setup stop ends the run, a busy plan leaves the batch untranslated,
// and a paid answer is never swallowed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error search-loop ships plain .mjs with no types
import { PaidCostError } from 'search-loop/free-reader';
import { ask, PLAN_KIND } from '../scripts/translate-facts.mjs';

const MSG = [{ role: 'user', content: 'TEST translate' }];
const reader = (answers: unknown[]) => {
  const calls: any[] = [];
  const read = async (opts: any) => { calls.push(opts); const a = answers.shift(); if (a instanceof Error) throw a; return a; };
  return { read, calls };
};

test('asks the plan for public bulk writing (kind 4) and returns the parsed answer with the model that wrote it', async () => {
  const { read, calls } = reader([{ ok: true, text: 'here {"t":{"a":"甲"}}', model: 'plan-model', lane: 'gemini_free' }]);
  const r = await ask(MSG, { read });
  assert.equal(PLAN_KIND, 4);
  assert.equal(calls[0].kind, 4);
  assert.deepEqual(calls[0].messages, MSG);
  assert.equal(calls[0].model, undefined);
  assert.deepEqual(r, { model: 'plan-model', out: { t: { a: '甲' } } });
});

test('an answer that is not JSON is asked once more, then gives up', async () => {
  const twice = reader([{ ok: true, text: 'no json', model: 'm' }, { ok: true, text: '{"t":{}}', model: 'm2' }]);
  assert.deepEqual(await ask(MSG, { read: twice.read }), { model: 'm2', out: { t: {} } });
  const never = reader([{ ok: true, text: '{broken', model: 'm' }, { ok: true, text: 'still none', model: 'm' }]);
  assert.equal(await ask(MSG, { read: never.read }), null);
  assert.equal(never.calls.length, 2);
});

test('every $0 lane busy leaves the batch untranslated (null), never a made-up answer', async () => {
  const { read } = reader([{ ok: false, stop: 'NO_FREE_MODEL', reason: 'all out' }]);
  assert.equal(await ask(MSG, { read }), null);
});

for (const stop of ['MODEL_PLAN_UNREADABLE', 'FREE_MODEL_KEY_MISSING']) {
  test(`${stop} stops the whole run with exit 2`, async () => {
    const { read } = reader([{ ok: false, stop, reason: 'TEST' }]);
    await assert.rejects(ask(MSG, { read }), (e: any) => e.exitCode === 2 && e.message.includes(stop));
  });
}

test('a paid or off-plan answer (PaidCostError) is never swallowed', async () => {
  const { read } = reader([new PaidCostError('TEST cost reported')]);
  await assert.rejects(ask(MSG, { read }), PaidCostError);
});
