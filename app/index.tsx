import React, { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, Share, StatusBar, Switch, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocales } from 'expo-localization';
import { copy, strings, type StringKey } from '../src/strings';
import { whenActive } from '../src/core/whenActive';
import { b64, decode, equal, open, phrase, recoveryKey } from '../src/core/crypto';
import { DEFAULT_ADD_FOLDER, LANGS, LANG_NAME, LOCALE, type Labels, allTags, appFolders, backupNudge, checked, folderLines, homeButtons, launchFolders, parseTags, phoneLang, searchItems, tickedBy, validate, type Item, type Lang } from '../src/core/model';
import { backupName, dateBoundary, inputDate, inputTime, resolveHappened, showHappened, stampDate } from '../src/core/dates';
import { backName, folderFoot, planBanner, plusButton, plusPage, savedBackupTap, upsell } from '../src/core/screens';
import { LockError } from '../src/core/lock';
import { afterPaint } from '../src/core/paint';
import { FREE_LIMIT, Vault, mayAdd, newestFirst, type Draft, type Replacement } from '../src/core/vault';
import { BIO_NAME, bioKind, type BioKind } from '../src/core/bio';
import { FileView } from '../src/viewer';
import { buyResult, free, storeDetail, withStoreCheck, type Entitlement, type Product } from '../src/billing/provider';
import { purchases } from '../src/billing/revenuecat';
import { ReviewCode } from '../src/billing/ReviewCode';
import * as device from '../src/native/storage';
import * as files from '../src/native/files';
import { cameraStep, photoTitle, type Unread } from '../src/core/camera';
import type { Found, Held, HeldForm } from '../src/core/pending';
import type { Picked } from '../src/native/files';
import * as photos from '../src/native/photos';
import * as review from '../src/native/review';
import { haptics } from '../src/native/haptics';
import { guardScreen, withoutSwitcherCover } from '../src/native/screen';
import { DEFAULT_REMOVE_PREF, photoHint, readRemovePref, removeOriginals, shouldOffer, vaultLines, type RemovePref } from '../src/core/original';
const vaultCopy = vaultLines(Platform.OS);
import { stateRulesUrl } from '../src/core/stateRules';
import { Button, Card, Field, LangContext, P, Theme, Words, bodyFont, flushFields, styles, useLargeText, useLine, usePalette, useTyped } from '../src/ui';
// The simulator/web preview's sample vault (docs/preview.md). Only a build with EXPO_PUBLIC_KMP_PREVIEW=1 bundles it:
// in every other build this folds to null at build time and src/preview.ts is not in the bundle at all
// (scripts/bundle-scan.mjs proves it on the exported iOS bundle; the release gate refuses a store build with it set).
const preview: typeof import('../src/preview') | null = process.env.EXPO_PUBLIC_KMP_PREVIEW === '1' ? require('../src/preview') : null;
import { Glyph, folderGlyph, type GlyphName } from '../src/icons';
import { FRIEND_LINK, friendMessage } from '../src/core/tellFriend';
import { HEARD, readHeard, saveHeard, sendHeard, type Heard, type HeardAnswer } from '../src/core/heard';
import { backupDestinationKey, noPurchaseKey, storeName as storeFor } from '../src/core/store';
const HEARD_KEY: Record<Heard, StringKey> = { google:'heardGoogle', ai:'heardAi', store:'heardStore', advocate:'heardAdvocate', friend:'heardFriend', social:'heardSocial', other:'heardOther' };

// Folder-specific help above the checklist, and the folder's own footer line (default: folderFoot).
const FOLDER_HOW: Record<string, StringKey> = { 'tenant-repairs-deposit':'tenantHow', 'home-inventory':'inventoryHow' };
type Screen = 'first'|'setup'|'phrase'|'confirmPhrase'|'lock'|'reset'|'home'|'folder'|'add'|'detail'|'pdf'|'backup'|'restore'|'settings'|'plus'|'custom'|'heard'|'changeCode'|'renew'|'erase';
const blankDraft = (folder: string): Draft => ({ folder, checklist:null, kind:'note', title:'', note:'', happenedOn:null, filename:null, mime:null, bytes:null, tags:[] });
// First-launch picker: each choice in its own language.
const CONTINUE: Labels = { en: 'Continue in English ›', es: 'Continuar en español ›', zh: '继续使用简体中文 ›', ko: '한국어로 계속하기 ›' };
export default function App() {
  const palette = usePalette(), insets = useSafeAreaInsets();
  // Large text: two or three side by side become one above the other (src/core/screens.ts largeText).
  const line = useLine(), large = useLargeText(), row = [styles.row, large && styles.stack], cell = large ? undefined : styles.flex;
  const [lang, setLang] = useState<Lang>(phoneLang(getLocales()[0]));
  // The phone's own word for its biometric unlock fills {bio} in every line (finding 15).
  const [bio, setBio] = useState<BioKind>(bioKind(Platform.OS, []));
  const tl = copy(lang), t = (key: StringKey, values: Record<string, string|number> = {}) => tl(key, { bio: tl(BIO_NAME[bio]), ...values });
  const [screen, setScreen] = useState<Screen>('first');
  const [ready, setReady] = useState(false), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [backupFailed, setBackupFailed] = useState(false);
  const [vault, setVault] = useState<Vault>(); const vaultRef = useRef<Vault | undefined>(undefined);
  const [, refresh] = useState(0);
  // Typed values: `…Now()` reads what she typed after flushFields(), before the screen redraws (see run()).
  const [code, setCode, codeNow] = useTyped(''), [codeAgain, setCodeAgain, codeAgainNow] = useTyped(''), [biometric, setBiometric] = useState(false);
  const [words, setWords] = useState(''), [wordInput, setWordInput, wordInputNow] = useTyped('');
  const [folder, setFolder] = useState(DEFAULT_ADD_FOLDER), [itemId, setItemId] = useState('');
  const [draft, setDraft, draftNow] = useTyped<Draft>(blankDraft(DEFAULT_ADD_FOLDER));
  const [dateInput, setDateInput, dateInputNow] = useTyped(''), [timeInput, setTimeInput, timeInputNow] = useTyped(''), [unknown, setUnknown] = useState(false), [editing, setEditing] = useState(false);
  const [dateError, setDateError] = useState(''), [tagInput, setTagInput, tagInputNow] = useTyped('');
  // Several photos picked at once (finding 5); a replacement file while changing an item (finding 7).
  const [picked, setPicked] = useState<Picked[]>([]), [replacement, setReplacement] = useState<Replacement|null>(null);
  // Chosen and not saved yet (src/core/pending.ts): which could not be read, whether they came back after a lock,
  // and whether this phone holds a sealed copy.
  const [unread, setUnread] = useState<Unread[]>([]), [still, setStill] = useState(false), [unstored, setUnstored] = useState(false);
  const waiting = useRef({ picked, unread, replacement }); waiting.current = { picked, unread, replacement };
  // What is typed on the Add screen, kept sealed beside the photos (src/core/pending.ts) from the first change until
  // Save, Cancel or Back. start: how the screen opened; kept: what this phone holds now.
  const form = useRef<{ start: string | null; kept: string } | null>(null), saving = useRef(false), formTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [formStill, setFormStill] = useState(false);
  // The recovery phrase typed on Restore, while the phone's file screen is open over an unlocked vault. Kept off the
  // field, which the lock screen's "Forgot passcode" shares, and put back only on Restore after an unlock.
  const wordsAside = useRef('');
  const [query, setQuery] = useState(''), [tagPick, setTagPick] = useState<string|null>(null);
  const [withHistory, setWithHistory] = useState(false), [backupShared, setBackupShared] = useState(false);
  const [wordsMode, setWordsMode] = useState<'setup'|'renew'>('setup'), [currentCode, setCurrentCode, currentCodeNow] = useTyped('');
  const [viewUri, setViewUri] = useState<string|null>(null), [zoom, setZoom] = useState(false);
  // What the app is doing while busy, said in words (sim review finding 9), and the Plus prices' state.
  // No share sheet on this device: the address is shown instead of a tap that does nothing.
  const [friendByHand, setFriendByHand] = useState(false);
  const [busyLabel, setBusyLabel] = useState<StringKey>('working');
  const [productsState, setProductsState] = useState<'loading'|'ready'|'failed'|'missing'>('loading');
  // What the last Buy or Restore tap ended as, said right under the button that was tapped (build 9: a cancelled
  // purchase said nothing, and a notice at the top of a long screen is out of sight).
  const [storeNote, setStoreNoteNow] = useState<{ tone: 'ok' | 'gold'; text: string; detail?: string } | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  // Every new store note starts with its Details closed.
  const setStoreNote = (n: typeof storeNote) => { setDetailOpen(false); noteTurn.current++; setStoreNoteNow(n); };
  // Buy is pinned at the bottom, so the store's answer is scrolled into view, each time it answers.
  const noteTurn = useRef(0), scroller = useRef<ScrollViewInstance>(null);
  const autoBio = useRef(false), biometricRef = useRef(false); biometricRef.current = biometric;
  const [confirm, setConfirm] = useState<'edit'|'remove'|null>(null), [newFolder, setNewFolder, newFolderNow] = useTyped('');
  const [lineOpen, setLineOpen] = useState(false), [newLine, setNewLine, newLineNow] = useTyped('');
  // After a photo import: offer to remove the original from Photos (src/core/original.ts).
  const [removePref, setRemovePref] = useState<RemovePref>(DEFAULT_REMOVE_PREF);
  const [offer, setOffer] = useState<{ assetIds: string[]; itemIds: string[] }|null>(null);
  const [restoreData, setRestoreData] = useState<string|null>(null);
  // Preview only: the 123456 hint shows only while the sample vault is the one on screen, never after her own passcode.
  const [sample, setSample] = useState(false);
  const [checkData, setCheckData] = useState<string|null>(null);
  // "How did you hear about us?": kept on this phone (src/core/heard.ts); heardFrom = where Skip/Done returns.
  const [heard, setHeard] = useState<HeardAnswer|null>(null), [heardFrom, setHeardFrom] = useState<'home'|'settings'|'folder'>('home');
  const resume = useRef<Screen>('home'); const screenRef = useRef<Screen>(screen); screenRef.current = screen;
  const [ent, setEnt] = useState<Entitlement>(free), [products, setProducts] = useState<Product[]>([]);
  // Where Plus's Back / Not now returns: Home, or the half-filled add screen its locked Tags row opened it from.
  const [plusBack, setPlusBack] = useState<'home'|'add'>('home');
  const [selection, setSelection] = useState(false), [selected, setSelected] = useState<string[]>([]);
  const [from, setFrom, fromNow] = useTyped(''), [to, setTo, toNow] = useTyped(''), [cover, setCover, coverNow] = useTyped('');
  const busyRef = useRef(false), sharing = useRef(false), mounted = useRef(true);
  const billing = purchases();
  const acceptVault = (v: Vault) => whenActive(AppState, () => mounted.current, () => {
    vaultRef.current = v; setVault(v); setCode(''); setCodeAgain(''); setCurrentCode(''); setWordInput(resume.current === 'restore' ? wordsAside.current : ''); wordsAside.current = ''; setWords(''); autoBio.current = false; setScreen(resume.current);
    void bringBack();
  }, () => v.lock());
  function lock() {
    resume.current = ['home','folder','add','detail','pdf','backup','restore','settings','plus','custom','heard'].includes(screenRef.current) ? screenRef.current : 'home';
    setViewUri(null);
    vaultRef.current?.lock(); vaultRef.current = undefined; setVault(undefined); setScreen('lock');
    setCode(''); setCodeAgain(''); setCurrentCode(''); setWordInput(''); setWords(''); setError(''); setNotice(''); setConfirm(null); setOffer(null);
    // What was chosen and not saved (picked, replacement) stays: it is the person's, and no screen shows it until the unlock.
    if (!sharing.current) void device.cleanTemps().catch(() => {});
  }
  useEffect(() => {
    mounted.current = true;
    void device.bioTypes().then(types => { if (mounted.current) setBio(bioKind(Platform.OS, types)); });
    // The install check first: on a new install it clears what an earlier install left in the Keychain, so the
    // language, the Photos setting and the "how did you hear" answer are read only after that.
    // A new install has nothing to open: the first screen shows at once and the clean-up runs behind it
    // (device.startup; anything it would clear is written only after it finishes). Sim retest: 8s of "Opening your papers…".
    const start = device.startup();
    if (start.fresh) { setScreen('first'); setReady(true); }
    void start.done.then(async exists => {
      void device.langChoice.read().then(l => { if (l && mounted.current) setLang(l); }).catch(() => {});
      void readRemovePref(device.removePrefStore).then(p => { if (mounted.current) setRemovePref(p); });
      void readHeard(device.heardStore).then(h => { if (mounted.current) setHeard(h); }).catch(() => {});
      if (!start.fresh) setScreen(exists ? 'lock':'first');
      if (exists) setBiometric((await device.locks.read()).biometrics);
    }).catch(e => setError(t((e as Error).message in strings ? (e as Error).message as StringKey : 'error'))).finally(() => setReady(true));
    // iOS: a cover over the app-switcher snapshot. Android: Recents shows a blank card (src/native/screen*.ts).
    void guardScreen().catch(() => setError(t('error')));
    const listener = AppState.addEventListener('change', state => {
      // Lock when the app leaves the screen. iOS 'inactive' is the Face ID prompt, a file picker or the
      // app switcher (whose preview is hidden); locking there would throw people out mid-task.
      if (state === 'background' && vaultRef.current) { keepFormRef.current(); lock(); }
      if (state === 'active') tryBioRef.current();
    });
    // Unmounted (a screen threw, and the error screen took its place): what was typed in the last half second is
    // sealed first, then the vault locks.
    return () => { mounted.current = false; listener.remove(); clearTimeout(formTimer.current); if (vaultRef.current) keepFormRef.current(); vaultRef.current?.lock(); };
  }, []);
  // Face ID / Touch ID / fingerprint starts by itself when the lock screen shows (finding 20), once per
  // lock; cancelling it leaves the passcode and the button.
  function tryBio() {
    if (screenRef.current !== 'lock' || !biometricRef.current || autoBio.current || busyRef.current || AppState.currentState !== 'active') return;
    autoBio.current = true;
    void device.unlockBiometric(t('useBio')).then(acceptVault).catch(() => {});
  }
  const tryBioRef = useRef(tryBio); tryBioRef.current = tryBio;
  useEffect(() => { tryBio(); }, [screen, biometric]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void device.langChoice.read().then(l => setLang(l ?? phoneLang(getLocales()[0]))).catch(() => {});
        void billing.entitlement().then(setEnt).catch(() => {});
      }
    }); return () => listener.remove();
  }, [billing]);
  useEffect(() => { void billing.entitlement().then(setEnt).catch(() => {}); }, [billing]);
  // main = a main button's work: the phone answers its end by touch (success, or error). A job that returns false
  // did not do what the button says, so it gets no success.
  async function run(job: () => Promise<unknown>, label: StringKey = 'working', main = false) {
    if (busyRef.current) return;
    busyRef.current = true; setBusyLabel(label); setBusy(true); setError(''); setNotice('');
    // Every Save / Next / Unlock / Confirm runs here: the busy line is drawn before the job starts (afterPaint: a
    // large restore's decrypt would otherwise freeze the screen with no "Working…"), then the open box finishes
    // editing, so a long note typed fast on a slow phone is saved whole (ApprovalPrep sim retest 2). Jobs read typed
    // values with `…Now()` after this.
    try { await afterPaint(); await flushFields(); const done = await job(); refresh(n => n+1); if (main && done !== false) haptics.success(); }
    catch (e) {
      const key = (e as Error).message;
      // From the Add screen, Back returns to it: what was chosen is still waiting there.
      if (key === 'ITEM_LIMIT' || key === 'PLUS_REQUIRED') { if (screenRef.current === 'add') setPlusBack('add'); navigate('plus'); }
      // A refused passcode or recovery phrase says how long to wait, in seconds or minutes (finding 10).
      else if (!(e as { userCancelled?: boolean }).userCancelled) {
        setError(e instanceof LockError && e.seconds > 0 ? `${e.seconds > 120 ? t('waitMinutes', { n: Math.ceil(e.seconds / 60) }) : t('waitSeconds', { n: e.seconds })}`
          : t(key in strings ? key as StringKey : key === 'REVENUECAT_KEY_MISSING' ? 'mock' : 'error'));
        if (main) haptics.error();
      }
    } finally { busyRef.current = false; setBusy(false); }
  }
  const doRun = (job: () => Promise<unknown>, label?: StringKey) => () => { void run(job, label); };
  const doMain = (job: () => Promise<unknown>, label?: StringKey) => () => { void run(job, label, true); };
  function chooseLang(l: Lang) { setLang(l); void device.langChoice.write(l).catch(() => setError(copy(l)('error'))); }
  // Plus prices: "Getting the prices…" while they load; when the store cannot be reached, say so with
  // a Try again button instead of a general error (sim review finding 1).
  function loadProducts() {
    setProductsState('loading');
    // "Couldn't reach" only for a real network or StoreKit error; prices that came back but did not match say so.
    void billing.products().then(p => { setProducts(p); setProductsState('ready'); })
      .catch(e => { setProducts([]); setProductsState((e as Error).message === 'STORE_PRODUCTS_MISSING' ? 'missing' : 'failed'); });
  }
  useEffect(() => { if (screen === 'plus') loadProducts(); }, [screen, billing]);
  // The price is fetched once at start too, so Home's Plus button can say what Plus costs.
  useEffect(() => { if (!ent.plus) loadProducts(); }, [billing, ent.plus]);
  const lifetime = products.find(p => p.plan === 'lifetime') ?? null;
  /** Buy and Restore: every outcome is said under the button, and the screen stays put (on success it turns green). */
  async function buy(p: Product) {
    let r: ReturnType<typeof buyResult>;
    try { const next = await withoutSwitcherCover(() => billing.purchase(p.id)); setEnt(next); r = buyResult({ ent: next }); } catch (e) { r = buyResult({ error: e }); }
    const key = ({ plus:'plusThanks', notPlus:'buyNotPlus', cancelled:'buyCancelled', pending:'buyPending', owned:'buyOwned', mock:'mock', failed:'buyFailed' } as const)[r.result];
    const detail = r.detail ? withStoreCheck(r.detail, await billing.storeCheck().catch(() => '')) : '';
    setStoreNote({ tone: r.result === 'plus' ? 'ok' : 'gold', text: t(key, { store: storeName, code: r.code }), detail });
    // Buy is a main button: cancelled and waiting-for-approval are neither success nor failure, so they stay quiet.
    if (r.result === 'plus') haptics.success(); else if (r.result === 'failed' || r.result === 'notPlus') haptics.error();
  }
  async function restorePlus() {
    try { const next = await withoutSwitcherCover(() => billing.restore()); setEnt(next); setStoreNote(next.plus ? { tone:'ok', text:t('restoredPurchases') } : { tone:'gold', text:t(noPurchaseKey(Platform.OS)) }); }
    catch (e) { const r = buyResult({ error: e }); const detail = withStoreCheck(r.detail, await billing.storeCheck().catch(() => ''));
      setStoreNote({ tone:'gold', text:t('restoreFailed', { store: storeName, code: r.code }), detail }); }
  }
  const note = storeNote && <View key={noteTurn.current} onLayout={e => scroller.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 24), animated: true })}><Card tone={storeNote.tone} id="kmp-store-note"><P id="kmp-store-result">{storeNote.text}</P>
    {/* The store's raw answer (codes, its message, the store check; no personal data) behind "Details ›", hidden by default. */}
    {(() => { const d = storeDetail(storeNote.detail, detailOpen); return <>
      {d.link && <Pressable accessibilityRole="button" testID="kmp-store-details" onPress={() => setDetailOpen(true)} hitSlop={12}><P muted>{t('storeDetails')}</P></Pressable>}
      {!!d.text && <P muted id="kmp-store-raw">{d.text}</P>}</>; })()}</Card></View>;
  const storeName = storeFor(Platform.OS);
  function navigate(next: Screen) { setError(''); setNotice(''); setStoreNote(null); setCheckData(null); setConfirm(null); setOffer(null); setLineOpen(false); setNewLine(''); setScreen(next);

  }
  function back() {
    if (screen === 'phrase' || screen === 'confirmPhrase') { setWords(''); setWordInput(''); navigate(wordsMode === 'renew' ? 'settings' : 'setup'); }
    else if (screen === 'changeCode' || screen === 'renew' || screen === 'erase') navigate('settings');
    else if (screen === 'setup') navigate('first');
    else if (screen === 'reset') navigate('lock');
    else if (screen === 'add' || screen === 'detail' || screen === 'pdf') { if (screen === 'add') leavePicked(); navigate('folder'); }
    else if (screen === 'restore') navigate(vault ? 'backup' : 'first');
    else if (screen === 'heard') navigate(heardFrom);
    else if (screen === 'plus' && plusBack === 'add') { setPlusBack('home'); navigate('add'); }
    else navigate('home');
  }
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => {
    if (!['home','first','lock'].includes(screen)) { back(); return true; } return false;
  }); return () => sub.remove(); }, [screen, vault]);
  const state = vault?.snapshot();
  const folderName = (id: string) => {
    const f = appFolders.find(x => x.id === id);
    return f ? f.display_name[lang] : state?.folders.find(x => x.id === id)?.title ?? '';
  };
  const title = folderName(folder);
  const overFree = !ent.plus && !editing && !!state && picked.length > 1 && state.items.length + picked.length > FREE_LIMIT;
  const overCard = overFree && <Card tone="gold"><P id="kmp-over-free">{t('overFree', { limit: FREE_LIMIT, have: state.items.length, n: picked.length })}</P></Card>;
  const waitingCards = <>
    {still && picked.length > 0 && <Card tone="ok"><P id="kmp-still-here">{picked.length > 1 ? t('stillHere', { n: picked.length }) : t('stillHereOne')}</P></Card>}
    {formStill && <Card tone="ok"><P id="kmp-form-back">{t('formBack')}</P></Card>}
    {unstored && <Card tone="gold"><P id="kmp-not-stored">{t('notStoredYet')}</P></Card>}
    {unread.length > 0 && <Card tone="red"><P id="kmp-unread">{t('photosUnread', { list: unread.map(u => `${t('unreadPhoto', { n: u.n })}${u.name ? ` (${u.name})` : ''}`).join(', ') })}</P></Card>}
    {overCard}</>;
  const backTitle = backName((launchFolders.find(f => f.id === folder)?.short_name as Labels | undefined)?.[lang] ?? title);
  const lines = state ? folderLines(state, folder, lang) : [];
  const folderItems = state?.items.filter(i => i.folder === folder).sort(newestFirst) ?? [];
  const item = state?.items.find(i => i.id === itemId);
  const displayDate = (d: string | null) => d ? stampDate(d, LOCALE[lang]) : t('unknown');
  const displayDay = (d: string | null) => d ? showHappened(d, LOCALE[lang]) : t('unknown');
  // Typing a date or time unticks "I'm not sure of the date" (finding 3); a clash is refused inline, never dropped.
  const typedDate = (set: (v: string) => void) => (v: string) => { set(v); setDateError(''); if (v.trim()) setUnknown(false); };
  // The date opens the number pad and the slashes go in by themselves (finding 3; Field puts them in the box when she
  // leaves it, so fast typing never loses a digit); an empty date is "not sure".
  const dateFields = <><Field label={t('when')} placeholder={t('dateFormat')} value={dateInput} keyboard="date" onChange={typedDate(setDateInput)} />
    <Button quiet title={t('today')} onPress={() => { const d = new Date(); typedDate(setDateInput)(`${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}/${d.getFullYear()}`); }} />
    <Field label={t('timeLabel')} placeholder={t('timeFormat')} value={timeInput} onChange={typedDate(setTimeInput)} />
    <Button quiet checked={unknown} title={`${unknown ? '✓':'○'} ${t('unknownCheck')}`} onPress={() => { setUnknown(v => !v); setDateError(''); }} />
    {!!dateError && <Card tone="gold"><P>{dateError}</P></Card>}</>;
  // Shown again right above Save, so a refused date is never 750pt away from the button that was tapped.
  const dateErrorBySave = !!dateError && <Card tone="gold"><P>{dateError}</P></Card>;
  const nudge = state ? backupNudge(state, backupShared) : 'none';
  // Lists show only folders that are not hidden (finding 16); the one being added to always shows.
  const shownFolders = state ? [...appFolders.map(f => ({ id:f.id })), ...state.folders].filter(f => !state.hidden.includes(f.id) || f.id === draft.folder) : [];
  function addTo(id: string, kind: Draft['kind'] = 'note') {
    if (!state || !mayAdd(state.items.length, ent.plus)) { navigate('plus'); return; }
    setFolder(id); setDraft({ ...blankDraft(id), kind }); leavePicked(); setReplacement(null); setDateInput(''); setTimeInput(''); setDateError(''); setTagInput('');
    setUnknown(false); setEditing(false); form.current = { start: null, kept: '' }; navigate('add');
  }
  function startEdit(i: Item, fresh = true) {
    setDraft({ folder:i.folder, checklist:i.checklist, kind:i.kind, title:i.title, note:i.note, happenedOn:i.happenedOn,
      filename:i.filename, mime:i.mime, bytes:i.bytes, tags:i.tags });
    setDateInput(i.happenedOn ? inputDate(i.happenedOn) : ''); setTimeInput(i.happenedOn ? inputTime(i.happenedOn) : ''); setDateError('');
    setTagInput(i.tags.join(', ')); setUnknown(false); setEditing(true);
    if (!fresh) return;
    leavePicked(); setReplacement(null); form.current = { start: null, kept: '' }; navigate('add');
  }
  async function saveDraft(): Promise<false | void> {
    if (!vault) return false;
    const draft = draftNow(), dateInput = dateInputNow(), timeInput = timeInputNow(), tagInput = tagInputNow();
    const several = !editing && picked.length > 1;
    if (draft.kind === 'note' && !draft.title.trim()) throw Error('noteNameRequired');
    if ((!several && !draft.title.trim()) || (draft.kind !== 'note' && !draft.bytes)) throw Error('fileRequired');
    let happenedOn: string | null;
    try { happenedOn = resolveHappened({ date:dateInput, time:timeInput, unknown }); }
    catch (e) { setDateError(t((e as Error).message as StringKey)); haptics.error(); return false; }
    const tags = parseTags(tagInput), first = vault.snapshot().items.length === 0;
    let savedIds: string[] = [];
    // From here the form is the vault's: a copy still being written lands first, and none is written after.
    saving.current = true;
    try {
    await device.held.inTurn(async () => {});
    if (editing) await vault.edit(itemId, { title:draft.title.trim(), note:draft.note, happenedOn, checklist:draft.checklist, tags,
      folder:draft.folder, file:replacement ?? undefined }, true, ent.plus);
    else {
      const base = { ...draft, title:draft.title.trim(), happenedOn, tags, takenOn: picked[0]?.takenOn ?? null };
      const drafts = several ? picked.map((p, n) => ({ ...base, filename:p.filename, mime:p.mime, bytes:p.bytes, takenOn:p.takenOn ?? null,
        title: base.title ? `${base.title} (${n+1})` : photoTitle(p, date => t('photoTaken', { date }), LOCALE[lang]) })) : [base];
      savedIds = await vault.addMany(drafts, ent.plus, picked.length > 0);
    }
    form.current = null;
    } finally { saving.current = false; }
    const assetIds = picked.map(p => p.assetId).filter((a): a is string => !!a); leavePicked(); setReplacement(null);
    const ask = savedIds.length > 0 && assetIds.length === savedIds.length && assetIds.every(assetId => shouldOffer({ pref:removePref, kind:draft.kind, assetId, editing, systemConfirm:photos.systemConfirm }));
    setFolder(draft.folder); setDraft(blankDraft(draft.folder));
    // Locked while saving: it is saved, so the unlock lands on the folder, never on a filled Add screen that would save it twice.
    if (vaultRef.current !== vault) { resume.current = 'folder'; return; }
    navigate('folder');
    if (ask) setOffer({ assetIds, itemIds:savedIds });
    // "How did you hear about KeepMyProof?" comes after the first save, not before it (finding 18).
    else if (first && heard === null) { setHeardFrom('folder'); navigate('heard'); }
    // The one native rating ask follows a real win (>= 3 saved items), never on app open (src/core/ratingPrompt.ts).
    else if (!editing) void review.askForRatingAfterWin({ kind: 'save', itemCount: vault.snapshot().items.length });
  }
  async function pick(replace: boolean) {
    const photo = draft.kind === 'photo';
    await choosing(async () => {
      const got = await files.pickAttachment(photo, photo && !replace);
      if (got) await accept(got.picked, got.unread, replace);
    });
  }
  // Marked while the phone's own screen is open, so an app closed underneath it says "choose it again", not nothing.
  async function choosing(job: () => Promise<void>) {
    await device.held.choosing(true).catch(() => {});
    try { await job(); } finally { await device.held.choosing(false).catch(() => {}); }
  }
  /** A picked or taken file becomes the draft's file; one photo nobody named is titled by photoTitle. */
  async function accept(got: files.Picked[], missed: Unread[], replace: boolean) {
    setUnread(missed);
    if (!got.length) return;
    if (replace) { const { filename, mime, bytes } = got[0]; setReplacement({ filename, mime, bytes }); setDraft(d => ({ ...d, filename, mime, bytes }));
      await keep({ folder: draftNow().folder, photos: got.slice(0, 1), unread: [], item: itemId }); return; }
    setStill(false); show(got);
    await keep({ folder: draftNow().folder, photos: got, unread: missed });
  }
  function show(got: files.Picked[]) {
    setPicked(got); const { filename, mime, bytes } = got[0];
    setDraft(d => ({ ...d, filename, mime, bytes, title: got.length > 1 ? d.title : d.title || photoTitle(got[0], date => t('photoTaken', { date }), LOCALE[lang]) }));
  }
  async function keep(held: Held) {
    try { await device.held.hold(held); setUnstored(false); } catch { setUnstored(true); }
  }
  const formNow = (): HeldForm => { const d = draftNow();
    return { item: editing ? itemId : null, folder: d.folder, checklist: d.checklist, kind: d.kind, title: d.title, note: d.note,
      date: dateInputNow(), time: timeInputNow(), unknown, tags: tagInputNow() }; };
  /** Seals what is typed now, if it is not what this phone already holds. A failed write is tried again on the next change. */
  function keepForm() {
    const f = form.current; if (!f || f.start === null || saving.current) return;
    const now = formNow(), text = JSON.stringify(now); if (text === f.kept) return;
    f.kept = text;
    void device.held.holdForm(text === f.start ? null : now).catch(() => { f.kept = ''; });
  }
  const keepFormRef = useRef(keepForm); keepFormRef.current = keepForm;
  // Twice a second at most while typing, and at once when the app leaves the screen (lock, above).
  useEffect(() => {
    const f = form.current; if (!f) return;
    const text = JSON.stringify(formNow());
    if (f.start === null) { f.start = f.kept = text; return; }
    if (text !== f.kept && !formTimer.current) formTimer.current = setTimeout(() => { formTimer.current = undefined; keepFormRef.current(); }, 500);
  });
  // What was chosen or typed before a lock, or before the app closed, comes back after the unlock and never before it.
  async function bringBack() {
    const now = waiting.current;
    if (now.picked.length) {
      if (resume.current !== 'plus') setScreen('add');
      setStill(true); await keep({ folder: draftNow().folder, photos: now.picked, unread: now.unread }); return;
    }
    let found: Found;
    try { found = await device.held.find(); } catch { setNotice(t('heldCheckFailed')); return; }
    if (found.lost) setNotice(t('pickLost'));
    // Still on the screen from before the lock, or locked again meanwhile (the next unlock looks again).
    if (form.current || !vaultRef.current) return;
    const typed = found.form, kept = found.held?.photos.length ? found.held : null, id = typed?.item ?? kept?.item;
    if (id) {
      // Changing an item: over the item as it is saved, with the replacement file if one was chosen.
      const i = vaultRef.current.snapshot().items.find(x => x.id === id);
      if (!i) { void device.held.drop().catch(() => {}); return; }
      setItemId(id); startEdit(i, false);
      if (kept?.item === id) { const { filename, mime, bytes } = kept.photos[0]; setReplacement({ filename, mime, bytes }); setDraft(d => ({ ...d, filename, mime, bytes })); }
    } else {
      if (!typed && !kept) return;
      const into = typed?.folder ?? kept!.folder;
      setFolder(into); setDraft({ ...blankDraft(into), kind: kept?.photos[0].mime.startsWith('image/') === false ? 'file' : 'photo' });
      setDateInput(''); setTimeInput(''); setDateError(''); setTagInput(''); setUnknown(false); setEditing(false);
    }
    if (typed) {
      const { folder: into, checklist, kind, title, note, date, time, unknown: unsure, tags } = typed;
      setFolder(into); setDraft(d => ({ ...d, folder: into, checklist, kind, title, note })); setDateInput(date); setTimeInput(time); setUnknown(unsure); setTagInput(tags);
    }
    if (kept && !id) { show(kept.photos); setUnread(kept.unread); setStill(true); }
    // start '' is never what a form reads: whatever came back counts as typed until it is saved or left.
    form.current = { start: '', kept: typed ? JSON.stringify(typed) : '' }; setFormStill(!kept || !!id); setScreen('add');
  }
  // Leaving the Add screen by Save, Cancel or Back is the only way chosen photos, and what was typed, are let go.
  // Rows that could not be read were never shown, so they are not dropped here. stay: another kind was tapped, so
  // the photos go and what was typed does not.
  function leavePicked(stay = false) {
    const f = form.current, had = waiting.current.picked.length || waiting.current.unread.length || waiting.current.replacement || (!stay && f && f.kept !== f.start);
    if (stay && f) f.kept = ''; else form.current = null;
    setPicked([]); setUnread([]); setStill(false); setUnstored(false); setFormStill(false);
    if (had) void device.held.drop().catch(() => setError(t('error')));
  }
  // Camera straight into the vault (permission asked on this tap only). Turned off or no camera: the person
  // is told why and the photo library opens instead, so the add carries on.
  async function snap() {
    let fallback: 'cameraOff' | 'cameraNone' | undefined;
    await choosing(async () => {
      const step = cameraStep(await files.takePhoto());
      if (!step) return;
      if ('fallback' in step) { fallback = step.fallback; return; }
      await accept(step.picked, [], false);
    });
    if (fallback) { setNotice(t(fallback)); await pick(false); }
  }
  async function share(job: () => Promise<void>) { sharing.current = true; try { await job(); } finally { sharing.current = false; await device.cleanTemps(); } }
  // Every button made here carries the test id kmp-<its string key> (the device gate finds it by that, never by its words).
  const btn = (key: StringKey, action: () => void, quiet = false, primary = false, danger = false) => <Button id={`kmp-${key}`} title={t(key)} onPress={action} quiet={quiet} primary={primary} danger={danger} disabled={busy} />;
  // The disclaimer opens the site page (Spanish has its own; Chinese and Korean read the English page).
  const disclaimerUrl = lang === 'es' ? 'https://keepmyproof.com/es/aviso-legal' : 'https://keepmyproof.com/disclaimer';
  // Terms · Privacy: one row of two small links (finding 12: six full-width buttons on the Plus page).
  /** Home's, Settings' and the PDF screen's way in to Plus: names what you get and the price ("See Plus" said neither). */
  const plusLink = (quiet = false) => { const b = plusButton(lifetime?.price ?? null);
    return <Button id="kmp-getPlus" title={t(b.key, { price: b.price })} onPress={() => navigate('plus')} quiet={quiet} disabled={busy} />; };
  /** The plan banner (src/core/screens.ts planBanner); with `cta`, a free plan's banner carries the Plus button. */
  const planCard = (cta: boolean) => { if (!vault) return null; const n = vault.snapshot().items.length, b = planBanner(ent.plus, n, FREE_LIMIT);
    return <Card tone={b.tone} id="kmp-plan"><P section id="kmp-count">{t(b.count, { n })}</P><P>{t(b.line, { left: b.left })}</P>{cta && !ent.plus && plusLink()}</Card>; };
  const legal = <View style={row}><View style={cell}><Button quiet title={t('terms')} onPress={() => void Linking.openURL('https://keepmyproof.com/terms')} /></View>
    <View style={cell}><Button quiet title={t('privacy')} onPress={() => void Linking.openURL('https://keepmyproof.com/privacy')} /></View></View>;
  const removeSwitch = <Card><P>{t('removeSetting')}</P><P muted>{t('removeSettingHint')}</P><Switch accessibilityLabel={t('removeSetting')} value={removePref === 'ask'}
    onValueChange={v => void run(async () => { const next: RemovePref = v ? 'ask':'never'; await device.removePrefStore.write(next); setRemovePref(next); })} /></Card>;
  // The first screen's way in, one button per language. At large text they sit in the bottom bar (below).
  const starts = LANGS.map(l => <Button capped key={l} id={`kmp-start-${l}`} title={CONTINUE[l]} onPress={() => { chooseLang(l); navigate('setup'); }} />);
  let body: React.ReactNode;
  if (!ready) body = <P>{t('loading')}</P>;
  else if (screen === 'first') body = <><P muted>{t('step1')}</P><P muted>KeepMyProof</P><P heading>{t('vaultTitle')}</P><P muted>{t(vaultCopy.lock)}</P><P section>{t('firstTitle')}</P>
    <Card><P>{t('noAccount')}</P><P muted>{t('start')}</P></Card><Card><P>{t('stays')}</P><P muted>{t('local')}</P></Card>
    <Card><P>{t('firstFree')}</P><P muted>{t('five', { n: appFolders.length })}</P></Card>
    {!large && starts}
    {/* After the real start, never above it (finding 4). */}
    {preview && <Button title={preview.SKIP_LABEL} onPress={doRun(async () => {
      // Appetize's free sessions last 3 minutes, too short to set up a vault by hand. Preview builds only:
      // no other build bundles src/preview.ts, and the release gate refuses a store build with the switch set.
      setLang('en'); resume.current = 'home';
      const v = await device.setup(preview.SAMPLE_CODE, phrase(device.random), false);
      for (const d of preview.sampleVault()) await v.add(d, false);
      setSample(true); acceptVault(v);
    })} />}
    <P muted>{t('lawFirm')}</P><P muted>{t('loss')}</P>{btn('restore', () => { setRestoreData(null); navigate('restore'); }, true)}{legal}</>;
  else if (screen === 'setup') body = <><P muted>{t('step2')}</P><P heading>{t('lockTitle')}</P><P>{t('six')}</P>
    <Field label={t('passcode')} value={code} onChange={setCode} numeric secret /><Field label={t('confirmCode')} value={codeAgain} onChange={setCodeAgain} numeric secret />
    {vaultCopy.settings === 'removeSwitch' && removeSwitch}
    <Card><P>{t('biometrics')}</P><Switch testID="kmp-setup-biometrics" accessibilityLabel={t('biometrics')} value={biometric} onValueChange={setBiometric} /><P muted>{t('codeWorks')}</P></Card>
    <P muted>{t('wrongGuesses')}</P></>;
  else if (screen === 'phrase') body = <>{wordsMode === 'setup' && <P muted>{t('step3')}</P>}<P heading>{t('recovery')}</P><P>{t('loss')}</P><P>{t('writeWords')}</P>
    {/* Numbered 1 to 12 in two columns, read down then across like a list on paper (finding 5). */}
    <Card><View style={[row,{ gap:large ? 6 : 16 }]}>{[0, 6].map(start => <View key={start} style={[cell,{ gap:6 }]}>
      {words.split(' ').slice(start, start + 6).map((w, n) => <Text key={n} style={{ color:palette.fg, fontSize:17, lineHeight:line(24), fontFamily:bodyFont(lang, true) }}>
        <Text style={{ color:palette.muted, fontSize:13, fontFamily:bodyFont(lang) }}>{start + n + 1}.  </Text>{w}</Text>)}</View>)}</View></Card>
    <Button quiet title={t('copyWords')} onPress={() => void Share.share({ message: words.split(' ').map((w, n) => `${n + 1}. ${w}`).join('\n') }).catch(() => {})} />
    <P muted>{t('copyWordsHint')}</P>
    {btn('wroteWords', () => navigate('confirmPhrase'), false, true)}</>;
  else if (screen === 'confirmPhrase') body = <>{wordsMode === 'setup' && <P muted>{t('step4')}</P>}<P heading>{t('confirmWords')}</P><Field label={t('words')} value={wordInput} onChange={setWordInput} multiline />
    {btn('finish', doMain(async () => {
      if (!equal(b64(recoveryKey(words)), b64(recoveryKey(wordInputNow())))) throw Error('RECOVERY_INVALID');
      if (wordsMode === 'renew') {
        // New recovery words (finding 9): saved only after they are typed back; older backups need the old words.
        if (!vault) throw Error('LOCKED');
        await device.renewRecovery(currentCodeNow(), words); await vault.forgetBackup();
        setWords(''); setWordInput(''); setCurrentCode(''); setWordsMode('setup'); navigate('backup'); setNotice(t('wordsRenewed')); return;
      }
      resume.current = 'home'; setHeardFrom('home'); acceptVault(await device.setup(codeNow(), words, biometric));
    }), false, true)}</>;
  else if (screen === 'lock') body = <><P muted>KeepMyProof</P><P heading>{t('lockVault')}</P><P>{t('locked')}</P><Field id="kmp-passcode" label={t('passcode')} value={code} onChange={setCode} numeric secret />
    {btn('unlock', doMain(async () => acceptVault(await device.unlock(codeNow())), 'workingCheck'), false, true)}
    {biometric && btn('useBio', doRun(async () => acceptVault(await device.unlockBiometric(t('useBio')))))}
    {btn('forgot', () => navigate('reset'), true)}<P muted>{t('wrongGuesses')}</P>
    {preview && sample && <P muted>{preview.SAMPLE_HINT}</P>}</>;
  else if (screen === 'reset') body = <><P heading>{t('newCode')}</P><Field id="kmp-new-code" label={t('newCode')} value={code} onChange={setCode} secret numeric />
    <Field id="kmp-confirm-code" label={t('confirmCode')} value={codeAgain} onChange={setCodeAgain} numeric secret />
    <Field id="kmp-words" label={t('words')} value={wordInput} onChange={setWordInput} multiline />
    {btn('reset', doMain(async () => { const code = codeNow(); if (code !== codeAgainNow()) throw Error('PASSCODE_INVALID');
      await device.appLock.reset(code, { words:wordInputNow() }, () => device.biometricCheck(t('useBio')), device.random); setSample(false); acceptVault(await device.loadVault()); }), false, true)}
    {biometric && btn('useBio', doRun(async () => { const code = codeNow(); if (code !== codeAgainNow()) throw Error('PASSCODE_INVALID');
      await device.appLock.reset(code, { biometric:true }, () => device.biometricCheck(t('useBio')), device.random); setSample(false); acceptVault(await device.loadVault()); }))}<P muted>{t('wrongGuesses')}</P></>;
  else if (screen === 'restore') body = <><P heading>{t('restore').replace(/\s*›$/, '')}</P><P>{t('restoreSafety')}</P>
    <Field id="kmp-words" label={t('words')} value={wordInput} onChange={setWordInput} multiline />
    {!vault && <><Field id="kmp-new-code" label={t('newCode')} value={code} onChange={setCode} numeric secret /><Field id="kmp-confirm-code" label={t('confirmCode')} value={codeAgain} onChange={setCodeAgain} numeric secret /></>}
    {btn('restoreChoose', doRun(async () => {
      // Android opens its file screen over the app, which locks it and clears what was typed here.
      wordsAside.current = vault ? wordInputNow() : '';
      try { setRestoreData(await files.pickBackup()); } finally { if (vaultRef.current) wordsAside.current = ''; }
    }))}
    {restoreData && btn('restore', doMain(async () => {
      const wordInput = wordInputNow(), code = codeNow(), codeAgain = codeAgainNow();
      validate(JSON.parse(decode(open(restoreData, recoveryKey(wordInput), 'backup-v1'))));
      if (!vault && (!/^\d{6}$/.test(code) || code !== codeAgain)) throw Error('PASSCODE_INVALID');
      resume.current = 'home';
      const v = vault ?? await device.setup(code, wordInput, false);
      await v.restore(restoreData, wordInput);
      // Existing vaults keep their confirmed phrase; a new install adopts the backup phrase at setup.
      setRestoreData(null); setWordInput(''); acceptVault(v); setNotice(t('restoreDone'));
    }), false, true)}<P muted>{t('loss')}</P></>;
  else if (!state || !vault) body = <P>{t('locked')}</P>;
  else if (screen === 'home') body = <>
    <P heading>KeepMyProof</P>
    {/* The plan, always in sight: free in light yellow with its 25-item count, amber near the limit, Plus in green. */}
    {planCard(true)}
    {nudge !== 'none' && <Card tone="gold"><P>{t(nudge === 'check' ? 'checkNow' : 'newBackup', { n:state.items.length })}</P>{btn(nudge === 'check' ? 'backupCheck' : 'backUp', () => navigate('backup'))}</Card>}
    {state.items.length > 0 && <><Field label={t('search')} value={query} onChange={setQuery} />
      {!!query.trim() && (() => { const found = searchItems(state.items, query).sort(newestFirst);
        return found.length ? found.map(i => <Card key={i.id}><P>{i.title}</P><P muted>{folderName(i.folder)} · {t('happened')}: {displayDay(i.happenedOn)}</P>
          {btn('open', () => { setFolder(i.folder); setItemId(i.id); setViewUri(null); navigate('detail'); })}</Card>) : <P muted>{t('searchNone')}</P>; })()}</>}
    <BigButton id="kmp-add" glyph="camera" title={t('addPhotos')} sub={t('addPhotosSub')} go={t('addGo')} disabled={busy} onPress={() => addTo(DEFAULT_ADD_FOLDER, 'photo')} />
    <P section>{t('canKeep')}</P>
    {/* Each tile starts an add of that kind, asking which folder (finding 12). */}
    <View style={styles.tiles}>{([['page','keepLetters','file'],['phone','keepTexts','photo'],['receipt','keepBills','photo'],['camera','keepPhotos','photo'],['calendar','keepNotes','note'],['medical','keepSchool','file']] as [GlyphName, StringKey, Draft['kind']][])
      .map(([g,key,kind]) => <Pressable key={key} accessibilityRole="button" accessibilityLabel={t(key)} disabled={busy} onPress={() => addTo(DEFAULT_ADD_FOLDER, kind)}
        style={({ pressed }) => [styles.tile, large && styles.tileWide,{ backgroundColor:palette.tile, opacity: pressed ? .7 : 1 }]}><Glyph name={g} bg={palette.tile} /><Words style={{ color:palette.fg, fontSize:12, lineHeight:line(16), textAlign:'center', fontFamily:bodyFont(lang) }}>{t(key)}</Words></Pressable>)}</View>
    <P section>{t('home')}</P>
    {homeButtons(state).map(b => b.kind === 'folder'
      ? <BigButton key={b.id} id={`kmp-folder-${b.id}`} glyph={b.own ? 'folder' : folderGlyph[b.id] ?? 'folder'} title={folderName(b.id)} go={t('open')} disabled={busy}
          sub={b.done || b.items ? [b.done && t(b.done === 1 ? 'ticked1':'tickedN', { n:b.done }), b.items && t(b.items === 1 ? 'items1':'itemsN', { n:b.items })].filter(Boolean).join(' · ') : t('nothingYet')}
          onPress={() => { setFolder(b.id); setTagPick(null); navigate('folder'); }} />
      : <BigButton key="makeOwn" glyph="plus" dashed title={t('makeOwn')} tag={t('plusTag')} sub={t('makeOwnSub')} go={t('open')} disabled={busy}
          onPress={() => navigate(ent.plus ? 'custom' : 'plus')} />)}
    {btn('add', () => addTo(DEFAULT_ADD_FOLDER), false, true)}
    <P muted>{state.backup ? t('lastBackup',{ date:displayDate(state.backup.checkedOn) }):t('noBackup')}</P><P muted>{t('hideHint')}</P></>;
  else if (screen === 'folder') body = <>{offer && <Card><P heading>{t('removeAsk')}</P><P muted>{t('removeWhy')}</P>
      {btn('keepInPhotos', () => { setOffer(null); setNotice(t('keptNotice')); })}
      {btn('removeFromPhotos', doRun(async () => {
        const o = offer; setOffer(null);
        const items = vault.snapshot().items;
        const result = await removeOriginals(o.assetIds, o.itemIds.map(id => items.find(i => i.id === id)), photos.deleteFromPhotos);
        setNotice(t(result === 'removed' ? 'removedNotice' : 'keptNotice'));
      }), true)}</Card>}<P heading>{title}</P><P muted>{t('suggested')}</P>
    {folder === 'va-disability-papers' && <Card><P>{t('vaScope')}</P><P>{t('vaHelp')}</P><Button title={t('vaLink')} onPress={() => void Linking.openURL('https://www.va.gov/get-help-from-accredited-representative/')} /></Card>}
    {FOLDER_HOW[folder] && <Card><P>{t(FOLDER_HOW[folder])}</P></Card>}
    <P section>{t('checklist')}</P>
    <View style={[styles.list,{ borderColor:palette.line, backgroundColor:palette.card }]}>
      {lines.map((l, n) => { const how = tickedBy(state, folder, l.id);
        return <TickRow key={l.id} id={`kmp-tick-${l.id}`} first={n === 0} done={checked(state,folder,l.id)} title={l.name} disabled={busy}
          sub={how === 'paper' ? t('byPaper') : how === 'hand' ? t('byHand') : undefined}
          onPress={doRun(async () => vault.tick(folder,l.id,!checked(state,folder,l.id)))} />; })}
      <TickRow add first={!lines.length} title={t('addLine')} tag={ent.plus ? undefined : t('plusTag')} disabled={busy}
        onPress={() => ent.plus ? setLineOpen(true) : navigate('plus')} />
    </View>
    {lineOpen && ent.plus && <Card><Field label={t('lineName')} value={newLine} onChange={setNewLine} />
      {btn('saveLine', doRun(async () => { await vault.addLine(folder, newLineNow(), ent.plus); setNewLine(''); setLineOpen(false); }))}
      {btn('cancel', () => { setNewLine(''); setLineOpen(false); }, true)}</Card>}
    <P muted>{t('autoTick')}</P>
    {stateRulesUrl(folder, lang) && <Button title={t('stateRules')} disabled={busy} onPress={() => void Linking.openURL(stateRulesUrl(folder, lang)!)} />}
    <P heading>{t('newest')}</P>
    {allTags(folderItems).length > 0 && <><P muted>{t('tagFilter')}</P><View style={[styles.row,{ flexWrap:'wrap' }]}>{[null, ...allTags(folderItems)].map(g =>
      <Button quiet key={g ?? ''} checked={tagPick === g} title={`${tagPick === g ? '✓ ':''}${g ?? t('allItems')}`} onPress={() => setTagPick(g)} />)}</View></>}
    {folderItems.length ? searchItems(folderItems, '', folderItems.some(i => tagPick !== null && i.tags.includes(tagPick)) ? tagPick : null).map(i => <Card key={i.id}>
      <View style={[styles.row,{ alignItems:'center', gap:12 }]}>{isPicture(i) && <Image source={{ uri:`data:${i.mime};base64,${i.bytes}` }} style={{ width:56, height:56, borderRadius:8 }} resizeMode="cover" accessibilityIgnoresInvertColors />}
        <View style={[styles.flex,{ gap:4 }]}><P>{i.title}</P><P muted>{t('happened')}: {displayDay(i.happenedOn)}</P>
          {i.tags.length > 0 && <P muted>{t('tagsShown')}: {i.tags.join(', ')}</P>}</View></View>
      {btn('open', () => { setItemId(i.id); setViewUri(null); navigate('detail'); })}</Card>) : <P muted>{t('empty')}</P>}
    {btn('folderPdf', () => { setSelection(false); setCover(''); setSelected(folderItems.map(i => i.id)); setWithHistory(false); navigate('pdf'); })}<P muted>{t(folderFoot(folder))}</P>{btn('add', () => addTo(folder), false, true)}</>;
  else if (screen === 'add') body = <><P heading>{editing ? t('edit'):t('addTo',{ folder:title })}</P>{waitingCards}
    {/* Which folder: asked on every add and change, starting from the neutral one (findings 1, 7). */}
    <P section>{t('whichFolder')}</P>
    {shownFolders.map(f => <Button quiet key={f.id} checked={draft.folder === f.id} title={`${draft.folder === f.id ? '✓':'○'} ${folderName(f.id)}`} onPress={() => { setFolder(f.id); setDraft(d => ({...d,folder:f.id,checklist:null})); }} />)}
    {!editing && <View style={row}>{(['photo','file','note'] as const).map(kind => <View key={kind} style={cell}><Button id={`kmp-kind-${kind}`} title={t(kind)} checked={draft.kind===kind} onPress={() => { leavePicked(true); setDraft(d => ({...d,kind,bytes:null,filename:null,mime:null})); }} /></View>)}</View>}
    {draft.kind !== 'note' && <>{!editing && draft.kind === 'photo' && btn('takePhoto', doRun(snap, 'workingCamera'))}
      {!editing && btn(draft.kind === 'photo' ? 'pickPhoto':'pick', doRun(() => pick(false), draft.kind === 'photo' ? 'workingPhotos' : 'workingFile'))}
      {editing && btn('replaceFile', doRun(() => pick(true), draft.kind === 'photo' ? 'workingPhotos' : 'workingFile'))}{editing && replacement && <P muted>{t('replaceKept')}</P>}
      {draft.kind === 'photo' && !editing && <P muted>{t(picked[0]?.camera ? 'photoCamera' : vaultCopy.photo)}</P>}
      {picked.length > 1 ? <Card><P>{t('photosChosen', { n:picked.length })}</P></Card> : draft.filename && <Card><P>{draft.filename}</P><P muted>{t('kept')}</P></Card>}</>}
    <Field id="kmp-name" label={t(picked.length > 1 ? 'namesFromPhotos' : 'name')} value={draft.title} onChange={title => setDraft(d => ({...d,title}))} />{dateFields}
    <P muted>{t('line')}</P><Button quiet title={`${draft.checklist === null ? '✓':'○'} ${t('noLine')}`} onPress={() => setDraft(d => ({...d,checklist:null}))} />
    {lines.map(c => <Button quiet key={c.id} title={`${draft.checklist===c.id ? '✓':'○'} ${c.name}`} onPress={() => setDraft(d => ({...d,checklist:c.id}))} />)}
    <Field label={t('optionalNote')} value={draft.note} onChange={note => setDraft(d => ({...d,note}))} multiline />
    {ent.plus ? <Field label={t('tags')} value={tagInput} onChange={setTagInput} />
      : <Button quiet title={t('tagsLocked')} onPress={() => { void flushFields().then(() => { setPlusBack('add'); navigate('plus'); }); }} disabled={busy} />}
    <P muted>{t('addingDate')}</P>
    {btn('cancel', () => { setDraft(blankDraft(folder)); leavePicked(); setReplacement(null); navigate(editing ? 'detail' : 'folder'); },true)}</>;
  else if (screen === 'detail' && item) body = <><P muted>{title}</P><P heading>{item.title}</P><Card>
    <P>{t('happened')}: {displayDay(item.happenedOn)} {item.happenedOn ? t('yourDate'):''}</P><P>{t('saved')}: {displayDate(item.savedOn)}</P>
    <P>{t('changed')}: {item.changedOn ? displayDate(item.changedOn):t('never')}</P></Card>
    {isPicture(item) && <><Pressable accessibilityRole="imagebutton" accessibilityLabel={`${item.title}. ${t(photoHint(Platform.OS))}`} onPress={() => setZoom(true)}>
      <Image source={{ uri:`data:${item.mime};base64,${item.bytes}` }} style={{width:'100%',height:240}} resizeMode="contain" /></Pressable><P muted>{t(photoHint(Platform.OS))}</P>
      {/* Full screen, pinch to zoom (iOS scroll view zoom), ✕ Close (finding 8). */}
      <Modal visible={zoom} animationType="fade" onRequestClose={() => setZoom(false)} supportedOrientations={['portrait','landscape']}>
        <SafeAreaView style={{ flex:1, backgroundColor:'#000' }}>
          <ZoomPhoto uri={`data:${item.mime};base64,${item.bytes}`} label={item.title} />
          <View style={{ padding:16 }}><Button title={t('closeView')} onPress={() => setZoom(false)} /></View>
        </SafeAreaView></Modal></>}
    {/* Saved documents open inside the app (finding 14). */}
    {item.bytes && item.kind === 'file' && !item.mime?.startsWith('image/') && (viewUri
      ? <FileView uri={viewUri} mime={item.mime} filename={item.filename} labels={{ openPdf:t('open'), cannotShow:t('cannotShow') }} />
      : <Button title={`${t('open')} ${item.filename ?? ''}`} onPress={doRun(async () => setViewUri(await files.viewFile(item)), 'workingFile')} disabled={busy} />)}
    {item.tags.length > 0 && <P muted>{t('tagsShown')}: {item.tags.join(', ')}</P>}
    {item.note.trim() ? <><P heading>{t('yourNote')}</P><Card><P>{item.note}</P></Card></> : <Button quiet title={t('addNote')} onPress={() => startEdit(item)} disabled={busy} />}<P muted>{t('dateHonesty')}</P>
    {item.history.map((r,n) => { const next = item.history[n+1] ?? item;
      return <Card key={n}><P>{t('earlier')} · {displayDate(r.changedOn)}</P><P>{r.title}</P><P>{r.note}</P><P muted>{t('happened')}: {displayDay(r.happenedOn)}</P>
        {r.folder !== undefined && r.folder !== next.folder && <P muted>{t('wasIn', { folder:folderName(r.folder) })}</P>}
        {r.sha256 !== undefined && r.sha256 !== next.sha256 && r.filename && <P muted>{t('wasFile', { name:r.filename })}</P>}</Card>; })}
    {btn('edit', () => startEdit(item))}{btn('itemPdf', () => {setSelection(false);setCover('');setSelected([item.id]);setWithHistory(false);navigate('pdf');})}
    {item.bytes && btn('saveOriginals', doRun(async () => share(() => files.shareOriginals([item]))))}
    {confirm === 'remove' ? <Card><P>{t('confirmRemove')}</P>{btn('yesRemove', doRun(async () => { await vault.remove(item.id,true); if(vaultRef.current === vault)navigate('folder'); }))}{btn('keep', () => setConfirm(null),true)}</Card> : btn('remove', () => setConfirm('remove'),true)}</>;
  else if (screen === 'pdf') body = <><P heading>{t('pdfTitle',{folder:title})}</P><P>{t(ent.plus ? 'pdfIntroPlus' : 'pdfIntro',{n:selected.filter(id => folderItems.some(i => i.id === id)).length,total:folderItems.length})}</P>
    {/* Anyone can leave items out; earlier versions stay out unless switched on (finding 6). */}
    <P muted>{t('pdfPick')}</P>
    <Card>{folderItems.map(i => <Pressable key={i.id} accessibilityRole="checkbox" accessibilityState={{ checked:selected.includes(i.id) }} accessibilityLabel={i.title}
      onPress={() => setSelected(v => v.includes(i.id)?v.filter(id=>id!==i.id):[...v,i.id])}>
      <P>{selected.includes(i.id) ? '✓':'○'} {i.title}</P><P muted>{t('happened')}: {displayDay(i.happenedOn)} · {t('saved')}: {displayDate(i.savedOn)}</P></Pressable>)}</Card>
    <Card><P>{t('includeHistory')}</P><Switch accessibilityLabel={t('includeHistory')} value={withHistory} onValueChange={setWithHistory} /></Card>
    <P muted>{t('pdfWarning')}</P><P muted>{t('unsupportedPdf')}</P>
    {ent.plus && <><Button title={`${selection?'✓':'○'} ${t('chosen')}`} onPress={() => setSelection(!selection)} />
      {selection && <><Field label={t('from')} placeholder={t('dateFormat')} value={from} keyboard="date" onChange={setFrom} /><Field label={t('to')} placeholder={t('dateFormat')} value={to} keyboard="date" onChange={setTo} /><Field label={t('cover')} value={cover} onChange={setCover} multiline /></>}</>}
    {btn('savePdf', doMain(async () => {
      if (!selected.length) throw Error('NOTHING_CHOSEN');
      const from = fromNow(), to = toNow(), cover = coverNow();
      const items = vault.items(folder, { ids:selected, from:selection && from ? dateBoundary(from,false):undefined, to:selection && to ? dateBoundary(to,true):undefined }, ent.plus);
      await share(() => files.sharePdf(items,{title,madeOn:new Date().toISOString(),lang,cover:selection ? cover:undefined,history:withHistory}));
      void review.askForRatingAfterWin({ kind: 'pdf' });
    }, 'workingPdf'), false, true)}{btn('saveOriginals', doRun(async () => share(() => files.shareOriginals(vault.items(folder, { ids:selected }, ent.plus)))))}
    {upsell(ent.plus) && <><P muted>{t('plusPdf')}</P>{plusLink(true)}</>}</>;
  else if (screen === 'backup') body = <><P heading>{t('backup')}</P>
    <Card tone={state.backup ? 'ok':undefined}><P>{state.backup ? t('lastBackup',{date:displayDate(state.backup.checkedOn)}):t('noBackup')}</P></Card>
    {nudge !== 'none' && <Card tone="gold"><P>{t(nudge === 'check' ? 'checkNow' : 'newBackup',{n:state.items.length})}</P></Card>}<P>{t(backupDestinationKey(Platform.OS))}</P>
    {btn('backUp', doRun(async () => { const data = vault.backup(await device.backupKey());
      await share(() => files.shareBytes(data, backupName(new Date()), 'application/octet-stream')); setBackupShared(true); }), false, nudge !== 'check')}
    <P muted>{t('backupCheckHint')}</P>{btn('backupCheck', doRun(async () => {
      try { await savedBackupTap({ held:checkData, pick:files.pickBackup, unlocked:() => vaultRef.current === vault, hold:setCheckData,
        check:async data => { await vault.checkBackup(data,await device.backupKey());setBackupFailed(false);setBackupShared(false);setNotice(t('backupDone')); } }); }
      catch(e) { setBackupFailed(true);throw e; }
    }), false, nudge === 'check')}
    {checkData !== null && <Card tone="gold" id="kmp-backup-chosen"><P>{t('backupChosen')}</P></Card>}
    <Card><P>{t('recovery')}</P><P muted>{t('confirmed')}</P>{btn('renewWords', () => { setCurrentCode(''); navigate('renew'); })}</Card><P heading>{t('newPhone')}</P><P>{t('restoreHint')}</P><P muted>{t('loss')}</P>
    {btn('restore', () => {setRestoreData(null);setWordInput('');navigate('restore');})}<P muted>{t(ent.plus ? 'restoreSafetyPlus' : 'restoreSafety')}</P></>;
  else if (screen === 'settings') body = <><P heading>{t('settings')}</P><P muted>{t('noAnalytics')}</P>
    <Card><P>{t('language')}</P>{LANGS.map(l => <Button quiet key={l} checked={lang === l} title={`${lang === l ? '✓':'○'} ${LANG_NAME[l]}`} onPress={() => chooseLang(l)} />)}</Card>
    <P section>{t('vaultSection')}</P>
    {/* Android's Google Photos card on Android only, never on iOS or the web preview (finding 3). */}
    {vaultCopy.settings === 'removeSwitch' ? removeSwitch : vaultCopy.settings === 'androidNote' && <Card><P>{t('androidOriginal')}</P><P muted>{t('androidOriginalHow')}</P></Card>}
    <Card><P>{t('biometrics')}</P><Switch testID="kmp-biometrics" accessibilityLabel={t('biometrics')} value={biometric} onValueChange={v => void run(async () => { await device.setBiometrics(v,t('useBio'));setBiometric(v); })} /></Card>
    {btn('changeCode', () => { setCurrentCode(''); setCode(''); setCodeAgain(''); navigate('changeCode'); })}
    {btn('renewWords', () => { setCurrentCode(''); navigate('renew'); })}
    {/* One switch per folder under one heading, saying where a hidden folder goes (finding 7). */}
    <P section>{t('foldersOnHome')}</P><P muted>{t('foldersOnHomeHint')}</P>
    <Card>{[...appFolders, ...state.folders].map(f => <View key={f.id} style={[styles.row,{ alignItems:'center' }]}><View style={styles.flex}><P>{folderName(f.id)}</P></View>
      <Switch accessibilityLabel={folderName(f.id)} value={!state.hidden.includes(f.id)} disabled={busy} onValueChange={on => void run(async () => vault.hide(f.id, !on))} /></View>)}</Card>
    <Card><P>{t('heardSettings')}</P><P muted>{heard && heard !== 'skip' ? t(HEARD_KEY[heard], { store: storeName }) : t('heardNone')}</P>
      <Button quiet title={t('heardChange')} onPress={() => { setHeardFrom('settings'); navigate('heard'); }} disabled={busy} /></Card>
    {/* The phone's own share sheet, opened by a tap only: one line and the plain site address (src/core/tellFriend.ts). */}
    <Card><P>{t('friendTitle')}</P><Button quiet id="kmp-friend" title={t('friendShare')} disabled={busy}
      onPress={() => void Share.share({ message: friendMessage(lang) }).catch(() => setFriendByHand(true))} />{friendByHand && <P muted>{FRIEND_LINK}</P>}</Card>
    {btn('ownFolder', () => ent.plus ? navigate('custom'):navigate('plus'))}{planCard(!ent.plus)}
    {btn('restorePurchases', doRun(restorePlus))}{note}{legal}
    <Button quiet title={t('disclaimer')} onPress={() => void Linking.openURL(disclaimerUrl)} />{btn('lockNow', lock,true)}
    {btn('eraseOpen', () => { setCurrentCode(''); navigate('erase'); }, true, false, true)}</>;
  else if (screen === 'changeCode') body = <><P heading>{t('changeCode').replace(/\s*›$/, '')}</P>
    <Field label={t('currentCode')} value={currentCode} onChange={setCurrentCode} numeric secret />
    <Field label={t('newCode')} value={code} onChange={setCode} numeric secret /><Field label={t('confirmCode')} value={codeAgain} onChange={setCodeAgain} numeric secret />
    {btn('saveCode', doMain(async () => {
      const code = codeNow();
      if (!/^\d{6}$/.test(code) || code !== codeAgainNow()) throw Error('PASSCODE_INVALID');
      await device.changePasscode(currentCodeNow(), code); setCurrentCode(''); setCode(''); setCodeAgain(''); navigate('settings'); setNotice(t('codeChanged'));
    }), false, true)}<P muted>{t('wrongGuesses')}</P></>;
  else if (screen === 'renew') body = <><P heading>{t('renewWords').replace(/\s*›$/, '')}</P><P>{t('renewWhy')}</P>
    <Field label={t('renewCode')} value={currentCode} onChange={setCurrentCode} numeric secret />
    {btn('continue', doMain(async () => {
      await device.appLock.unlock(currentCodeNow()); setWordsMode('renew'); setWordInput(''); setWords(phrase(device.random)); navigate('phrase');
    }), false, true)}</>;
  else if (screen === 'erase') body = <><P heading>{t('eraseTitle')}</P><Card tone="red"><P>{t('eraseWarn')}</P></Card>
    <Field label={t('eraseCode')} value={currentCode} onChange={setCurrentCode} numeric secret />
    {btn('eraseNow', doRun(async () => {
      await device.eraseAll(currentCodeNow());
      vaultRef.current?.lock(); vaultRef.current = undefined; setVault(undefined); setCurrentCode(''); setBiometric(false); setHeard(null); setSample(false);
      form.current = null; wordsAside.current = '';
      setPicked([]); setUnread([]); setStill(false); setUnstored(false); setFormStill(false); setReplacement(null); setDraft(blankDraft(DEFAULT_ADD_FOLDER));
      setRemovePref(DEFAULT_REMOVE_PREF); setBackupShared(false); resume.current = 'home'; navigate('first'); setNotice(t('erased'));
    }), false, false, true)}{btn('cancel', () => navigate('settings'), true)}</>;
  else if (screen === 'heard') body = <><P heading>{t('heardTitle')}</P><P muted>{t('heardOptional')}</P>
    <Card>{HEARD.map(h => <Button quiet key={h} checked={heard === h} title={`${heard === h ? '✓':'○'} ${t(HEARD_KEY[h], { store: storeName })}`}
      onPress={doRun(async () => { await saveHeard(device.heardStore, h); setHeard(h); })} />)}</Card>
    {heard && heard !== 'skip' && btn('heardSend', doRun(async () => {
      if (!(await sendHeard(heard, Linking, storeName))) setNotice(t('heardNoMail'));
    }))}
    {heard && heard !== 'skip' ? btn('heardDone', () => navigate(heardFrom), true)
      // Skip is instant: the answer is written to the Keychain after the screen has moved on.
      : btn('heardSkip', () => { setHeard('skip'); navigate(heardFrom); void saveHeard(device.heardStore, 'skip').catch(() => {}); }, true)}</>;
  else if (screen === 'custom') body = <><P heading>{t('makeOwn')}</P><Field label={t('folderName')} value={newFolder} onChange={setNewFolder} />
    {btn('createFolder',doMain(async () => { const id = await vault.addFolder(newFolderNow().trim(),ent.plus);setFolder(id);setNewFolder('');navigate('folder'); }), false, true)}</>;
  else if (screen === 'plus') { const page = plusPage(ent.plus);
    body = <><P heading>{t(!ent.plus && state.items.length >= FREE_LIMIT ? 'limitTitle':'plusTitle')}</P>{planCard(false)}{plusBack === 'add' && overCard}{ent.plus && <Card tone="ok"><P id="kmp-plus-on">{t('plusOn')}</P></Card>}
    {!ent.plus && <><P>{t('keepsFree')}</P><P>{t('plusLets')}</P>
    <Card><P>{t('unlimited')}</P></Card><Card><P>{t('plusFolders')}</P></Card><Card><P>{t('plusTags')}</P></Card><Card><P>{t('plusLines')}</P></Card><Card><P>{t('selectedPdf')}</P></Card></>}
    {/* A member is never asked to pay again (finding 6); the price, Restore, Terms · Privacy once, Not now last (finding 12). */}
    {page.plans && <>{billing.mode === 'mock' && <Card tone="gold"><P>{t('mock')}</P></Card>}
    {productsState === 'loading' && <P muted>{t('storeLoading', { store: storeName })}</P>}
    {productsState === 'missing' && <Card tone="gold"><P>{t('storeMissing', { store: storeName })}</P><Button title={t('retry')} onPress={loadProducts} disabled={busy} /></Card>}
    {productsState === 'failed' && <Card tone="gold"><P>{t('storeFailed', { store: storeName })}</P><Button title={t('retry')} onPress={loadProducts} disabled={busy} /></Card>}
    {products.map(p => <Card key={p.id}><P heading>{t('lifetimePrice',{price:p.price})}</P>
        <P muted>{t('lifetimeTerms')}</P></Card>)}
    <P muted>{t('storeConfirm')}</P></>}
    {page.restore && btn('restorePurchases',doRun(restorePlus))}{note}
    {/* Android only (Google Play's reviewer); on iOS and the web ReviewCode renders nothing and has no code in the bundle. */}
    <ReviewCode eligible={billing.mode === 'sandbox' && !ent.plus} busy={busy} run={job => { void run(job); }} setError={setError}
      appUserId={() => billing.appUserId()} refresh={() => billing.refresh()} onEntitlement={setEnt} />
    {legal}{page.notNow && btn('notNow', back,true)}</>; }
  else body = <P>{t('empty')}</P>;
  // The screen's main button stays in view at the bottom (finding 7: "Save passcode" was below the fold;
  // finding 3: a refused date showed far above Save).
  let footer: React.ReactNode = null;
  // At the largest text these were six screens down, so a new person met a page with no way on.
  if (ready && screen === 'first' && large) footer = starts;
  else if (ready && screen === 'setup') footer = btn('saveCode', doMain(async () => {
    if (!/^\d{6}$/.test(codeNow()) || codeNow() !== codeAgainNow()) throw Error('PASSCODE_INVALID');
    if (biometric && !(await device.biometricCheck(t('useBio')))) throw Error('BIOMETRIC_FAILED');
    setWordsMode('setup'); setWords(phrase(device.random)); navigate('phrase');
  }), false, true);
  else if (ready && screen === 'add' && vault) footer = <>{!!error && <Card tone="gold"><P id="kmp-error">{error}</P></Card>}{dateErrorBySave}
    {confirm === 'edit' ? <Card><P>{t('confirmEdit')}</P>{btn('yesSave', doMain(saveDraft, 'workingSave'))}{btn('keep', () => setConfirm(null),true)}</Card> :
      <Button primary id="kmp-save" title={editing ? t('saveChanges'):t('saveTo',{folder:title})} disabled={busy} onPress={editing ? () => setConfirm('edit'):doMain(saveDraft, 'workingSave')} />}</>;
  // Buy sits here too: at the largest text it was screens below the fold. Its words stop growing where a heading's do,
  // so the bar never fills a small phone. A member never sees it (finding 6).
  else if (ready && screen === 'plus' && plusPage(ent.plus).plans && lifetime) { const p = lifetime;
    footer = <Button capped id="kmp-buy" primary title={t('buyLifetime',{price:p.price})} disabled={busy||billing.mode==='mock'} onPress={doRun(() => buy(p))} />; }
  return <Theme.Provider value={palette}><LangContext.Provider value={lang}><SafeAreaView style={[styles.container,{backgroundColor:palette.bg}]}>
    {/* Android draws edge to edge: the system neither keeps the status bar icons readable on the app's
        background nor lifts the Save bar above the keyboard, so the app does both (24 Dec 2026). */}
    {Platform.OS === 'android' && <StatusBar barStyle="auto" />}
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
    <ScrollView ref={scroller} key={screen} testID={ready ? `kmp-screen-${screen}` : 'kmp-screen-loading'} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      {ready && !['first','home','lock','heard'].includes(screen) && <Button quiet id="kmp-back" title={['folder','backup','settings','custom'].includes(screen) || (screen === 'plus' && plusBack !== 'add')?t('backHome'):['add','detail','pdf'].includes(screen)&&backTitle?t('backTo',{folder:backTitle}):t('back')} onPress={back} disabled={busy} />}
      {!!error && screen !== 'add' && <Card tone="gold"><P id="kmp-error">{error}</P></Card>}{backupFailed && <Card tone="red"><P id="kmp-backup-failed">{t('backupFailed')}</P></Card>}
      {!!notice && <Card tone="ok"><P id="kmp-notice">{notice}</P></Card>}{body}
    </ScrollView>
    {footer && <View testID="kmp-footer" style={[styles.footer,{ backgroundColor:palette.bg, borderTopColor:palette.line }]}>{footer}</View>}
    </KeyboardAvoidingView>
    {/* "Working…" floats over the top of the screen instead of pushing it down as she taps (finding 16). */}
    {busy && <View pointerEvents="none" style={[styles.busy,{ top:insets.top + 8 }]}><View style={[styles.busyPill,{ backgroundColor:palette.card, borderColor:palette.line }]}><P muted id="kmp-busy">{t(busyLabel)}</P></View></View>}
    {vault && ['home','backup','settings'].includes(screen) && <View testID="kmp-tabs" style={[styles.tabs,{backgroundColor:palette.card}]}>
      {(['home','backup','settings'] as const).map(tab => <View key={tab} style={styles.flex}><Button quiet fixed id={`kmp-tab-${tab}`} checked={screen===tab} title={t(tab==='home'?'folders':tab)} onPress={() => navigate(tab)} disabled={busy} /></View>)}
    </View>}
  </SafeAreaView></LangContext.Provider></Theme.Provider>;
}

/** Full-screen photo: exactly the space left on screen, the picture contain-fit and centred in it, pinch to
 *  zoom (iOS scroll view zoom). A '100%' width with aspectRatio 1 made a 794pt square on a 402pt phone (sim retest). */
function ZoomPhoto({ uri, label }: { uri: string; label: string }) {
  const win = useWindowDimensions();
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);
  const size = area ?? { width: win.width, height: win.height * .7 };
  return <View style={{ flex:1 }} onLayout={e => { const { width, height } = e.nativeEvent.layout; if (width > 0 && height > 0) setArea({ width, height }); }}>
    <ScrollView style={{ flex:1 }} maximumZoomScale={5} minimumZoomScale={1} centerContent bouncesZoom
      showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ width:size.width, height:size.height, alignItems:'center', justifyContent:'center' }}>
      <Image source={{ uri }} style={{ width:size.width, height:size.height }} resizeMode="contain" accessibilityLabel={label} />
    </ScrollView></View>;
}
/** A saved photo or picture file that can be drawn in place. */
const isPicture = (i: Item) => !!i.bytes && (i.kind === 'photo' || !!i.mime?.startsWith('image/'));
// One big tappable folder door on Home: drawing, name, one grey sub line, "Open ›" on the right.
function BigButton({ glyph, title, sub, go, tag, dashed, disabled, onPress, id }: {
  id?: string; glyph: GlyphName; title: string; sub: string; go: string; tag?: string; dashed?: boolean; disabled?: boolean; onPress: () => void;
}) {
  const c = React.useContext(Theme), lang = React.useContext(LangContext), large = useLargeText(), line = useLine();
  return <Pressable testID={id} accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.big, large && styles.bigStacked, { backgroundColor:c.card, borderColor: dashed ? c.muted : c.ok, borderStyle: dashed ? 'dashed' : 'solid', opacity: disabled ? .5 : pressed ? .7 : 1 }]}>
    <Glyph name={glyph} size={44} />
    <View style={large ? undefined : styles.flex}><Words style={{ color:c.fg, fontSize:16, lineHeight:line(22), fontWeight:'600', fontFamily:bodyFont(lang, true) }}>{title}{tag ? '  ' : ''}{tag && <Text style={{ color:c.gold, fontSize:11 }}>{tag}</Text>}</Words>
      <Words style={{ color:c.muted, fontSize:13, lineHeight:line(18), fontFamily:bodyFont(lang) }}>{sub}</Words></View>
    <Text style={{ color:c.ok, fontSize:15, fontWeight:'600', fontFamily:bodyFont(lang, true) }}>{go}</Text>
  </Pressable>;
}
// One compact checklist line: a small tick box and one line of text (a grey sub line says how it got ticked).
function TickRow({ title, sub, done, add, tag, first, disabled, onPress, id }: {
  id?: string; title: string; first?: boolean; sub?: string; done?: boolean; add?: boolean; tag?: string; disabled?: boolean; onPress: () => void;
}) {
  const c = React.useContext(Theme), lang = React.useContext(LangContext), line = useLine();
  return <Pressable testID={id} accessibilityRole={add ? 'button' : 'checkbox'} accessibilityState={{ checked: add ? undefined : !!done, disabled }} accessibilityLabel={title}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.tickRow, { borderTopColor:c.line, borderTopWidth: first ? 0 : 1, opacity: disabled ? .5 : pressed ? .7 : 1 }]}>
    <View style={[styles.box, { borderColor: add || done ? c.ok : c.muted, borderStyle: add ? 'dashed' : 'solid', backgroundColor: done ? c.ok : 'transparent' }]}>
      <Text allowFontScaling={false} style={{ color: done ? c.card : c.ok, fontSize:15, fontWeight:'700', lineHeight:line(18) }}>{done ? '✓' : add ? '+' : ''}</Text></View>
    <View style={styles.flex}><Words style={{ color: add ? c.ok : c.fg, fontSize:15, lineHeight:line(20), fontWeight: add ? '600' : '400', fontFamily:bodyFont(lang, !!add) }}>{add ? title.replace(/^\+\s*/, '') : title}{tag ? '  ' : ''}{tag && <Text style={{ color:c.gold, fontSize:11, fontWeight:'600' }}>{tag}</Text>}</Words>
      {sub && <Words style={{ color:c.muted, fontSize:12, lineHeight:line(16), fontFamily:bodyFont(lang) }}>{sub}</Words>}</View>
  </Pressable>;
}
