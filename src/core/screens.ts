// What a screen shows for who is looking (video watch 28 Nov 2026). Pure, so each rule has a test; app/index.tsx
// draws what these say.
import type { StringKey } from '../strings';

/**
 * The Plus page. A member who already has Plus is never asked to pay again (finding 6): no Buy button, no Restore,
 * no "Not now". Anyone without Plus sees the lifetime price, then Restore, then one Terms · Privacy line, then
 * "Not now" last (finding 12). Plus is one lifetime purchase, so there is nothing to manage or cancel.
 */
export function plusPage(plus: boolean) {
  return plus ? { plans: false, restore: false, notNow: false } : { plans: true, restore: true, notNow: true };
}
/** Home's way in to Plus, and the PDF screen's "With Plus you can also…" (findings 1, 6). */
export const upsell = (plus: boolean) => !plus;

/**
 * "Check the saved backup" is one tap: choose the file, then every file in it is checked (walk, 24 Dec 2026: the
 * first tap only chose the file and the screen did not change). Android opens the file chooser as its own screen,
 * which locks the vault; then the chosen file is held, the screen says to tap again after the unlock, and that tap
 * checks it without choosing twice. A file that goes to the check is dropped, so after a failure the next tap can
 * choose another.
 */
export async function savedBackupTap({ held, pick, unlocked, hold, check }: {
  held: string | null; pick: () => Promise<string | null>; unlocked: () => boolean; hold: (data: string | null) => void; check: (data: string) => Promise<void>;
}) {
  const data = held ?? await pick();
  if (data === null) return;
  if (!unlocked()) return hold(data);
  hold(null);
  await check(data);
}

/**
 * Large text (walk, 24 Dec 2026): from the largest ordinary text sizes up, things that sit side by side are stacked,
 * so no word is broken in the middle (a recovery word copied down as two pieces cannot be typed back). iOS xxx-large
 * is 1.35 and Android's "largest" is 1.3 or more.
 */
export const largeText = (fontScale: number) => fontScale >= 1.3;
/**
 * Android 14 and later grow big sizes less than small ones, and React Native scales a text's size and its line height
 * apart. A 16/20 button at the largest text is then too short for its letters, and Android slices the
 * tails off (g, p, y). So once the phone's text is turned up, Android gets no fixed line height and uses the font's own.
 * The iPhone grows both by the same amount, so it keeps the design's line height.
 */
export const lineHeightAt = (height: number, fontScale: number, os: string) => os === 'android' && fontScale > 1 ? undefined : height;
/** A screen heading grows this far: at more, one long word ("KeepMyProof?") is wider than a small phone. */
export const HEADING_MAX_SCALE = 1.6;

/** From this many items the free banner turns amber and counts down (her words 29 Nov 2026: "is there a 1 of 25
 *  counter or something?"). */
export const NEAR_LIMIT = 20;
/**
 * The plan banner on Home and the Plus page, so the plan is never a guess (her words 29 Nov 2026: "there should be
 * something to show that im currently on the free plan … and then when on plus its a green"). Free is light yellow,
 * amber with a countdown from NEAR_LIMIT items, and says the limit is reached at 25; Plus is green. Never red: the
 * free plan is not an error. `count` is the line the device gate reads (kmp-count).
 */
export function planBanner(plus: boolean, n: number, limit: number): { tone: 'ok' | 'gold' | 'amber'; count: StringKey; line: StringKey; left: number } {
  if (plus) return { tone: 'ok', count: 'plusCount', line: 'planPlus', left: 0 };
  const left = Math.max(0, limit - n);
  // A restored vault, or one from before Plus ended, can hold more than the limit: "34 of 25 used" reads as a fault.
  if (left === 0) return { tone: 'amber', count: n > limit ? 'homeOver' : 'homeIntro', line: 'planFull', left };
  if (n >= NEAR_LIMIT) return { tone: 'amber', count: 'homeIntro', line: left === 1 ? 'planNearOne' : 'planNear', left };
  return { tone: 'gold', count: 'homeIntro', line: 'planFree', left };
}
/** Korean only: an invisible word joiner (U+2060) wherever Android would break a line inside a word. Spaces still break. */
export const keepWords = (text: string) => text.replace(/[0-9A-Za-z가-힣)%"'”’」』](?=[가-힣])|[가-힣](?=[0-9A-Za-z])/g, m => m + '\u2060');
/** A button's closing arrow stays on the line of its last word: at large text " ›" used to drop to a line of its own. */
export const keepArrow = (title: string) => title.replace(/ ›$/, '\u00a0›');
/** The Plus button names what you get and what it costs, once the store has said the price ("See Plus" said neither). */
export const plusButton = (price: string | null): { key: StringKey; price: string } => price ? { key: 'getPlus', price } : { key: 'getPlusNoPrice', price: '' };

/** Each folder's own footer. Only the folders about a legal matter mention a lawyer (finding 14): a folder the
 *  person made, and the catch-all Private folder, say it is dated and organized. */
const FOOT: Record<string, StringKey> = { 'va-disability-papers':'vaDisclaimer', 'tenant-repairs-deposit':'tenantFoot', 'home-inventory':'inventoryFoot',
  'divorce-prep':'folderFoot', 'workplace-evidence':'folderFoot', 'executor-papers':'folderFoot', 'iep-binder':'folderFoot' };
export const folderFoot = (id: string): StringKey => FOOT[id] ?? 'ownFoot';

/** The name the Back button uses: the folder's short name, or none (plain "← Back") when even that would wrap on a
 *  320 px screen (finding 14: "← Back to Divorce, custody or co-parenting log" took two lines). */
export const BACK_NAME_MAX = 20;
export const backName = (short: string) => [...short].length <= BACK_NAME_MAX ? short : null;
