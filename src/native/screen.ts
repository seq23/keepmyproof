// iOS (and the web, where it does nothing): the app switcher shows a blurred cover instead of the papers.
// Screenshots and screen recording keep working on iOS: App Review records the app everyone gets (Apple 5.6,
// 23 Nov 2026). Android gets its own file, screen.android.ts.
import { Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';

export function guardScreen(): Promise<void> {
  return Platform.OS === 'ios' ? ScreenCapture.enableAppSwitcherProtectionAsync(1) : Promise.resolve();
}

/** Buy and Restore on iOS: the cover is off while Apple's purchase sheet is up, then back on. The sheet makes the app
 *  inactive, which is exactly when the cover adds a blur view on top of the app's key window (expo-screen-capture
 *  appWillResignActive); build 11 showed no sheet and an instant "cancelled". Only the Plus screen is open then, never
 *  papers, and leaving the app still locks the vault (app/index.tsx AppState 'background'). */
export async function withoutSwitcherCover<T>(job: () => Promise<T>): Promise<T> {
  if (Platform.OS !== 'ios') return job();
  await ScreenCapture.disableAppSwitcherProtectionAsync().catch(() => {});
  try { return await job(); }
  finally { await ScreenCapture.enableAppSwitcherProtectionAsync(1).catch(() => {}); }
}
