// Uploads the signed .aab straight to Google Play's INTERNAL testing track as a DRAFT, with the Play
// Developer API and the upload service account android-store-build.yml already uses. No Expo queue: on
// 4 Dec 2026 an `eas submit` of versionCode 9 sat IN_QUEUE for over an hour (run 47361995741) and the job
// timed out. Nothing goes to production, closed or open testing, or review. One edit: any error before
// the commit deletes it, so nothing half-done is left on Play. play-track-check.mjs then reads it back.
// Usage: GOOGLE_PLAY_UPLOAD_SA_JSON=… node scripts/store/play-internal-upload.mjs <versionCode> <app.aab>
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gscToken } from '../lib/gsc.mjs';
import { PACKAGE, UPLOAD, playCaller } from './play-release.mjs';

/** The internal track after the upload: every release that is not a draft stays; one draft of <code> replaces any old draft. */
export function internalTrack(internal, code) {
  const kept = (internal?.releases ?? []).filter((r) => r.status !== 'draft');
  return { track: 'internal', releases: [...kept, { versionCodes: [String(code)], status: 'draft' }] };
}

/** One upload, with Play passed in (tests use a fake). Throws a NAMED STOP; never returns on a half-done edit. */
export async function upload(code, bytes, { call, log = console.log }) {
  if (!/^\d+$/.test(String(code ?? ''))) throw Error(`NAMED STOP [USAGE] versionCode "${code}" is not a whole number`);
  if (!bytes?.length) throw Error('NAMED STOP [AAB_MISSING] the .aab is empty or unreadable');
  let id, committed = false;
  try {
    ({ id } = await call('POST', ''));
    const sent = await call('POST', '', bytes, { url: `${UPLOAD}/${PACKAGE}/edits/${id}/bundles?uploadType=media`, type: 'application/octet-stream' });
    // Play reads the versionCode from the bundle itself: it must be the one EAS gave this build.
    if (String(sent?.versionCode) !== String(code)) throw Error(`NAMED STOP [VERSION_CODE_MISMATCH] Play read versionCode ${sent?.versionCode ?? 'none'} from the .aab, expected ${code}`);
    const { tracks = [] } = await call('GET', `/${id}/tracks`);
    await call('PUT', `/${id}/tracks/internal`, internalTrack(tracks.find((t) => t.track === 'internal'), code));
    await call('POST', `/${id}:commit`); committed = true;
    log(`play internal upload: versionCode ${code} committed as an internal DRAFT`);
  } catch (e) {
    throw Error(`${e?.message ?? e} | nothing was committed to Play (the edit is deleted)`);
  } finally { if (!committed && id) await call('DELETE', `/${id}`).catch(() => {}); }
}

async function main([code, aab]) {
  const raw = process.env.GOOGLE_PLAY_UPLOAD_SA_JSON;
  if (!raw) throw Error('NAMED STOP [SECRET_MISSING] GOOGLE_PLAY_UPLOAD_SA_JSON is not in the environment');
  if (!aab) throw Error('NAMED STOP [USAGE] play-internal-upload.mjs <versionCode> <app.aab>');
  const token = await gscToken(JSON.parse(raw), 'https://www.googleapis.com/auth/androidpublisher');
  await upload(code, readFileSync(aab), { call: playCaller(token) });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).catch((e) => { console.error(e?.message ?? e); process.exitCode = 1; });
