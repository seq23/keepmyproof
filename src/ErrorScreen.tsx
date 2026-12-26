// The app-wide error screen. expo-router shows it (the ErrorBoundary exported from app/_layout.tsx) when a
// screen throws, instead of a white screen: one calm line, one way back. It opens nothing in the vault and never
// shows what went wrong (an error's text can quote what was typed).
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { getLocales } from 'expo-localization';
import { copy } from './strings';
import { phoneLang, type Lang } from './core/model';
import * as device from './native/storage';
import { Button, LangContext, P, Theme, usePalette } from './ui';

export function ErrorScreen({ retry }: { retry: () => void }) {
  const palette = usePalette();
  // The phone's language at once, then the one chosen in the app, if it can still be read.
  const [lang, setLang] = useState<Lang>(() => phoneLang(getLocales()[0]));
  useEffect(() => { void device.langChoice.read().then(l => { if (l) setLang(l); }).catch(() => {}); }, []);
  const t = copy(lang);
  return (
    <Theme.Provider value={palette}><LangContext.Provider value={lang}>
      <View style={{ flex: 1, backgroundColor: palette.bg, justifyContent: 'center', padding: 24, gap: 16 }}>
        <P heading id="kmp-crash">{t('crashTitle')}</P>
        <P muted>{t('crashBody')}</P>
        <Button primary id="kmp-crash-retry" title={t('retry')} onPress={retry} />
      </View>
    </LangContext.Provider></Theme.Provider>
  );
}
