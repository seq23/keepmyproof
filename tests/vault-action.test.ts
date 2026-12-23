import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderAll } from '../site/build.mjs';
import { FOLDERS } from '../site/cluster-copy.mjs';

// Every page ends in the site's one action (search check f9): the free printable checklists. The zh and
// ko vault pages reached them only through a footer link to /zh/ and /ko/, and the check never passed them.
test('every vault page, in all four languages, links a printable checklist in its own language', () => {
  const { files, pages } = renderAll();
  const published = new Set(Object.values(FOLDERS).flatMap((f) => Object.values(f.pdf)));
  const vault = pages.filter((p) => p.group === 'vault');
  assert.ok(vault.length >= 28, `only ${vault.length} vault pages`);
  const prefix = { es: 'lista-', zh: 'zh-', ko: 'ko-' } as Record<string, string>;
  for (const p of vault) {
    const lang = /^\/(es|zh|ko)\//.exec(p.path)?.[1];
    const main = /<main>([\s\S]*)<\/main>/.exec(files[p.file])?.[1] ?? '';
    const lists = [...main.matchAll(/href="\/checklists\/([^"]+\.pdf)"/g)].map((m) => m[1]);
    assert.ok(lists.length >= 1, `${p.path}: no printable checklist link`);
    for (const name of lists) assert.equal(/^(lista-|zh-|ko-)/.exec(name)?.[1], lang ? prefix[lang] : undefined, `${p.path}: ${name} is not in the page's language`);
    for (const name of lists) assert.ok(published.has(`/checklists/${name}`), `${p.path}: ${name} is not a published checklist`);
  }
});
