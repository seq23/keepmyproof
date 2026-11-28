/** The app's state as React Native's AppState reports it. */
export type AppStateLike = {
  currentState: string | null | undefined;
  addEventListener(type: 'change', listener: (state: string) => void): { remove(): void };
};

/**
 * Opens an unlocked vault only while the app is on screen. Face ID leaves the app "inactive" for about a second while
 * its sheet closes (gate run 46197309987: the face matched at 22:58:57.41, the new passcode was saved at 22:58:57.54
 * and the app became active at 22:58:58.65), so an inactive app waits for active; only an app that went to the
 * background (or a gone screen) locks the vault unshown.
 */
export function whenActive(appState: AppStateLike, alive: () => boolean, open: () => void, lock: () => void) {
  if (!alive() || appState.currentState === 'background') { lock(); return; }
  if (appState.currentState === 'active') { open(); return; }
  const sub = appState.addEventListener('change', state => {
    if (state === 'active') { sub.remove(); if (alive()) open(); else lock(); }
    else if (state === 'background') { sub.remove(); lock(); }
  });
}
