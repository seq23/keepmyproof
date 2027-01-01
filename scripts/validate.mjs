import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import { drift, FLOW, APP } from './lib/preview-flow.mjs';
const registry=JSON.parse(readFileSync('validators.registry.json','utf8'));
const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
if(!files.length)throw Error('NO_FILES');
// Pictures are not text: their compressed bytes read as utf8 throw up fake "emails" (random bytes around an @). So only
// the text a picture can carry, its metadata chunks (imageMeta), goes through the same public-data checks as any file.
const IMAGE=/\.(png|jpe?g)$/i;
const images=files.filter(f=>IMAGE.test(f)&&!f.startsWith('assets/'));
const texts=files.filter(f=>!f.endsWith('package-lock.json')&&!f.startsWith('assets/')&&!IMAGE.test(f)).map(f=>[f,readFileSync(f,'utf8')]);
/** The text a picture carries: its PNG tEXt, iTXt, zTXt and eXIf chunks, or its JPEG APP1 (Exif, XMP) and COM segments. */
function imageMeta(b){
  const parts=[];
  if(b.readUInt32BE(0)===0x89504e47){for(let i=8;i+8<=b.length;){const len=b.readUInt32BE(i),type=b.toString('latin1',i+4,i+8);if(['tEXt','iTXt','zTXt','eXIf'].includes(type))parts.push(b.toString('utf8',i+8,i+8+len));if(type==='IEND')break;i+=12+len;}}
  else if(b[0]===0xff&&b[1]===0xd8){for(let i=2;i+4<=b.length&&b[i]===0xff;){const m=b[i+1],len=b.readUInt16BE(i+2);if(m===0xda||m===0xd9)break;if(m===0xe1||m===0xfe)parts.push(b.toString('utf8',i+4,i+2+len));i+=2+len;}}
  else throw Error(`NOT_AN_IMAGE: ${b.length} bytes that are neither PNG nor JPEG`);
  return parts.join('\n');
}
const app=texts.filter(([f])=>/^(src|app)\//.test(f));
// Public business addresses the website shows on purpose: the app's own domain, and the Spry Labs
// contact used until a keepmyproof.com mailbox exists (release gate SUPPORT_ADDRESS_NOT_ON_DOMAIN).
const PUBLIC_ADDRESS=e=>/@keepmyproof\.com$/i.test(e)||e.toLowerCase()==='hello@theindustryguides.com';
const sha=s=>createHash('sha256').update(s.toLowerCase()).digest('hex');
const privateHashes=JSON.parse(readFileSync('scripts/private-hashes.json','utf8'));
const REVIEW_FILE='src/billing/review.android.ts',REVIEW_URL='https://keepmyproof.com/api/review';
const reviewFetch=(f,node)=>{
  if(f!==REVIEW_FILE||node.text!=='fetch')return false;
  const call=node.parent;
  if(!ts.isCallExpression(call)||call.expression!==node||!call.arguments.length)return false;
  const url=call.arguments[0].getText();
  return url==='REVIEW_URL'||url==='`${REVIEW_URL}/unlock`';
};
const checks={
  'public-data':()=>{
    const bad=[];
    for(const [f,s] of [...texts,...images.map(f=>[f,imageMeta(readFileSync(f))])]){
      if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:ghp_|gho_|github_pat_|sk_live_|sk_test_)[A-Za-z0-9_]{16,}|\bAKIA[A-Z0-9]{16}\b/.test(s))bad.push(f);
      const emails=s.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)||[];
      if(emails.some(e=>!e.endsWith('@users.noreply.github.com')&&!e.endsWith('@example.invalid')&&!PUBLIC_ADDRESS(e)))bad.push(f);
      // Research facts quote official government pages verbatim (scripts/verify-facts.mjs checks every
      // quote on its .gov source), so their office phone numbers and street names are public record
      // (e.g. a VA office on a street that shares a private name). Secrets and emails are still checked.
      const officialRecord=f.startsWith('site/data/facts/')||f.startsWith('site/data/translations/');
      if(!officialRecord&&/\(\d{3}\)\s*\d{3}[- ]\d{4}/.test(s))bad.push(f);
      if(!officialRecord&&s.split(/[^\p{L}\p{N}@._+-]+/u).some(w=>w.length>3&&privateHashes.includes(sha(w))))bad.push(f);
    }
    if(bad.length)throw Error(`PRIVATE_DATA: ${[...new Set(bad)].join(', ')}`);
  },
  'local-only':()=>{
    // The one network call besides RevenueCat (Google Play's review code, REVIEW-UNLOCK-DESIGN.md): fetch is allowed
    // only in REVIEW_FILE, only as a direct call whose URL is its REVIEW_URL constant (or REVIEW_URL + "/unlock"), and
    // that file may hold no other URL. Any other fetch, in any file, is still NETWORK_CALL (scripts/prove-safety.mjs).
    if(!app.some(([f,s])=>f===REVIEW_FILE&&s.includes(`const REVIEW_URL = '${REVIEW_URL}'`)))throw Error(`REVIEW_URL_MISSING ${REVIEW_FILE}`);
    const allowed=new Set(Object.keys(JSON.parse(readFileSync('package.json','utf8')).dependencies));
    for(const [f,s] of app){
      const ast=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
      const visit=node=>{
        if(ts.isImportDeclaration(node)&&ts.isStringLiteral(node.moduleSpecifier)){
          const name=node.moduleSpecifier.text,root=name.startsWith('@')?name.split('/').slice(0,2).join('/'):name.split('/')[0];
          if(!name.startsWith('.')&&!allowed.has(root)&&root!=='react-native')throw Error(`UNREVIEWED_IMPORT ${f}`);
          if(/analytics|sentry|bugsnag|firebase|supabase|axios|amplitude|segment|mixpanel/i.test(name))throw Error(`REMOTE_SDK ${f}`);
          if(name==='react-native-purchases'&&f!=='src/billing/revenuecat.ts')throw Error(`BILLING_BOUNDARY ${f}`);
        }
        if(ts.isIdentifier(node)&&['fetch','XMLHttpRequest','WebSocket','EventSource','sendBeacon'].includes(node.text)&&!reviewFetch(f,node))throw Error(`NETWORK_CALL ${f}`);
        // REVIEW_URL is declared once, at the top of REVIEW_FILE: a parameter or inner const of that name would let
        // fetch(REVIEW_URL) reach any URL.
        if(f===REVIEW_FILE&&ts.isIdentifier(node)&&node.text==='REVIEW_URL'&&node.parent?.name===node&&!(ts.isVariableDeclaration(node.parent)&&node.parent.parent?.parent?.parent===ast))throw Error(`NETWORK_CALL ${f}: REVIEW_URL declared again`);
        if(f===REVIEW_FILE&&ts.isStringLiteralLike(node)&&/^https?:\/\//.test(node.text)&&!(node.text===REVIEW_URL&&ts.isVariableDeclaration(node.parent)&&node.parent.name.getText()==='REVIEW_URL'))throw Error(`NETWORK_ENDPOINT ${f}`);
        if(ts.isStringLiteralLike(node)&&/^https?:\/\//.test(node.text)){
          const u=new URL(node.text);
          if(!['keepmyproof.com','www.va.gov'].includes(u.hostname))throw Error(`NETWORK_ENDPOINT ${f}`);
        }
        ts.forEachChild(node,visit);
      };visit(ast);
    }
  },
  'honest-claims':()=>{
    const content=texts.filter(([f])=>f==='src/strings.ts'||f.startsWith('store/'));
    if(!content.length)throw Error('NO_APP_CONTENT');
    const site=texts.filter(([f])=>f.startsWith('site/')&&f.endsWith('.mjs'));
    if(!site.length)throw Error('NO_SITE_CONTENT');
    // EN and ES: prohibited evidence/security claims (R-ADV-01/02) and race-labelled branding, in the
    // app, store and website copy; also "kept out of your camera roll" about the app, which is untrue on
    // Android (the original stays until the person deletes it; only the app's copy is kept out). Competitor names (R-REPO-06): never in app or store copy; the
    // website may compare.
    const claims=/court.admissible|admisibles? (?:en|ante) (?:el |la |un )?(?:tribunal|corte|juicio)|unhackable|imposible de hackear|inhackeable|military.grade|grado militar|proof that wins|pruebas? que gana|guaranteed (?:win|outcome)|black.owned|(?<!copy )kept out of (?:your|the) camera roll|fuera de su carrete|(?:de |con )?due(?:ñ|n)[oa]s? negr[oa]s?/iu;
    // App and store copy in all four languages (ZH and KO added 2 Nov 2026): the same claims in Chinese and
    // Korean, plus "court-ready". The website has its own gate for these words (site/lib/gate.mjs), whose
    // source quotes them, so this list reads app and store copy only.
    const appClaims=/court.ready|listos? para (?:la )?corte|法庭(?:可)?(?:采纳|采信|认可)|可呈堂|法庭就绪|胜诉|打赢官司|无法(?:被)?(?:破解|入侵)|军用级|军事级|黑人(?:拥有|所有|创办)|법정(?:에서)?\s*(?:인정|채택|사용\s*가능)|법정용|증거\s*능력|승소|해킹\s*불가|군사\s*등급|군용\s*(?:등급|수준)|흑인\s*(?:소유|운영)/iu;
    const competitors=/vaultaire|proofnest/iu;
    for(const [f,s] of [...content,...site])if(claims.test(s))throw Error(`UNSUPPORTED_CLAIM ${f}`);
    for(const [f,s] of content)if(competitors.test(s))throw Error(`COMPETITOR_IN_STORE_COPY ${f}`);
    for(const [f,s] of content)if(appClaims.test(s))throw Error(`UNSUPPORTED_CLAIM ${f}`);
  },
  'verified-facts':async()=>{
    // The published site, offline: every state page carries 3+ facts from verified, official sources
    // (site/data/verified/<folder>.json, written by scripts/verify-facts.mjs), an answer block, the
    // not-legal-advice line and its US framing in each language; no page carries a banned claim word;
    // no search-loop question page fails the legal and VA gate. Hard-fails on zero state pages.
    const { renderAll } = await import('../site/build.mjs');
    const { bannedWord, htmlText, officialSource } = await import('../site/lib/gate.mjs');
    const { files, pages, stops } = renderAll();
    const states = pages.filter(p => p.state);
    if (!states.length) throw Error('NO_STATE_PAGES: the site publishes no state page (run scripts/verify-facts.mjs)');
    const ADVICE = { en: /Not legal advice/, es: /No es asesoría legal/, zh: /不构成法律建议/, ko: /법률 자문이 아닙니다/ }, US = { en: /./, es: /Estados Unidos/, zh: /美国/, ko: /미국/ };
    const bad = [];
    for (const p of pages.filter(x => !x.external)) {
      const body = files[p.file].replace(/<head>[\s\S]*?<\/head>/, ''), text = htmlText(body), b = bannedWord(text);
      if (b) bad.push(`${p.path}: banned word "${b}"`);
      if (!p.state) continue;
      const l = p.state.lang, facts = [...body.matchAll(/<ul class="facts">([\s\S]*?)<\/ul>/g)].flatMap(m => [...m[1].matchAll(/<li>[\s\S]*?href="([^"]+)"/g)].map(x => x[1]));
      if (facts.length < 3 || !facts.every(officialSource)) bad.push(`${p.path}: ${facts.length} sourced facts or a non-official source`);
      if (!/class="definition answer"/.test(body)) bad.push(`${p.path}: no answer block`);
      if (!ADVICE[l].test(text) || !US[l].test(text)) bad.push(`${p.path}: missing the not-legal-advice line or US framing`);
    }
    for (const s of stops.filter(x => x.includes('[QUESTION_GATE]'))) bad.push(s);
    if (bad.length) throw Error(`FACTS_GATE ${bad.length}:\n${bad.slice(0, 20).join('\n')}`);
    console.log(`  ${states.length} state pages, ${pages.length} pages checked`);
  },
  'rival-price-age':async()=>{
    // Every rival price the site prints was read on the rival's own page (site/lib/rival-prices.mjs).
    // Age alone only warns: the build drops an old figure from headlines itself, so main never goes red by the calendar.
    const { rivalPriceReport } = await import('../site/lib/rival-prices.mjs');
    const { TENANT_LANDINGS } = await import('../site/landings-tenant.mjs');
    const { renderAll, loadFacts, buildDay } = await import('../site/build.mjs');
    const { SITE } = await import('../site/config.mjs');
    const json = (f) => JSON.parse(readFileSync(f, 'utf8'));
    const today = buildDay();
    const { files, pages } = renderAll({ ...loadFacts(), today });
    const byPath = new Map(pages.map((p) => [p.path, files[p.file]]));
    const { errors, warnings } = rivalPriceReport({ compare: json('site/data/compare.json'), plans: json('site/data/alternative-plans.json'), landings: TENANT_LANDINGS },
      { today, page: (path) => byPath.get(path), ourPrices: Object.values(SITE.prices) });
    for (const w of warnings) console.log(`${process.env.GITHUB_ACTIONS ? '::warning::' : '  WARN '}RIVAL_PRICE_AGE ${w}`);
    if (errors.length) throw Error(`RIVAL_PRICE_STALE ${errors.length}:\n${errors.join('\n')}`);
  },
  'store-pictures':()=>{
    // Apple 2.3.7: no store picture states a price or says "free" (scripts/store/check-pictures.mjs).
    execFileSync(process.execPath,['scripts/store/check-pictures.mjs'],{stdio:'inherit'});
  },
  'preview-screens':()=>{
    // Every app screen has a screenshot step in the simulator preview (docs/preview.md), or a stated reason.
    const problems=drift(readFileSync(APP,'utf8'),readFileSync(FLOW,'utf8'));
    if(problems.length)throw Error(problems.join('\n'));
  },
};
const seen=new Set();
// A row with "blocking": false is a warning: skipped by the gate, run alone with VALIDATE_WARN=1
// (CI's own "warn:" step, continue-on-error).
const warnOnly=process.env.VALIDATE_WARN==='1';
// A row with "job" needs tools only that CI job installs. It runs there (VALIDATE_JOB=<job>); every other run says so
// and stops if the workflow no longer calls it.
const job=process.env.VALIDATE_JOB;
const workflow=readFileSync('.github/workflows/check.yml','utf8');
for(const row of registry)if(row.job){
  if(!workflow.includes(`VALIDATE_JOB=${row.job} node scripts/validate.mjs`))throw Error(`VALIDATOR_NOT_IN_CI ${row.name}`);
  if(row.job!==job)console.log(`ELSEWHERE ${row.name}: runs in the CI job "${row.job}"`);
}
let ran=0;
for(const row of registry){if(seen.has(row.name)||!checks[row.name])throw Error('UNKNOWN_VALIDATOR');seen.add(row.name);if((row.blocking===false)!==warnOnly||row.job!==job)continue;await checks[row.name]();ran++;console.log(`PASS ${row.name}`);}
if(!ran)throw Error('NO_VALIDATOR_RAN');
if(Object.keys(checks).some(name=>!seen.has(name)))throw Error('UNREGISTERED_VALIDATOR');
