// THE iPAD WALK (App Review tests on an iPad Air 11-inch): one short walk of the main screens and the purchase screen,
// on an iPad Simulator, before a store build (.github/workflows/ios-store-build.yml). The every-change gate is the
// iPhone one (../checks.ts); this borrows its vault and its taps. Each screen must be read off the picture as well as
// off the screen tree, so a screen that draws nothing fails, and so does a finger that lands beside a button.
import { copy } from '../../../src/strings';
import { adapt, goTab, newVault, onScreen, openFolder, screenWords, type Ctx } from '../checks';
import { AppFail } from '../sim';
import type { Check } from '@seq23/device-gate';

const t = copy('en');
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
/** The screen is up and `reads` is in its picture. */
function screen(c: Ctx, name: string, up: string, reads: string) {
  c.ui.waitFor(els => onScreen(els, up), 20_000, `the ${up} screen`);
  const words = screenWords(c, `ipad-${name}`).map(w => w.text);
  if (!flat(words.join(' ')).includes(flat(reads))) throw new AppFail(`ipad-${name}: "${reads}" is not in the picture (it reads: ${words.join(' | ').slice(0, 300)})`);
}

export const CHECKS: Record<string, Check> = {
  // At least 5 finger actions: unlock, a folder, the Backup tab, the Settings tab and Get Plus.
  'ipad-walk': adapt(c => {
    newVault(c);
    screen(c, 'home', 'home', t('addPhotos'));
    openFolder(c, c.cur.m.folder);
    screen(c, 'folder', 'folder', c.ui.text('kmp-heading') ?? 'a folder heading');
    goTab(c, 'backup');
    screen(c, 'backup', 'backup', t('backup'));
    goTab(c, 'settings');
    screen(c, 'settings', 'settings', t('settings'));
    c.ui.tap('kmp-getPlus');
    screen(c, 'plus', 'plus', 'KeepMyProof Plus');
    const restore = t('restorePurchases').replace(/\s*›$/, '');
    try { c.ui.showText([restore]); } catch (e) { throw new AppFail(`the purchase screen has no ${restore} a finger can reach (${(e as Error).message})`); }
    screen(c, 'plus-restore', 'plus', restore);
    return 'Home, a folder, Backup, Settings and the Plus purchase screen drawn and reachable on the iPad';
  }, 5),
};
