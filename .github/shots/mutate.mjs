// Throwaway: undo each fix in turn and prove its test goes red.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const run = () => spawnSync('npx', ['tsx', '--test', '--test-reporter=tap', 'tests/tenant-inventory-pages.test.ts'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const failed = (r) => [...r.stdout.matchAll(/^not ok \d+ - (.*)$/gm)].map((m) => m[1]);

const MUTATIONS = [
  ['M1 hub link removed', 'site/build.mjs', '${hubGuide(k, l)}', ''],
  ['M2 phone cell labels removed', 'site/build.mjs', "<td${stack ? ` data-h=\"${esc(head[i])}\"` : ''}>", '<td>'],
  ['M3 zTenant row dropped', 'site/landings-tenant.mjs', "['zTenant (iPhone, Android)'", "['Another app'"],
  ['M4 Sortly offline source dropped from the page', 'site/landings-tenant.mjs', 'sources: [S.sortly, S.umr, S.nestegg, S.homecontents, S.encircle, S.sortlyPrice, S.sortlyOffline,', 'sources: [S.sortly, S.umr, S.nestegg, S.homecontents, S.encircle, S.sortlyPrice,'],
];

const base = run();
if (base.status !== 0) { console.log(`BASE RED ${failed(base).join(' | ')}\n${base.stdout.slice(-3000)}`); process.exit(1); }
console.log('base green');
let bad = 0;
for (const [name, file, from, to] of MUTATIONS) {
  const src = readFileSync(file, 'utf8');
  if (!src.includes(from)) { console.log(`${name}: ANCHOR NOT FOUND`); bad++; continue; }
  writeFileSync(file, src.replace(from, () => to));
  const r = run();
  writeFileSync(file, src);
  const red = failed(r);
  if (r.status === 0 || !red.length) bad++;
  console.log(`${name}: ${r.status === 0 ? 'STAYED GREEN' : `red -> ${red.join(' | ')}`}`);
}
console.log(`MUTATE_DONE bad=${bad}`);
process.exit(bad ? 1 : 0);
