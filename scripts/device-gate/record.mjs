// Writes release/device-gate.json. Two steps, each refusing anything short of a pass:
// 1. From a device gate run's result.json (scripts/device-gate/gate.ts), only when every Simulator check passed and the
//    store-build smoke check passed (the other checks run on the gate build). The purchase check stays false (a
//    Simulator cannot buy), which is enough for a TestFlight upload and never for a submission.
//      node scripts/device-gate/record.mjs <result.json> <run url>
// 2. Her TestFlight sandbox Buy + Restore on a real iPhone (her yes, 27 Nov 2026), on the build that will be submitted:
//      node scripts/device-gate/record.mjs --purchase --build <n> --date <YYYY-MM-DD> --by "<who tapped>" --restored
// 3. Or her written waiver of that purchase for ONE build (owner only, her words quoted; the check stays false):
//      node scripts/device-gate/record.mjs --owner-waiver --build <n> --by "<her words>" --date <YYYY-MM-DD>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { DEVICE_CHECKS, SIMULATOR_CHECKS, PURCHASE_CHECK, purchaseProblems, waiverProblems, waiverLine } from '../release-gate.mjs';
import { SMOKE } from './result.mjs';

/** @param {any} result @param {{ run: string, version: string | undefined }} o */
export function record(result, { run, version }) {
  const missing = [];
  const checks = {}, evidence = {};
  for (const c of SIMULATOR_CHECKS) {
    const r = result.checks?.[c];
    const ok = r?.result === 'pass';
    if (!ok) missing.push(`${c}: ${r?.result ?? 'absent'}`);
    checks[c] = ok; evidence[c] = r?.evidence ?? '';
  }
  if (result.checks?.[SMOKE]?.result !== 'pass') missing.push(`${SMOKE}: ${result.checks?.[SMOKE]?.result ?? 'absent'}`);
  if (missing.length) throw Error(`NAMED STOP [DEVICE_GATE_NOT_PASSED] ${missing.join('; ')}`);
  if (!result.device || !/simulator|iphone|ipad/i.test(result.device)) throw Error('NAMED STOP [DEVICE_UNNAMED] the run does not say which device it ran on');
  if (!version) throw Error('NAMED STOP [VERSION_UNREADABLE] no app version to record against');
  checks[PURCHASE_CHECK] = false;
  evidence[PURCHASE_CHECK] = 'Pending: a TestFlight sandbox Buy + Restore on a real iPhone (record.mjs --purchase).';
  return { version, device: result.device, run, commit: result.commit, checks, evidence, storeBuild: result.checks[SMOKE].evidence };
}

/** Adds her TestFlight Buy + Restore to a Simulator record of the same version. @param {any} existing */
export function recordPurchase(existing, { build, date, by, restored, version, now = Date.now() }) {
  if (!existing || existing.version !== version || SIMULATOR_CHECKS.some(c => existing.checks?.[c] !== true))
    throw Error(`NAMED STOP [SIMULATOR_GATE_NOT_RECORDED] release/device-gate.json has no passing Simulator record for ${version}; record the device gate run first.`);
  const purchase = { build: String(build ?? ''), date, tappedBy: by, restored: restored === true, how: 'TestFlight build, Apple sandbox account, real iPhone' };
  const why = purchaseProblems(purchase, { build: purchase.build, now });
  if (why.length) throw Error(`NAMED STOP [PURCHASE_NOT_RECORDED] ${why.join('; ')}`);
  return { ...existing, checks: { ...existing.checks, [PURCHASE_CHECK]: true },
    evidence: { ...existing.evidence, [PURCHASE_CHECK]: `Bought Plus and restored it in TestFlight build ${purchase.build} on ${date} (${by}).` }, purchase };
}

/** Adds her owner waiver of the purchase check for ONE build. The check stays false; the waiver replaces any earlier one. @param {any} existing */
export function recordWaiver(existing, { build, by, date, version, now = Date.now() }) {
  if (!existing || existing.version !== version || SIMULATOR_CHECKS.some(c => existing.checks?.[c] !== true))
    throw Error(`NAMED STOP [SIMULATOR_GATE_NOT_RECORDED] release/device-gate.json has no passing Simulator record for ${version}; a waiver covers only the purchase.`);
  const ownerWaiver = { check: PURCHASE_CHECK, build: String(build ?? ''), by: typeof by === 'string' ? by.trim() : by, date };
  const why = waiverProblems(ownerWaiver, { build: ownerWaiver.build, now });
  if (why.length) throw Error(`NAMED STOP [WAIVER_NOT_RECORDED] ${why.join('; ')}`);
  return { ...existing, ownerWaiver };
}

if (process.argv[1] === import.meta.filename) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
  const version = /version:\s*'([^']+)'/.exec(readFileSync('app.config.ts', 'utf8'))?.[1];
  const file = 'release/device-gate.json';
  let out;
  if (process.argv.includes('--owner-waiver')) {
    const existing = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    out = recordWaiver(existing, { build: arg('--build'), by: arg('--by'), date: arg('--date'), version });
    console.log(waiverLine(out.ownerWaiver));
  } else if (process.argv.includes('--purchase')) {
    const existing = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    out = recordPurchase(existing, { build: arg('--build'), date: arg('--date'), by: arg('--by'), restored: process.argv.includes('--restored'), version });
  } else {
    const [res, run] = process.argv.slice(2);
    out = record(JSON.parse(readFileSync(res, 'utf8')), { run, version });
  }
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  const passed = DEVICE_CHECKS.filter(c => out.checks[c] === true).length;
  console.log(`${file}: ${passed} of ${DEVICE_CHECKS.length} checks passed for ${version} on ${out.device}${out.purchase ? `; TestFlight Buy + Restore on build ${out.purchase.build}` : '; the TestFlight Buy + Restore is still to come (submit waits for it)'}`);
}
