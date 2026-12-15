// 15 Dec 2026 (livefix for #84): the search engine's relevance screen reads `audience` and `topics`
// from search-loop.config.json and refuses any search "not this audience". Three of the five ChatGPT
// seeds (home inventory for an insurance claim, move-in photos for a deposit) were refused on 7 Dec
// because the audience left out the renter and home-inventory folders the product facts already claim.
// The seeds, the audience and the product facts must describe the same app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import cfg from '../search-loop.config.json';

const folders: { fact: RegExp; audience: RegExp; topic: RegExp }[] = [
  { fact: /tenant move-in and move-out/i, audience: /renter|tenant/i, topic: /deposit|move.?in|move.?out|apartment/i },
  { fact: /home inventory for insurance/i, audience: /inventory/i, topic: /inventory/i },
];

test('every folder the product facts claim is named in the audience and in a topic', () => {
  const facts = (cfg.product.facts as string[]).join(' ');
  for (const f of folders) {
    assert.match(facts, f.fact, 'product facts no longer mention this folder: update this test');
    assert.match(cfg.audience, f.audience, `audience omits ${f.audience}`);
    assert.ok(cfg.topics.some(t => f.topic.test(t)), `no topic for ${f.topic}`);
  }
});

test('the private photo vault seeds are inside the audience', () => {
  assert.match(cfg.audience, /private photo vault/i);
  assert.ok(cfg.seeds.some(s => /photo vault/i.test(s.query)));
});
