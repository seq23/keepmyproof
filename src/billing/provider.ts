// Plus is one lifetime purchase; there is no subscription (her ruling 29 Nov 2026: "it was supposed to be a free
// option and a lifetime option"). A yearly or launch package left in a RevenueCat offering is never shown or sold.
export type Plan = 'lifetime';
export interface Entitlement { plus: boolean }
export interface Product { id: string; plan: Plan; price: string; amount: number; currency: string }
export interface PurchasesProvider {
  readonly mode: 'mock' | 'sandbox';
  products(): Promise<Product[]>;
  entitlement(): Promise<Entitlement>;
  purchase(id: string): Promise<Entitlement>;
  restore(): Promise<Entitlement>;
  /** RevenueCat's anonymous app user ID ($RCAnonymousID:…), or null where there is no store (mock, web preview). */
  appUserId(): Promise<string | null>;
  /** Plus as RevenueCat says right now, skipping the SDK's cached answer (after a review-code grant). */
  refresh(): Promise<Entitlement>;
  /** One grey line about the phone's store, read after a cancelled or failed Buy/Restore: which StoreKit, whether the
   *  phone may pay (Screen Time / restrictions) and the App Store country (none = not signed in to Media & Purchases).
   *  '' where there is no store. */
  storeCheck(): Promise<string>;
}
export const free: Entitlement = { plus: false };
export class MockPurchases implements PurchasesProvider {
  readonly mode = 'mock';
  async products(): Promise<Product[]> { return [{ id: 'preview-lifetime', plan: 'lifetime', price: '$39.99', amount: 39.99, currency: 'USD' }]; }
  async entitlement() { return { ...free }; }
  async purchase(_id: string): Promise<Entitlement> { throw Error('REVENUECAT_KEY_MISSING'); }
  async restore() { return { ...free }; }
  async appUserId(): Promise<string | null> { return null; }
  async refresh() { return { ...free }; }
  async storeCheck() { return ''; }
}

/** StoreKit on iOS. Build 13 (29 Nov 2026) tried StoreKit 1 after builds 9, 11 and 12 came back "PURCHASE_CANCELLED" with
 *  no Apple sheet. Then her iPhone failed Buy the same way in a second app (ApprovalPrep) on both StoreKit 1
 *  ("SKErrorDomain 0") and StoreKit 2 ("cancelled"), with Apple's status clean and both products ready: the cause is the
 *  Apple account on that phone, not the app. StoreKit 1 also needs an App-Specific Shared Secret in RevenueCat, which
 *  this app does not have, so build 14 goes back to StoreKit 2 (uses the In-App Purchase key RevenueCat holds).
 *  Set explicitly so an SDK default change can never move it. Android ignores the setting. */
export const IOS_STOREKIT = 'STOREKIT_2' as const;
export function purchasesConfig(os: string, apiKey: string) {
  return { apiKey, diagnosticsEnabled: false, automaticDeviceIdentifierCollectionEnabled: false,
    ...(os === 'ios' ? { storeKitVersion: IOS_STOREKIT } : {}) };
}
/** "StoreKit 2 · can pay yes · App Store USA": no account, name or ID, only the store's country. */
export function storeCheckLine(os: string, canPay: boolean | null, country: string | null): string {
  const store = os === 'ios' ? 'StoreKit 2' : 'Play';
  const pay = canPay === null ? 'can pay unknown' : canPay ? 'can pay yes' : 'can pay NO';
  const where = `${os === 'ios' ? 'App Store' : 'Play'} ${country && /^[A-Z]{2,3}$/.test(country) ? country : 'none'}`;
  return [store, pay, where].join(' · ');
}
/** The grey line plus the store check, when there is a raw error to show at all. */
export function withStoreCheck(detail: string, check: string): string {
  return detail && check ? `${detail} · ${check}` : detail;
}

/** What a Buy tap ended as, so every outcome is said on screen (build 9 on TestFlight: after the Apple sign-in the
 *  store answered "cancelled" and the screen said nothing). RevenueCat error codes: 1 cancelled, 6 already owned,
 *  20 payment pending (react-native-purchases PURCHASES_ERROR_CODE). On iOS the native bridge rejects with
 *  code = the RevenueCat code and puts readableErrorCode, underlyingErrorMessage and userCancelled in `userInfo`
 *  (RNPurchases.m rejectPromiseWithBlock); Android puts them on the error itself. Both are read.
 *  `detail` is the raw store answer, shown in grey under the button when a buy is cancelled or fails (build 11:
 *  no Apple sheet, instant "cancelled", nothing else to go on). It holds error codes and the store's message only. */
export type BuyResult = 'plus' | 'notPlus' | 'cancelled' | 'pending' | 'owned' | 'mock' | 'failed';
const field = (e: Record<string, unknown>, info: Record<string, unknown>, k: string) => {
  const v = info[k] ?? e[k]; return typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
};
/** "code 1 · PURCHASE_CANCELLED · <message> · store SKErrorDomain 2: <message> · (domain) · keys …", one line, at most 400 characters. */
export function rawStoreError(error: unknown): string {
  if (error === undefined || error === null) return 'no error object';
  const e = (typeof error === 'object' ? error : { message: String(error) }) as Record<string, unknown>;
  const info = (e.userInfo && typeof e.userInfo === 'object' ? e.userInfo : {}) as Record<string, unknown>;
  const code = field(e, info, 'code'), readable = field(e, info, 'readableErrorCode') || field(e, info, 'readable_error_code');
  const under = field(e, info, 'underlyingErrorMessage'), message = field(e, info, 'message');
  const domain = typeof e.domain === 'string' ? e.domain : '';
  // purchases-hybrid-common ErrorContainer: the first non-RevenueCat underlying error (SKErrorDomain, AMSErrorDomain…).
  const se = (info.storeError && typeof info.storeError === 'object' ? info.storeError : {}) as Record<string, unknown>;
  const store = se.domain || se.code !== undefined ? `store ${[se.domain, se.code].filter(v => v !== undefined && v !== '').join(' ')}${typeof se.message === 'string' && se.message ? `: ${se.message}` : ''}` : '';
  // The names of what the native error carried (never the values), so a missing field is visible too.
  const keys = Object.keys(info).filter(k => k !== 'readable_error_code').sort();
  const parts = [code && `code ${code}`, readable, under || message, store, domain && `(${domain})`, keys.length ? `keys ${keys.join(',')}` : ''].filter(Boolean);
  const line = (parts.length ? parts.join(' · ') : 'no code or message').replace(/\s+/g, ' ');
  return line.length > 400 ? `${line.slice(0, 399)}…` : line;
}
export function buyResult(outcome: { ent: Entitlement } | { error: unknown }): { result: BuyResult; code: string; detail: string } {
  if ('ent' in outcome) return { result: outcome.ent.plus ? 'plus' : 'notPlus', code: '', detail: '' };
  const e = (outcome.error ?? {}) as { code?: unknown; userCancelled?: unknown; message?: unknown; userInfo?: { userCancelled?: unknown } | null };
  const code = e.code === undefined || e.code === null ? String(e.message ?? 'unknown') : String(e.code);
  const detail = rawStoreError(outcome.error);
  if (e.message === 'REVENUECAT_KEY_MISSING') return { result: 'mock', code, detail: '' };
  if (e.userCancelled === true || e.userInfo?.userCancelled === true || code === '1') return { result: 'cancelled', code, detail };
  if (code === '20') return { result: 'pending', code, detail: '' };
  if (code === '6') return { result: 'owned', code, detail: '' };
  return { result: 'failed', code, detail };
}

/** Prices compared in cents: StoreKit's Decimal reaches JS as a double (19.99 can arrive as 19.990000000000002). */
const cents = (amount: number) => Math.round(amount * 100);
export function approvedListPrice(product: Product): boolean {
  return Number.isFinite(product.amount) && product.amount > 0 &&
    (product.currency !== 'USD' || cents(product.amount) === 3999);
}

// The one store product, by id (App Store, Google Play and the RevenueCat Test Store).
export const PRODUCT_IDS = { lifetime: ['kmp_plus_lifetime', 'lifetime'] } as const;
/** The parts of a RevenueCat package this app reads (react-native-purchases PurchasesPackage). */
export interface StorePackage {
  identifier: string; packageType?: string;
  product: { identifier: string; price: number; priceString: string; currencyCode: string; subscriptionPeriod?: string | null; productCategory?: string | null };
}
export interface StoreOffering<P extends StorePackage = StorePackage> { identifier: string; metadata?: Record<string, unknown> | null; availablePackages: P[] }
export interface StoreOfferings<P extends StorePackage = StorePackage> { current: StoreOffering<P> | null; all: Record<string, StoreOffering<P>> }
const baseId = (id: string) => id.split(':')[0];
/** Whether a package sells the lifetime product: by product id first, so a custom package identifier still works;
 *  then by RevenueCat's LIFETIME package type. Anything with a term (a subscription) is never lifetime. */
export function planOf(pkg: StorePackage): Plan | null {
  if (pkg.product.subscriptionPeriod || pkg.product.productCategory === 'SUBSCRIPTION') return null;
  if ((PRODUCT_IDS.lifetime as readonly string[]).includes(baseId(pkg.product.identifier))) return 'lifetime';
  return pkg.packageType === 'LIFETIME' ? 'lifetime' : null;
}
/** The lifetime product from RevenueCat's list offering ("default", else the current one), with the package that
 *  buys it. Shows the store's own priceString. Throws STORE_PRODUCTS_MISSING when it is not there. */
export function storeProducts<P extends StorePackage>(offerings: StoreOfferings<P>, listId = 'default'): { products: Product[]; packages: Map<string, P> } {
  const list = offerings.all[listId] ?? offerings.current;
  const pkg = list?.availablePackages.find(p => planOf(p) === 'lifetime');
  const product: Product | null = pkg ? { id: pkg.product.identifier, plan: 'lifetime', price: pkg.product.priceString, amount: pkg.product.price, currency: pkg.product.currencyCode } : null;
  if (!pkg || !product || !approvedListPrice(product)) throw Error('STORE_PRODUCTS_MISSING');
  return { products: [product], packages: new Map([[pkg.product.identifier, pkg]]) };
}

// Accepted keys: RevenueCat Test Store (test_) in any build, and the platform's own store key
// (appl_ on iOS, goog_ on Android). Anything else falls back to the mock, which cannot sell.
// A production build without a store key is refused by scripts/release-gate.mjs (REVENUECAT_KEY_MISSING).
export function acceptedKey(os: string, key: string | undefined): boolean {
  return !!key && (key.startsWith('test_') || (os === 'ios' && key.startsWith('appl_')) || (os === 'android' && key.startsWith('goog_')));
}

/** The technical line (codes, can pay, storefront) sits behind a small "Details ›" tap, hidden until tapped: the friendly
 *  sentence is what a customer (or App Review) reads first. */
export function storeDetail(detail: string | undefined, open: boolean): { link: boolean; text: string } {
  const d = (detail ?? '').trim();
  return { link: !!d && !open, text: d && open ? d : '' };
}
