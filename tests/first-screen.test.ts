// Walk of 22 Dec 2026: the home page showed no price, no free limit and no button until 1,177 px on a phone,
// /vault never said the price, and iPhone pages sold an app iPhone owners cannot get without saying so up top.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderAll } from '../site/build.mjs';
import { SITE } from '../site/config.mjs';

const PLAY = 'https://play.google.com/store/apps/details?id=com.keepmyproof.app';
const APPLE = 'https://apps.apple.com/app/id0000000000';
const withStores = <T>(appStore: string | null, fn: () => T): T => {
  const saved = { ...SITE.stores };
  try { (SITE.stores as any).appStore = appStore; (SITE.stores as any).googlePlay = PLAY; return fn(); } finally { Object.assign(SITE.stores, saved); }
};
const OFFER: Record<string, string> = {
  'index.html': `Free for ${SITE.freeItems} items, then $${SITE.prices.lifetimeUSD} once`,
  'vault.html': `Free for ${SITE.freeItems} items, then $${SITE.prices.lifetimeUSD} once`,
  'es/index.html': `Gratis hasta ${SITE.freeItems} documentos, luego $${SITE.prices.lifetimeUSD} una sola vez`,
  'es/boveda.html': `Gratis hasta ${SITE.freeItems} documentos, luego $${SITE.prices.lifetimeUSD} una sola vez`,
  'zh/vault.html': `前 ${SITE.freeItems} 项免费，之后一次性支付 $${SITE.prices.lifetimeUSD}`,
  'ko/vault.html': `${SITE.freeItems}개 항목까지 무료, 이후 $${SITE.prices.lifetimeUSD} 한 번 결제`,
};
// [file, language, the day the page last changed when it is not 22 Dec]
const IPHONE: [string, string, string?][] = [
  ['guides/hide-documents-on-iphone.html', 'en'], ['guides/hide-screenshots-on-iphone.html', 'en'], ['hide-photos-on-iphone.html', 'en'],
  ['es/guias/ocultar-documentos-en-iphone.html', 'es'], ['es/guias/ocultar-capturas-en-iphone.html', 'es'], ['es/ocultar-fotos-en-iphone.html', 'es'],
  ['zh/hide-photos-on-iphone.html', 'zh'], ['ko/hide-photos-on-iphone.html', 'ko'],
  // The zh and ko vault app pages still describe what the app does on an iPhone, so they say it is not out.
  ['zh/private-photo-vault-app.html', 'zh', '2026-12-23'], ['ko/private-photo-vault-app.html', 'ko', '2026-12-23'],
];
const NOT_OUT: Record<string, string> = {
  en: 'The KeepMyProof iPhone app is not on the App Store yet. The Android app is on Google Play now.',
  es: 'La app KeepMyProof para iPhone todavía no está en el App Store. La app para Android ya está en Google Play.',
  zh: 'KeepMyProof 的 iPhone 版尚未在 App Store 上架。Android 版现已在 Google Play 上架。',
  ko: 'KeepMyProof iPhone 앱은 아직 App Store에 없습니다. Android 앱은 지금 Google Play에 있습니다.',
};

test('home and vault: the free limit, the price and the Google Play button come straight under the headline', () => {
  const { files, pages } = withStores(null, () => renderAll());
  for (const [f, offer] of Object.entries(OFFER)) {
    const after = files[f].split('</h1>')[1];
    // Nothing but the price line and the button block sits between the headline and the button, so it is on a phone's first screen.
    assert.ok(after.startsWith(`<p class="offer"><strong>${offer}</strong></p><p class="lbl">`), `${f}: price line under the headline`);
    assert.ok(after.slice(0, 500).includes(`<a class="btn primary" href="${PLAY}&amp;referrer=`), `${f}: the Play button next`);
    assert.equal((files[f].match(/class="btn primary"/g) ?? []).length, 1, `${f}: one main button`);
  }
  // A changed page tells search engines so.
  for (const [path, day] of [['/', '2026-12-23'], ['/es/', '2026-12-22'], ['/vault', '2026-12-23']]) assert.equal(pages.find((p) => p.path === path)!.updated, day, path);
  // The Spanish store line, now on the first screen, is Spanish.
  assert.ok(files['es/index.html'].includes('Llegará muy pronto al App Store (iPhone).'));
});

test('iPhone pages say first that our iPhone app is not out, and stop saying it the day it is', () => {
  const { files, pages } = withStores(null, () => renderAll());
  for (const [f, l, day = '2026-12-22'] of IPHONE) {
    assert.ok(files[f].split('</h1>')[1].startsWith(`<p class="box" data-iphone-app>${NOT_OUT[l]}</p>`), `${f}: the notice is first`);
    assert.equal(pages.find((p) => p.file === f)!.updated, day, `${f}: lastmod`);
  }
  // Exactly these pages carry it: an iPhone page added in a new language is listed here or this goes red.
  assert.deepEqual(Object.keys(files).filter((f) => files[f].includes('data-iphone-app')).sort(), IPHONE.map(([f]) => f).sort());
  const live = withStores(APPLE, () => renderAll().files);
  for (const [f] of IPHONE) assert.doesNotMatch(live[f], /data-iphone-app|not on the App Store|no está en el App Store/, `${f}: gone once the app is out`);
});
