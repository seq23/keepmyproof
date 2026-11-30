// App Store Connect screenshots: puts store/app-store/<lang>/iphone-01..10.png (6.9", APP_IPHONE_67) and
// ipad-01..10.png (13", APP_IPAD_PRO_3GEN_129) on the editable iOS version, in order, for every language of store/.
// Never submits anything for review and never changes listing text. Keys from the Boss OS vault, never a command line:
//   cd ~/GitHub/boss-os && npm run -s vault:run -- node <repo>/scripts/store/asc-shots.mjs status|upload [version]
// status = read-only: per locale and set, how many screenshots and whether they are exactly store/ (MD5, in order).
// upload = for each set that differs: delete the old screenshots, reserve/upload/commit the new ones, then wait until
//          Apple has processed every one (COMPLETE). Ends with the status table; exit 0 only when every set matches.
// Exit 2 = NAMED STOP (keys, API, no editable version, a language with no localization, a FAILED asset).
import crypto from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const APP_ID = '6834891698';
export const SETS = { APP_IPHONE_67: 'iphone', APP_IPAD_PRO_3GEN_129: 'ipad' };
export const COUNT = 10;
/** Our language -> how its App Store localization starts (en-US, es-MX/es-ES, zh-Hans, ko). */
export const LANGS = { en: 'en-', es: 'es-', zh: 'zh-Hans', ko: 'ko' };
/** A language missing on Apple is added only when store/<lang>.md has its App Store fields (name, subtitle, keywords,
 *  promotional text); its description is the listing at the top of that file. es-MX is the Spanish most US Spanish speakers' stores show. */
export const NEW_LOCALE = { es: 'es-MX', zh: 'zh-Hans', ko: 'ko' };
/** The App Store text of one language from store/<lang>.md, or null when the file has no App Store fields.
 *  @param {string} md @param {string} lang
 *  @returns {{ name: string, subtitle: string, keywords: string, promotionalText: string, description: string } | null} */
export function storeFields(md, lang) {
  const field = (/** @type {string} */ k) => new RegExp(`[（(]${k}[^）)]*[）)][^：:\\n]*[：:]\\s*(.+)`).exec(md)?.[1]?.trim() ?? '';
  const f = { name: field('Name'), subtitle: field('Subtitle'), keywords: field('Keywords'), promotionalText: field('Promotional text'), description: '' };
  if ([f.name, f.subtitle, f.keywords, f.promotionalText].some(v => !v)) return null;
  const join = lang === 'zh' ? '' : ' ';
  f.description = md.split(/^## /m)[0].replace(/^# .*\n/, '').trim().split(/\n\s*\n/).map(p => p.split('\n').map(l => l.trim()).join(join)).join('\n\n');
  const max = { name: 30, subtitle: 30, keywords: 100, promotionalText: 170, description: 4000 };
  const over = /** @type {[keyof typeof f, number][]} */ (Object.entries(max)).filter(([k, n]) => [...f[k]].length > n).map(([k, n]) => `${k} ${[...f[k]].length}/${n}`);
  if (over.length) throw Error(`NAMED STOP [ASC_FIELD_TOO_LONG] ${lang}: ${over.join(', ')}`);
  return f;
}

/** States in which Apple lets a version's screenshots change. */
export const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const root = new URL('../../', import.meta.url);
const md5 = (b) => crypto.createHash('md5').update(b).digest('hex');

/** The store/ files of one language and device, in order, with their MD5. */
export function localShots(lang, kind) {
  return Array.from({ length: COUNT }, (_, i) => {
    const path = `store/app-store/${lang}/${kind}-${String(i + 1).padStart(2, '0')}.png`;
    if (!existsSync(new URL(path, root))) throw Error(`NAMED STOP [ASC_SHOT_FILE_MISSING] ${path}`);
    const bytes = readFileSync(new URL(path, root));
    return { path, name: path.split('/').pop(), bytes, md5: md5(bytes) };
  });
}

/** True when the set on Apple is exactly these files, in order, every one processed. */
export function setMatches(live, files) {
  return live.length === files.length && live.every((s, i) => s.attributes.sourceFileChecksum === files[i].md5 && s.attributes.assetDeliveryState?.state === 'COMPLETE');
}

function jwt() {
  const { ASC_API_KEY_P8, ASC_API_KEY_ID, ASC_API_ISSUER_ID } = process.env;
  if (!ASC_API_KEY_P8 || !ASC_API_KEY_ID || !ASC_API_ISSUER_ID) throw Error('NAMED STOP [ASC_KEYS_MISSING] run through the Boss OS vault');
  const p8 = ASC_API_KEY_P8.includes('BEGIN') ? ASC_API_KEY_P8 : Buffer.from(ASC_API_KEY_P8, 'base64').toString();
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1e3);
  const head = b64({ alg: 'ES256', kid: ASC_API_KEY_ID, typ: 'JWT' }), body = b64({ iss: ASC_API_ISSUER_ID, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' });
  return `${head}.${body}.${crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: p8, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}

function caller() {
  let token = jwt(), made = Date.now();
  return async (method, path, body) => {
    if (Date.now() - made > 15 * 60e3) { token = jwt(); made = Date.now(); }
    const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, { method, headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
    if (!r?.ok) throw Error(`NAMED STOP [ASC_API] ${method} ${path.split('?')[0]}: ${r ? `HTTP ${r.status} ${(await r.text()).slice(0, 300)}` : 'network'}`);
    return r.status === 204 ? null : r.json();
  };
}

const shotsOf = async (call, setId) => (await call('GET', `/v1/appScreenshotSets/${setId}/appScreenshots?limit=50`)).data ?? [];

async function upload(call, setId, f) {
  const res = await call('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName: f.name, fileSize: f.bytes.length },
    relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: setId } } } } });
  const { id, attributes } = res.data;
  for (const op of attributes.uploadOperations ?? []) {
    const headers = Object.fromEntries((op.requestHeaders ?? []).map(h => [h.name, h.value]));
    // Apple's upload host drops connections now and then: up to 4 tries, then a named stop with the cause.
    let r = null, cause = '';
    for (let t = 1; t <= 4 && !r?.ok; t++) {
      r = await fetch(op.url, { method: op.method, headers, body: f.bytes.subarray(op.offset, op.offset + op.length) }).catch(e => { cause = String(e?.cause?.code ?? e?.cause ?? e); return null; });
      if (!r?.ok && t < 4) await new Promise(ok => setTimeout(ok, 3000 * t));
    }
    if (!r) throw Error(`NAMED STOP [ASC_UPLOAD] ${f.path} part at ${op.offset}: no answer after 4 tries (${cause})`);
    if (!r.ok) throw Error(`NAMED STOP [ASC_UPLOAD] ${f.path} part at ${op.offset}: HTTP ${r.status}`);
  }
  await call('PATCH', `/v1/appScreenshots/${id}`, { data: { type: 'appScreenshots', id, attributes: { uploaded: true, sourceFileChecksum: f.md5 } } });
  return id;
}

async function main([mode = 'status', versionString = '1.0.1']) {
  if (!['status', 'upload'].includes(mode)) throw Error('NAMED STOP [USAGE] asc-shots.mjs status|upload [version]');
  const call = caller();
  const versions = (await call('GET', `/v1/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=20`)).data ?? [];
  const v = versions.find(x => x.attributes.versionString === versionString);
  if (!v) throw Error(`NAMED STOP [ASC_NO_VERSION] no iOS version ${versionString}; versions: ${versions.map(x => `${x.attributes.versionString} ${x.attributes.appStoreState}`).join(', ')}`);
  console.log(`version ${versionString}: ${v.attributes.appStoreState}`);
  if (mode === 'upload' && !EDITABLE.includes(v.attributes.appStoreState)) throw Error(`NAMED STOP [ASC_VERSION_NOT_EDITABLE] ${versionString} is ${v.attributes.appStoreState}`);
  const locs = (await call('GET', `/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).data ?? [];
  console.log(`localizations: ${locs.map(l => l.attributes.locale).join(', ')}`);
  // Missing, or there but empty (Apple makes an empty one when the app-level language is added).
  const missing = Object.keys(LANGS).filter(lang => !locs.some(l => l.attributes.locale.startsWith(LANGS[lang]) && l.attributes.description));
  const add = missing.map(lang => ({ lang, locale: NEW_LOCALE[lang], f: NEW_LOCALE[lang] ? storeFields(readFileSync(new URL(`store/${lang}.md`, root), 'utf8'), lang) : null })).filter(x => x.f);
  const skipped = missing.filter(lang => !add.some(x => x.lang === lang));
  for (const lang of skipped) console.log(`NOT ADDED ${lang}: no App Store localization, and store/${lang}.md has no App Store fields (name, subtitle, keywords) to add one with`);
  for (const { lang, locale, f } of add) {
    if (mode !== 'upload') { console.log(`would add ${locale} from store/${lang}.md`); continue; }
    // The app-level name and subtitle (privacy URL as the primary language has it), then the version's text.
    const info = (await call('GET', `/v1/apps/${APP_ID}/appInfos`)).data.find(i => EDITABLE.includes(i.attributes.appStoreState ?? i.attributes.state));
    if (!info) throw Error('NAMED STOP [ASC_APP_INFO_NOT_EDITABLE] no editable app info for the name and subtitle');
    const infoLocs = (await call('GET', `/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`)).data ?? [];
    if (!infoLocs.some(l => l.attributes.locale === locale)) {
      const privacyPolicyUrl = infoLocs.find(l => l.attributes.locale === 'en-US')?.attributes.privacyPolicyUrl;
      await call('POST', '/v1/appInfoLocalizations', { data: { type: 'appInfoLocalizations', attributes: { locale, name: f.name, subtitle: f.subtitle, ...(privacyPolicyUrl ? { privacyPolicyUrl } : {}) },
        relationships: { appInfo: { data: { type: 'appInfos', id: info.id } } } } });
    }
    const en = locs.find(l => l.attributes.locale === 'en-US')?.attributes ?? {};
    const attributes = { description: f.description, keywords: f.keywords, promotionalText: f.promotionalText, supportUrl: en.supportUrl, marketingUrl: en.marketingUrl };
    // Adding the app-level language makes Apple create the version's (empty) one too: fill it rather than add a second.
    const there = ((await call('GET', `/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).data ?? []).find(l => l.attributes.locale === locale);
    const made = there
      ? await call('PATCH', `/v1/appStoreVersionLocalizations/${there.id}`, { data: { type: 'appStoreVersionLocalizations', id: there.id, attributes } })
      : await call('POST', '/v1/appStoreVersionLocalizations', { data: { type: 'appStoreVersionLocalizations', attributes: { locale, ...attributes },
        relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } });
    if (there) locs.splice(locs.findIndex(l => l.id === there.id), 1, made.data); else locs.push(made.data);
    console.log(`added ${locale} from store/${lang}.md`);
  }
  const rows = [], work = [];
  for (const [lang, prefix] of Object.entries(LANGS)) for (const loc of locs.filter(l => l.attributes?.locale?.startsWith(prefix))) {
    const sets = (await call('GET', `/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets?limit=50`)).data ?? [];
    for (const [type, kind] of Object.entries(SETS)) {
      const files = localShots(lang, kind), set = sets.find(s => s.attributes.screenshotDisplayType === type);
      const live = set ? await shotsOf(call, set.id) : [];
      const ok = setMatches(live, files);
      rows.push({ locale: loc.attributes.locale, type, set, files, ok, count: live.length });
      if (!ok) work.push(rows.at(-1));
      if (!ok && mode === 'upload') {
        let setId = set?.id;
        if (!setId) setId = (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: type },
          relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } })).data.id;
        for (const s of live) await call('DELETE', `/v1/appScreenshots/${s.id}`);
        const ids = [];
        for (const f of files) ids.push(await upload(call, setId, f));
        // Apple keeps the reservation order; this pins it in case it did not.
        await call('PATCH', `/v1/appScreenshotSets/${setId}/relationships/appScreenshots`, { data: ids.map(id => ({ type: 'appScreenshots', id })) });
        rows.at(-1).setId = setId;
        console.log(`uploaded ${loc.attributes.locale} ${type}: ${ids.length}`);
      }
    }
  }
  if (mode === 'upload' && work.length) {
    // Apple processes each upload on its side: wait (up to 30 minutes) until every set reads back COMPLETE, in order.
    const until = Date.now() + 30 * 60e3;
    for (;;) {
      let pending = 0, failed = [];
      for (const r of rows) {
        const live = await shotsOf(call, r.setId ?? r.set.id);
        r.count = live.length; r.ok = setMatches(live, r.files);
        r.states = live.map(s => s.attributes.assetDeliveryState?.state);
        failed.push(...live.filter(s => s.attributes.assetDeliveryState?.state === 'FAILED').map(s => `${r.locale} ${r.type} ${s.attributes.fileName}: ${JSON.stringify(s.attributes.assetDeliveryState.errors ?? [])}`));
        if (!r.ok) pending += 1;
      }
      if (failed.length) throw Error(`NAMED STOP [ASC_ASSET_FAILED] ${failed.join('; ')}`);
      if (!pending || Date.now() > until) break;
      await new Promise(res => setTimeout(res, 20e3));
    }
  }
  console.log('\n| locale | set | on Apple | matches store/ (MD5, order, COMPLETE) |\n|---|---|---|---|');
  for (const r of rows) console.log(`| ${r.locale} | ${r.type} | ${r.count} | ${r.ok ? 'yes' : `NO${r.states ? ` (${[...new Set(r.states)].join(',')})` : ''}`} |`);
  const bad = rows.filter(r => !r.ok);
  if (bad.length && mode === 'upload') { console.log(`NAMED STOP [ASC_NOT_MATCHING] ${bad.length} set(s) do not read back as store/`); return 2; }
  console.log(mode === 'status' ? `${bad.length} of ${rows.length} sets differ from store/.` : `OUTPUT asc screenshots: ${rows.length} sets read back as store/, ${COUNT} COMPLETE each. Nothing submitted for review.`);
  return 0;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e?.message ?? e); process.exitCode = 2; });
