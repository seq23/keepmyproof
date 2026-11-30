// Google Play phone screenshots only: puts store/play/<lang>/phone-01..08.png on every Play listing language, in order.
// One edit; no release, no track, no listing text. The same Play caller and key as play-release.mjs:
//   cd ~/GitHub/boss-os && npm run -s vault:run -- node <repo>/scripts/store/play-shots.mjs status|upload
// status = read-only; upload = deleteall + the 8 new ones for each language that differs, commit, then a fresh edit must
// read every language back as store/play (SHA-256, in order). Exit 0 only then; 2 = NAMED STOP.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gscToken } from '../lib/gsc.mjs';
import { playCaller, shotUploadUrl, shotPaths, shotsDiffer, LOCALES } from './play-release.mjs';

const root = new URL('../../', import.meta.url);
const sha = (b) => createHash('sha256').update(b).digest('hex');

/** Reads every listed language's screenshots and compares them with store/play. Returns rows. */
export async function compare(call, id, files) {
  const { listings = [] } = await call('GET', `/${id}/listings`);
  const rows = [];
  for (const [lang, locale] of Object.entries(LOCALES)) {
    if (!listings.some(l => l.language === locale)) { rows.push({ lang, locale, count: 0, ok: false, absent: true }); continue; }
    const { images = [] } = await call('GET', `/${id}/listings/${locale}/phoneScreenshots`);
    rows.push({ lang, locale, count: images.length, ok: !shotsDiffer(images.map(i => i.sha256), files[lang].map(f => f.sha)) });
  }
  return rows;
}

/** status or upload, with Play passed in. Returns the exit code. */
export async function run(mode, { call, files, log = console.log }) {
  if (!['status', 'upload'].includes(mode)) throw Error('NAMED STOP [USAGE] play-shots.mjs status|upload');
  let id, committed = false;
  try {
    ({ id } = await call('POST', ''));
    const rows = await compare(call, id, files);
    const absent = rows.filter(r => r.absent);
    if (absent.length) { log(`NAMED STOP [PLAY_LISTING_MISSING] Play has no listing for ${absent.map(r => r.locale).join(', ')} (added only by play-release send)`); return 2; }
    const work = rows.filter(r => !r.ok);
    if (mode === 'upload' && work.length) {
      for (const r of work) {
        await call('DELETE', `/${id}/listings/${r.locale}/phoneScreenshots`);
        for (const f of files[r.lang]) await call('POST', '', f.bytes, { url: shotUploadUrl(id, r.locale), type: 'image/png' });
        log(`uploaded ${r.locale}: ${files[r.lang].length}`);
      }
      // Screenshots alone are sent without review on an app already live; Play asks for this flag when it is needed.
      try { await call('POST', `/${id}:commit`); }
      catch (e) { if (!/changesNotSentForReview/.test(String(e?.message))) throw e; await call('POST', `/${id}:commit?changesNotSentForReview=true`); }
      committed = true;
    }
    const after = committed ? await (async () => { const fresh = (await call('POST', '')).id; try { return await compare(call, fresh, files); } finally { await call('DELETE', `/${fresh}`).catch(() => {}); } })() : rows;
    log('\n| Play locale | on Play | matches store/play (SHA-256, order) |\n|---|---|---|');
    for (const r of after) log(`| ${r.locale} | ${r.count} | ${r.ok ? 'yes' : 'NO'} |`);
    const bad = after.filter(r => !r.ok);
    if (mode === 'upload' && bad.length) { log(`NAMED STOP [NOT_ON_PLAY] ${bad.map(r => r.locale).join(', ')} do not read back as store/play`); return 2; }
    log(mode === 'status' ? `${bad.length} of ${after.length} languages differ from store/play.` : `OUTPUT play screenshots: ${after.length} languages read back as store/play, ${files.en.length} each. No release, no track change.`);
    return 0;
  } catch (e) {
    throw Error(`${e?.message ?? e} | ${committed ? 'Play accepted the commit; run status to see what it shows' : 'nothing was committed to Play (the edit is deleted)'}`);
  } finally { if (!committed && id) await call('DELETE', `/${id}`).catch(() => {}); }
}

export function repoShots() {
  return Object.fromEntries(Object.keys(LOCALES).map(lang => [lang, shotPaths(lang).map(p => { const bytes = readFileSync(new URL(p, root)); return { bytes, sha: sha(bytes) }; })]));
}

async function main([mode = 'status']) {
  const raw = process.env.GOOGLE_PLAY_UPLOAD_SA_JSON;
  if (!raw) throw Error('NAMED STOP [SECRET_MISSING] GOOGLE_PLAY_UPLOAD_SA_JSON is not in the environment (run through vault:run)');
  const token = await gscToken(JSON.parse(raw), 'https://www.googleapis.com/auth/androidpublisher');
  return run(mode, { call: playCaller(token), files: repoShots() });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e?.message ?? e); process.exitCode = 2; });
