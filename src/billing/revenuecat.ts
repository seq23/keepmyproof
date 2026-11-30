import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesConfiguration, type PurchasesPackage } from 'react-native-purchases';
import { MockPurchases, acceptedKey, purchasesConfig, storeCheckLine, storeProducts, type Product, type Entitlement, type PurchasesProvider } from './provider';
// The device gate's seam (src/gate.ts): only the gate build bundles it; in every other build this folds to null.
const gate: typeof import('../gate') | null = process.env.EXPO_PUBLIC_KMP_GATE === '1' ? require('../gate') : null;
const entitlement = (info: CustomerInfo): Entitlement => ({ plus: !!info.entitlements.active.plus });
const LIST_OFFERING = 'default';
class RevenueCat implements PurchasesProvider {
  readonly mode = 'sandbox';
  private packages = new Map<string, PurchasesPackage>();
  // iOS uses StoreKit 2, set explicitly (provider.ts purchasesConfig: why).
  constructor(key: string) { Purchases.configure(purchasesConfig(Platform.OS, key) as PurchasesConfiguration); }
  async products(): Promise<Product[]> {
    // A network or StoreKit error comes out of getOfferings (shown as "Couldn't reach"); offerings that came
    // back without the Plus products throw STORE_PRODUCTS_MISSING from storeProducts.
    const { products, packages } = storeProducts(await Purchases.getOfferings(), LIST_OFFERING);
    this.packages = packages; return products;
  }
  async entitlement() { return entitlement(await Purchases.getCustomerInfo()); }
  async purchase(id: string) {
    const product = (await this.products()).find(p => p.id === id); if (!product) throw Error('STORE_PRODUCTS_MISSING');
    const pkg = this.packages.get(product.id); if (!pkg) throw Error('STORE_PRODUCTS_MISSING');
    return entitlement((await Purchases.purchasePackage(pkg)).customerInfo);
  }
  async restore() { return entitlement(await Purchases.restorePurchases()); }
  async appUserId() { return Purchases.getAppUserID(); }
  async refresh() { await Purchases.invalidateCustomerInfoCache(); return entitlement(await Purchases.getCustomerInfo()); }
  async storeCheck() {
    const [pay, front] = await Promise.all([Purchases.canMakePayments().catch(() => null), Purchases.getStorefront().catch(() => null)]);
    return storeCheckLine(Platform.OS, pay, front?.countryCode ?? null);
  }
}
/** Gate build only, for the store screenshots (scripts/store/shots.ts): Plus as owned, nothing sold or bought. */
class DemoPlus extends MockPurchases {
  async entitlement() { return { plus: true }; }
  async restore() { return { plus: true }; }
  async refresh() { return { plus: true }; }
}
let provider: PurchasesProvider | undefined;
export function purchases(): PurchasesProvider {
  if (provider) return provider;
  if (gate?.demoPlus()) return provider = new DemoPlus();
  const key = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY : process.env.EXPO_PUBLIC_KMP_REVENUECAT_ANDROID_KEY;
  provider = acceptedKey(Platform.OS, key) ? new RevenueCat(key!) : new MockPurchases(); return provider;
}
