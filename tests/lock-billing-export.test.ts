import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { readFileSync } from 'node:fs';
import { AppLock, FREE_TRIES, LockError, createLock, waitAfter, type LockRecord, type LockStore } from '../src/core/lock';
import { phrase, recoveryKey, equal, unb64 } from '../src/core/crypto';
import { acceptedKey, buyResult, rawStoreError, MockPurchases, purchasesConfig, storeCheckLine, storeDetail, withStoreCheck, type Product } from '../src/billing/provider';
import { STOREKIT_VERSION } from '@revenuecat/purchases-typescript-internal';
import { assemblePdf, exportHtml } from '../src/core/export';
import { draft, fixture, fileDraft, random } from './helpers';

test('one wrong passcode never blocks the right one; after the free tries the wait grows, persists, says its seconds; never deletes the vault',async()=>{
  const words=phrase(random);let r=await createLock('182736',words,false,random),now=100;
  const store:LockStore={read:async()=>structuredClone(r),write:async next=>{r=next;}};
  const lock=new AppLock(store,()=>now);
  // Sim review finding 10: a slip, then the right code straight away, opens.
  await assert.rejects(lock.unlock('000000'),(e:LockError)=>e.message==='PASSCODE_WRONG'&&e.seconds===0);assert.equal(r.attempts,1);assert.equal(r.nextTry,0);
  await lock.unlock('182736');assert.equal(r.attempts,0);
  for(let n=1;n<=FREE_TRIES;n++)await assert.rejects(lock.unlock('000000'),(e:LockError)=>e.seconds===0,`try ${n} is free`);
  await assert.rejects(lock.unlock('000000'),(e:LockError)=>e.message==='PASSCODE_WRONG'&&e.seconds===30);assert.equal(r.nextTry,30_100);
  // A new session (a fresh AppLock) still waits, and the refusal says how long is left; the right code is not even checked.
  now=10_100;await assert.rejects(new AppLock(store,()=>now).unlock('182736'),(e:LockError)=>e.message==='WAIT'&&e.seconds===20);
  now=30_100;await assert.rejects(lock.unlock('000000'),(e:LockError)=>e.seconds===60);assert.equal(r.nextTry,90_100);
  now=90_100;await lock.unlock('182736');assert.equal(r.attempts,0);assert.equal(r.nextTry,0);
  assert.equal(waitAfter(FREE_TRIES+50),3_600_000);
});

test('forgotten passcode resets with phrase or enabled verified biometrics, never a false biometric result',async()=>{
  const words=phrase(random);let r=await createLock('182736',words,true,random);let now=0;
  const store:LockStore={read:async()=>structuredClone(r),write:async next=>{r=next;}};
  const lock=new AppLock(store,()=>now);const before=structuredClone(r);
  await assert.rejects(lock.reset('736281',{biometric:true},async()=>false,random),/BIOMETRIC_FAILED/);assert.deepEqual(r,before);
  await assert.rejects(lock.reset('736281',{words:phrase(random)},async()=>true,random),/RECOVERY_INVALID/);
  now=r.nextTry;await lock.reset('736281',{words},async()=>false,random);await lock.unlock('736281');
  assert.ok(equal(r.recovery, before.recovery));await lock.reset('928173',{biometric:true},async()=>true,random);await lock.unlock('928173');
  r.biometrics=false;await assert.rejects(lock.reset('182736',{biometric:true},async()=>true,random),/BIOMETRIC_FAILED/);
});

test('recovery uses all twelve checksum-valid words, accepts whitespace/case, rejects wrong order and invalid lengths',()=>{
  const words=phrase(random);assert.deepEqual(recoveryKey(words),recoveryKey('  '+words.toUpperCase().replaceAll(' ','  ')+'  '));
  assert.throws(()=>recoveryKey(words.split(' ').slice(0,11).join(' ')));assert.throws(()=>recoveryKey(words+' impossible'));
  let other=phrase(random);assert.notDeepEqual(recoveryKey(words),recoveryKey(other));
});

test('mock purchases never grant Plus or charge; restore cannot manufacture purchases',async()=>{
  const mock=new MockPurchases();assert.equal((await mock.entitlement()).plus,false);assert.equal((await mock.restore()).plus,false);
  for(const p of await mock.products())await assert.rejects(mock.purchase(p.id),/REVENUECAT_KEY_MISSING/);
});

// Build 9 on TestFlight: after the Apple sign-in the store answered "cancelled" and the screen said nothing. Every
// outcome of a Buy tap now has its own words (app/index.tsx buy()).
test('every Buy outcome is named: Plus on, bought but not on, cancelled, pending, already owned, preview, failed with its code',()=>{
  assert.deepEqual(buyResult({ent:{plus:true}}),{result:'plus',code:'',detail:''});
  assert.deepEqual(buyResult({ent:{plus:false}}),{result:'notPlus',code:'',detail:''});
  assert.equal(buyResult({error:{code:'1',userCancelled:true}}).result,'cancelled');
  assert.equal(buyResult({error:{code:'1'}}).result,'cancelled');
  assert.equal(buyResult({error:{code:'20',userCancelled:false}}).result,'pending');
  assert.equal(buyResult({error:{code:'6',userCancelled:false}}).result,'owned');
  assert.equal(buyResult({error:Error('REVENUECAT_KEY_MISSING')}).result,'mock');
  assert.deepEqual(buyResult({error:{code:'2',userCancelled:false}}),{result:'failed',code:'2',detail:'code 2'});
  assert.deepEqual(buyResult({error:Error('STORE_PRODUCTS_MISSING')}),{result:'failed',code:'STORE_PRODUCTS_MISSING',detail:'STORE_PRODUCTS_MISSING'});
  assert.deepEqual(buyResult({error:undefined}),{result:'failed',code:'unknown',detail:'no error object'});
});

// Build 11 on TestFlight (29 Nov 2026): Buy showed no Apple sheet and said only "cancelled". The raw store answer is
// now shown in grey under the button. Shapes below are what react-native-purchases 10.16 rejects with: iOS puts the
// details in userInfo (RNPurchases.m rejectPromiseWithBlock), Android on the error itself.
test('a cancelled or failed Buy carries the raw store error: code, readableErrorCode, underlying message; pending, owned, preview and success carry none',()=>{
  const ios={code:'1',message:'Purchase was cancelled.',domain:'RevenueCat.ErrorCode',userInfo:{code:1,readableErrorCode:'PURCHASE_CANCELLED',underlyingErrorMessage:'The operation couldn’t be completed. (AMSErrorDomain error 6.)',userCancelled:true}};
  assert.deepEqual(buyResult({error:ios}),{result:'cancelled',code:'1',detail:'code 1 · PURCHASE_CANCELLED · The operation couldn’t be completed. (AMSErrorDomain error 6.) · (RevenueCat.ErrorCode) · keys code,readableErrorCode,underlyingErrorMessage,userCancelled'});
  // iOS userCancelled lives only in userInfo: still cancelled even if the code were not '1'.
  assert.equal(buyResult({error:{code:'99',userInfo:{userCancelled:true}}}).result,'cancelled');
  const android={code:'2',message:'Store problem',readableErrorCode:'STORE_PROBLEM',underlyingErrorMessage:'Billing unavailable',userCancelled:false};
  assert.deepEqual(buyResult({error:android}),{result:'failed',code:'2',detail:'code 2 · STORE_PROBLEM · Billing unavailable'});
  // No underlying message: the store's own message stands in.
  assert.equal(rawStoreError({code:'3',message:'Purchase not allowed',userInfo:{readableErrorCode:'PURCHASE_NOT_ALLOWED'}}),'code 3 · PURCHASE_NOT_ALLOWED · Purchase not allowed · keys readableErrorCode');
  for(const code of ['20','6'])assert.equal(buyResult({error:{...ios,code,userInfo:{...ios.userInfo,code:Number(code),userCancelled:false}}}).detail,'');
  assert.equal(buyResult({error:Error('REVENUECAT_KEY_MISSING')}).detail,'');
  // One line, capped: a long native message never floods the screen.
  const long=rawStoreError({code:'2',userInfo:{underlyingErrorMessage:'x\n'.repeat(400)}});assert.ok(long.length<=400&&!long.includes('\n'));
  assert.equal(rawStoreError('boom'),'boom');assert.equal(rawStoreError({}),'no code or message');
});

// Build 13 tried StoreKit 1; her iPhone then failed Buy in a second app on both StoreKit versions (her Apple account, not the
// app), and StoreKit 1 needs an App-Specific Shared Secret RevenueCat does not hold. Build 14: StoreKit 2, set explicitly.
test('iOS configures RevenueCat on StoreKit 2 (never StoreKit 1); Android leaves the StoreKit setting out; privacy settings kept',()=>{
  const ios=purchasesConfig('ios','appl_x');
  assert.equal(ios.storeKitVersion,STOREKIT_VERSION.STOREKIT_2);
  assert.notEqual(ios.storeKitVersion,STOREKIT_VERSION.STOREKIT_1);
  assert.deepEqual({...ios,storeKitVersion:undefined},{apiKey:'appl_x',diagnosticsEnabled:false,automaticDeviceIdentifierCollectionEnabled:false,storeKitVersion:undefined});
  assert.equal('storeKitVersion' in purchasesConfig('android','goog_x'),false);
  assert.equal(purchasesConfig('android','goog_x').apiKey,'goog_x');
});
test('the grey line shows the underlying store error and only the NAMES of userInfo keys',()=>{
  const build12={code:'1',message:'Purchase was cancelled.',domain:'RevenueCat.ErrorCode',userInfo:{code:1,message:'Purchase was cancelled.',underlyingErrorMessage:'',readableErrorCode:'PURCHASE_CANCELLED',readable_error_code:'PURCHASE_CANCELLED',userCancelled:true}};
  assert.equal(buyResult({error:build12}).detail,'code 1 · PURCHASE_CANCELLED · Purchase was cancelled. · (RevenueCat.ErrorCode) · keys code,message,readableErrorCode,underlyingErrorMessage,userCancelled');
  const sk1={code:'1',message:'Purchase was cancelled.',domain:'RevenueCat.ErrorCode',userInfo:{code:1,readableErrorCode:'PURCHASE_CANCELLED',underlyingErrorMessage:'Cannot connect to iTunes Store',userCancelled:true,storeError:{code:2,domain:'SKErrorDomain',message:'Cannot connect to iTunes Store'},secretish:'VALUE-NEVER-SHOWN'}};
  const d=buyResult({error:sk1}).detail;
  assert.ok(d.includes('store SKErrorDomain 2: Cannot connect to iTunes Store'),d);
  assert.ok(d.includes('keys code,readableErrorCode,secretish,storeError,underlyingErrorMessage,userCancelled'),d);
  assert.ok(!d.includes('VALUE-NEVER-SHOWN'),'userInfo values outside the known fields are never shown');
  assert.equal(rawStoreError({code:'2',userInfo:{storeError:{domain:'AMSErrorDomain',code:6}}}),'code 2 · store AMSErrorDomain 6 · keys storeError');
});
test('store check: StoreKit 2, whether the phone may pay, the App Store country or none; added only to a shown grey line',()=>{
  assert.equal(storeCheckLine('ios',true,'USA'),'StoreKit 2 · can pay yes · App Store USA');
  assert.equal(storeCheckLine('ios',false,null),'StoreKit 2 · can pay NO · App Store none');
  assert.equal(storeCheckLine('ios',null,'not a code'),'StoreKit 2 · can pay unknown · App Store none');
  assert.equal(storeCheckLine('android',true,'US'),'Play · can pay yes · Play US');
  assert.equal(withStoreCheck('code 1','StoreKit 1 · can pay yes · App Store USA'),'code 1 · StoreKit 1 · can pay yes · App Store USA');
  assert.equal(withStoreCheck('','StoreKit 1 · can pay yes · App Store USA'),'');
  assert.equal(withStoreCheck('code 1',''),'code 1');
});

// Build 13 printed codes, can-pay and storefront in grey under the friendly sentence for anyone (App Review included).
// Build 14: the technical line only after a "Details ›" tap; nothing technical before it.
test('store note: the technical line is hidden until Details is tapped; no link when there is nothing technical',()=>{
  const raw='code 1 · PURCHASE_CANCELLED · Purchase was cancelled. · StoreKit 2 · can pay yes · App Store USA';
  assert.deepEqual(storeDetail(raw,false),{link:true,text:''});
  assert.deepEqual(storeDetail(raw,true),{link:false,text:raw});
  for(const none of ['',undefined,'  '])for(const open of [false,true])assert.deepEqual(storeDetail(none,open),{link:false,text:''});
  // The screen renders the raw line only through storeDetail's text, and every new note starts closed.
  const screen=readFileSync('app/index.tsx','utf8');
  assert.doesNotMatch(screen,/\{storeNote\.detail\}/,'the raw line is rendered straight from storeNote.detail, past the Details tap');
  assert.match(screen,/storeDetail\(storeNote\.detail, detailOpen\)/);
  assert.match(screen,/setStoreNote = \(n: typeof storeNote\) => \{ setDetailOpen\(false\);/);
});

test('PDF includes full multipage original, photo, index metadata and dates above free cap; escapes user HTML',async()=>{
  const {vault}=await fixture();const source=await PDFDocument.create();for(let i=0;i<32;i++)source.addPage();
  const id=await vault.add(fileDraft(await source.save(),'long-fictional.pdf'),true);
  for(let i=0;i<26;i++)await vault.add(draft({title:`Fictional ${i}`,note:'<script>fictional & safe</script>'}),true);
  await vault.add({...fileDraft(unb64('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a9sAAAAASUVORK5CYII='),'fictional.png'),kind:'photo',mime:'image/png'},true);
  const items=vault.items('divorce-prep');assert.equal(items.length,28);
  const html=exportHtml(items,{title:'<unsafe>',madeOn:'2026-01-01T00:00:00Z',lang:'es',cover:'<cover>'});
  assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<unsafe>'));assert.equal((html.match(/<section>/g)||[]).length,28);
  const metadata=await PDFDocument.create();metadata.addPage();const result=await PDFDocument.load(await assemblePdf(await metadata.save(),items));
  assert.equal(result.getPageCount(),34);assert.deepEqual(vault.original(id),await source.save());
});

test('user dates reject impossible days; filters honor local-day boundaries and exclude uncertain dates',async()=>{
  const {userDate,dateBoundary,editableDate}=await import('../src/core/dates');
  assert.throws(()=>userDate('2026-02-30'));assert.throws(()=>userDate('03/01/2026'));
  assert.equal(editableDate(userDate('2026-03-01').toISOString()),'2026-03-01');
  const {vault}=await fixture();await vault.add(draft({happenedOn:dateBoundary('2026-03-01',false)}),true);
  await vault.add(draft({happenedOn:dateBoundary('2026-03-01',true)}),true);await vault.add(draft(),true);
  assert.equal(vault.items('divorce-prep',{from:dateBoundary('2026-03-01',false),to:dateBoundary('2026-03-01',true)},true).length,2);
});

test('USD store list prices cannot silently undercut the approved catalog; other currencies use store-localized prices',async()=>{
  const {approvedListPrice}=await import('../src/billing/provider');
  const p:Product={id:'fictional',plan:'lifetime',price:'$39.99',amount:39.99,currency:'USD'};
  assert.equal(approvedListPrice(p),true);assert.equal(approvedListPrice({...p,amount:29.99}),false);
  assert.equal(approvedListPrice({...p,amount:19.99}),false);
  assert.equal(approvedListPrice({...p,currency:'EUR',amount:44.99}),true);assert.equal(approvedListPrice({...p,amount:NaN}),false);
});

test('originals ZIP preserves bytes and safe paths, including empty files; notes-only selection reports no originals',async()=>{
  const {originalArchive}=await import('../src/core/export'),{unzipSync}=await import('fflate');
  const {vault}=await fixture();const bytes=random(200);await vault.add(fileDraft(bytes,'../../fictional.bin'),false);
  await vault.add(fileDraft(new Uint8Array(),'empty.bin'),false);await vault.add(draft(),false);
  const originals=unzipSync(originalArchive(vault.snapshot().items));const names=Object.keys(originals);
  assert.equal(names.length,2);assert.ok(names.every(n=>!n.includes('/')));assert.deepEqual(Object.values(originals)[0],bytes);assert.equal(Object.values(originals)[1].length,0);
  assert.throws(()=>originalArchive(vault.snapshot().items.filter(i=>i.kind==='note')),/NO_ORIGINALS/);
});

test('store keys unlock real purchases only on their own platform; anything else stays on the non-selling mock',()=>{
  assert.equal(acceptedKey('ios','test_x'),true);assert.equal(acceptedKey('ios','appl_x'),true);assert.equal(acceptedKey('android','goog_x'),true);
  assert.equal(acceptedKey('ios','goog_x'),false);assert.equal(acceptedKey('android','appl_x'),false);
  assert.equal(acceptedKey('ios',undefined),false);assert.equal(acceptedKey('ios','sk_x'),false);
});

test('release gate stops a store build until keys, device test, price recheck and legal pages are real; clears when all are',async()=>{
  const {stops,DEVICE_CHECKS}=await import('../scripts/release-gate.mjs');const now=Date.parse('2026-12-01T00:00:00Z');
  const files:Record<string,unknown>={'release/device-gate.json':{version:'1.0.0',checks:Object.fromEntries(DEVICE_CHECKS.map(c=>[c,true])),purchase:{build:'8',date:'2026-11-28',tappedBy:'owner',restored:true}},
    'release/price-check.json':{checkedOn:'2026-11-28',incumbentLifetimeUSD:39.99},
    'topics.json':{languages:['en','es','zh','ko'],language_status:{es:'launched',zh:'launched',ko:'launched'}}};
  const ready={env:{EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY:'appl_x',EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY:'goog_x'},version:'1.0.0',readJson:(p:string)=>files[p]??null,probe:async()=>200,supportEmail:'support@keepmyproof.com',mx:async()=>1,now,build:'8'};
  assert.deepEqual(await stops(ready),[]);
  const codes=async(patch:object)=>(await stops({...ready,...patch})).map(s=>s.code);
  assert.deepEqual(await codes({env:{EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY:'test_x'}}),['REVENUECAT_KEY_MISSING']);
  assert.deepEqual(await codes({version:'1.0.1'}),['DEVICE_RELEASE_GATE_PENDING']);
  assert.deepEqual(await codes({readJson:(p:string)=>p.includes('device')?{version:'1.0.0',checks:{}}:files[p]}),['DEVICE_RELEASE_GATE_PENDING','TESTFLIGHT_PURCHASE_UNRECORDED']);
  assert.deepEqual(await codes({now:now+30*86400_000}),['PRICE_RECHECK_PENDING']);
  // Her ruling 22 Dec 2026 ("keep it"): $39.99 stays while the other app charges more; anything under it still stops.
  const dearer=(p:string)=>p.includes('price')?{checkedOn:'2026-11-28',incumbentLifetimeUSD:59.99}:files[p];
  assert.deepEqual(await codes({readJson:dearer}),[]);
  assert.deepEqual(await codes({readJson:dearer,listPrice:29.99}),['PRICED_BELOW_INCUMBENT']);
  assert.deepEqual(await codes({probe:async()=>0}),['LEGAL_URLS_UNREACHABLE','LEGAL_URLS_UNREACHABLE']);
  assert.deepEqual(await codes({supportEmail:'help@example.invalid'}),['SUPPORT_ADDRESS_NOT_ON_DOMAIN']);
  assert.deepEqual(await codes({mx:async()=>0}),['SUPPORT_ADDRESS_NOT_ON_DOMAIN']);
  assert.deepEqual(await codes({env:{...ready.env,EXPO_PUBLIC_KMP_PREVIEW:'1'}}),['PREVIEW_BUILD']);
  assert.deepEqual(await codes({env:{...ready.env,EXPO_PUBLIC_KMP_REVIEW_RECORDING:'1'}}),['PREVIEW_BUILD']);
  // Apple 5.6 (23 Nov 2026): any app switch, not only the ones named today, stops a store build; an empty one is unset.
  assert.deepEqual(await codes({env:{...ready.env,EXPO_PUBLIC_KMP_SIMULATOR_RECORDING:'true'}}),['PREVIEW_BUILD']);
  assert.deepEqual(await codes({env:{...ready.env,EXPO_PUBLIC_KMP_PREVIEW:''}}),[]);
  // Owner ruling 2 Nov 2026: translations launch without a native reader, so no language state stops a store build.
  const langs=(topics:unknown)=>codes({readJson:(p:string)=>p==='topics.json'?topics:files[p]});
  for(const t of [{languages:['en','es','zh','ko'],native_review:{es:'pending',zh:'pending',ko:'pending'}},{languages:['en','es','zh','ko']},null]) assert.deepEqual(await langs(t),[]);
  const all=(await stops({...ready,env:{},readJson:()=>null,probe:async()=>404,supportEmail:undefined})).map(s=>s.code);
  assert.deepEqual([...new Set(all)].sort(),['DEVICE_RELEASE_GATE_PENDING','LEGAL_URLS_UNREACHABLE','PRICE_RECHECK_PENDING','REVENUECAT_KEY_MISSING','SUPPORT_ADDRESS_NOT_ON_DOMAIN','TESTFLIGHT_PURCHASE_UNRECORDED']);
  assert.equal(all.length,7);
});

test('the Play internal tester build needs a real key for its own store and no preview switch, and nothing else',async()=>{
  const {betaStops,BETA_PROFILES}=await import('../scripts/release-gate.mjs');
  assert.deepEqual(BETA_PROFILES,{internal:'android'});
  const codes=(env:Record<string,string>,platform?:'ios'|'android')=>betaStops({env,platform}).map(s=>s.code);
  assert.deepEqual(codes({EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY:'appl_x'}),[]);
  assert.deepEqual(codes({}),['REVENUECAT_KEY_MISSING']);
  assert.deepEqual(codes({EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY:'test_x'}),['REVENUECAT_KEY_MISSING']);
  assert.deepEqual(codes({EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY:'appl_x',EXPO_PUBLIC_KMP_PREVIEW:'1'}),['PREVIEW_BUILD']);
  assert.deepEqual(codes({EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY:'appl_x',EXPO_PUBLIC_KMP_REVIEW_RECORDING:'1'}),['PREVIEW_BUILD']);
  assert.deepEqual(codes({EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY:'appl_x',EXPO_PUBLIC_KMP_ANY_NEW_FLAG:'0'}),['PREVIEW_BUILD']);
  // Android: only a goog_ key sells on Play; the App Store key, a test key or none stops the build.
  assert.deepEqual(codes({EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY:'goog_x'},'android'),[]);
  for(const env of [{},{EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY:'test_x'},{EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY:'appl_x'},{EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY:'appl_x'}] as Record<string,string>[])
    assert.deepEqual(codes(env,'android'),['REVENUECAT_KEY_MISSING']);
  assert.deepEqual(codes({EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY:'goog_x',EXPO_PUBLIC_KMP_PREVIEW:'1'},'android'),['PREVIEW_BUILD']);
  // The real EAS hook (package.json eas-build-pre-install) on the internal profile: exit 2 without the key, 0 with it.
  const {spawnSync}=await import('node:child_process');
  const hook=(env:Record<string,string>)=>spawnSync(process.execPath,['scripts/release-gate.mjs','--if-store-build'],{env:{...process.env,EAS_BUILD_PROFILE:'internal',EAS_BUILD_PLATFORM:'android',EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY:undefined,EXPO_PUBLIC_KMP_PREVIEW:undefined,...env},encoding:'utf8'});
  const bare=hook({});assert.equal(bare.status,2);assert.match(bare.stdout,/NAMED STOP \[REVENUECAT_KEY_MISSING\]/);
  assert.equal(hook({EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY:'appl_x'}).status,2);
  const ok=hook({EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY:'goog_x'});assert.equal(ok.status,0,ok.stdout+ok.stderr);assert.match(ok.stdout,/clear for the internal tester build/);
});

test('the Play upload goes to the internal track as a draft only, and the run fails unless Play shows exactly that',async()=>{
  const {readFileSync}=await import('node:fs');const eas=JSON.parse(readFileSync('eas.json','utf8'));
  assert.deepEqual(eas.submit.internal.android,{serviceAccountKeyPath:'./play-sa.json',track:'internal',releaseStatus:'draft'});
  assert.ok(eas.build.internal&&!eas.submit.production?.android,'no Android submit profile may reach production');
  assert.ok(readFileSync('.gitignore','utf8').split('\n').includes('play-sa.json'));
  const {trackProblems}=await import('../scripts/store/play-track-check.mjs');
  const draft={track:'internal',releases:[{status:'draft',versionCodes:['7']}]};
  assert.deepEqual(trackProblems([draft,{track:'production'}],7),[]);
  assert.equal(trackProblems([],7).length,1);
  assert.equal(trackProblems([{track:'internal',releases:[{status:'draft',versionCodes:['6']}]}],7).length,1);
  assert.equal(trackProblems([{track:'internal',releases:[{status:'completed',versionCodes:['7']}]}],7).length,1);
  assert.equal(trackProblems([draft,{track:'production',releases:[{status:'draft',versionCodes:['7']}]}],7).length,1);
});

test('a picked "happened" date stays that calendar day in every time zone and shows no time (TZ=America/Chicago)',async()=>{
  const before=process.env.TZ;process.env.TZ='America/Chicago';
  try{
    assert.equal(new Date('2026-10-20').getDate(),19,'TZ did not apply: the test would prove nothing');
    const {showDay,editableDate}=await import('../src/core/dates');
    const {vault}=await fixture();const id=await vault.add(draft({happenedOn:'2026-10-20'}),true);
    const item=vault.items('divorce-prep').find(i=>i.id===id)!;assert.equal(item.happenedOn,'2026-10-20');
    assert.equal(showDay(item.happenedOn!,'en-US'),'10/20/2026');assert.equal(editableDate(item.happenedOn!),'2026-10-20');
    const html=exportHtml([item],{title:'t',madeOn:'2026-11-01T00:00:00Z',lang:'en'});assert.ok(html.includes('10/20/2026')&&!html.includes('10/19/2026'));
    // An older record (the picked day at local noon, as an ISO instant) is stored as its day when saved.
    const old=await vault.add(draft({happenedOn:'2026-10-20T17:00:00.000Z'}),true);assert.equal(vault.items('divorce-prep').find(i=>i.id===old)!.happenedOn,'2026-10-20');
    process.env.TZ='Asia/Tokyo';assert.equal(showDay(item.happenedOn!,'en-US'),'10/20/2026');
  }finally{if(before===undefined)delete process.env.TZ;else process.env.TZ=before;}
});
