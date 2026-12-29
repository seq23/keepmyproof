// Weekly entity watch (search-readiness k6): every sameAs profile (from site/data/entity.json plus active SITE.stores) must still
// resolve, and the live homepage must carry the same sameAs and the Spry Labs parent. A dead profile
// (404/410 or no answer) is NAMED STOP [SAMEAS_DEAD]: correct its authoritative source and land. Each profile is asked once, plainly, with no browser name. One that refuses is
// listed under COULD NOT READ, OPEN BY HAND: it is not proof the profile is gone. Read-only, no credentials.
import { readFileSync } from 'node:fs';
import { sameAsVerdict } from './lib/sameas-status.mjs';
import { entityProfiles } from '../site/lib/stores.mjs';
const entity = JSON.parse(readFileSync(new URL('../site/data/entity.json', import.meta.url), 'utf8'));
const profiles = entityProfiles(entity.sameAs || []);
const stops = [], hand = [];
if (!profiles.length) stops.push('NAMED STOP [SAMEAS_EMPTY] entity.json lists no external profile');
for (const u of profiles) {
  const r = await fetch(u, { signal: AbortSignal.timeout(20000) }).catch((e) => ({ status: 0, statusText: e.message }));
  console.log(`sameAs ${u} -> ${r.status}`);
  const v = sameAsVerdict(r.status);
  if (v === 'dead') stops.push(`NAMED STOP [SAMEAS_DEAD] ${u} answers ${r.status || r.statusText}: check its authoritative source in site/data/entity.json or site/config.mjs`);
  else if (v === 'unverified') hand.push(`- ${u} (HTTP ${r.status})`);
}
const html = await (await fetch(entity.url, { signal: AbortSignal.timeout(20000) })).text();
const graph = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1] || '{"@graph":[]}')['@graph'];
const org = graph.find((n) => n['@id'] === entity['@id']);
if (!org) stops.push(`NAMED STOP [ENTITY_NOT_LIVE] ${entity.url} has no Organization ${entity['@id']}`);
else {
  if (JSON.stringify(org.sameAs || []) !== JSON.stringify(profiles)) stops.push(`NAMED STOP [SAMEAS_DRIFT] live sameAs ${JSON.stringify(org.sameAs)} differs from expected profiles (deploy main)`);
  if (org.parentOrganization?.['@id'] !== entity.parentOrganization['@id']) stops.push('NAMED STOP [PARENT_MISSING] the live Organization does not name Spry Labs as parentOrganization');
}
console.log([`COULD NOT READ, OPEN BY HAND: ${hand.length} address${hand.length === 1 ? '' : 'es'}, not checked in this run`, ...hand].join('\n'));
console.log(`OUTPUT entity-watch profiles=${profiles.length} pending=${(entity.profiles_pending || []).length} by_hand=${hand.length} stops=${stops.length}`);
for (const s of stops) console.error(s);
process.exit(stops.length ? 1 : 0);
