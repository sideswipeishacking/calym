import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, Keyboard, Linking, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Asset } from 'expo-asset';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Sharing from 'expo-sharing';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { AppLayout, AppTab, Boot, FromApp, Haptic, ToApp } from '../../src/lib/nativeMessages';
import { Rail, TabBar } from './Bars';
import { Notice } from './Notice';
import { lastPlace, readAll, save, savePlace } from './storage';
import { C } from './theme';
import { UpdateBar } from './updates';

void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ fade: true, duration: 260 });

/** the course screens, built from the website's source by `npm run build:app` in the project root */
const PAGE = require('../assets/web/calym.html') as number;
/** a secure, local address: nothing is ever requested from it */
const ORIGIN = 'https://localhost/';
const WEBVIEW_APP = 'com.google.android.webview';
const MAX_IMPORT = 5_000_000;
const AWAKE = 'workout';
/** home and the two maps: routines, tests, forms and skill panels live on other addresses */
const CALM = new Set(['/', '/cali', '/gym']);

const os = Platform.OS === 'ios' ? 'ios' : 'android';

async function loadPage() {
  const asset = Asset.fromModule(PAGE);
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('the course file is missing');
  return new File(asset.localUri).text();
}

/** puts the saved progress into the page, so it is there before the first screen is drawn */
function withBoot(page: string, boot: Boot) {
  const json = JSON.stringify(boot).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return page.replace('/*CALYM_BOOT*/', () => `window.__CALYM__=${json};`);
}

const quiet = (p: Promise<unknown>) => void p.catch(() => {});

function buzz(kind: Haptic) {
  if (kind === 'tick') quiet(Haptics.selectionAsync());
  else if (kind === 'cue') quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
  else if (kind === 'switch') quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
  else quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

async function openLink(url: string) {
  if (!/^(https:|mailto:)/i.test(url)) return;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Nothing can open this link', url);
  }
}

async function shareFile(name: string, text: string) {
  try {
    const file = new File(Paths.cache, name.replace(/[^\w.-]/g, '_'));
    if (file.exists) file.delete();
    file.create();
    await file.write(text);
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your progress file' });
    return true;
  } catch {
    return false;
  }
}

/** null when nothing was picked; an empty text when the file cannot be a progress file */
async function pickFile() {
  try {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/*', 'application/octet-stream'], copyToCacheDirectory: true });
    if (r.canceled) return null;
    const file = new File(r.assets[0].uri);
    const text = (file.size ?? 0) > MAX_IMPORT ? '' : await file.text();
    file.delete();
    return text;
  } catch {
    return '';
  }
}

type Phase = 'loading' | 'shown' | 'outdated' | 'failed';

function Course() {
  const web = useRef<WebView<object>>(null);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const rail = width >= 900 || height < 480;
  /** a workout or a skill's motions fill the screen: the bars are away and the page keeps clear of the home bar itself */
  const [full, setFull] = useState(false);
  const bottom = full ? insets.bottom : 0;
  const layout = useMemo<AppLayout>(() => ({ top: insets.top, rail, bottom }), [insets.top, rail, bottom]);
  const layoutNow = useRef(layout);
  layoutNow.current = layout;

  const [page, setPage] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [tab, setTab] = useState<AppTab | null>(null);
  /** goes up each time the page has to be loaded again */
  const [round, setRound] = useState(0);
  const crashes = useRef<number[]>([]);
  const saveFailed = useRef(false);
  /** you are on a page where nothing is started or half filled in, so a restart costs you nothing */
  const [calm, setCalm] = useState(false);

  const send = useCallback((m: FromApp) => {
    web.current?.injectJavaScript(`window.calymReceive&&window.calymReceive(${JSON.stringify(m)});true;`);
  }, []);

  const restart = useCallback(() => {
    setPhase('loading');
    setTab(null);
    setCalm(false);
    setFull(false);
    quiet(deactivateKeepAwake(AWAKE));
    setRound((n) => n + 1);
  }, []);

  useEffect(() => {
    if (page !== null) return;
    let on = true;
    loadPage().then(
      (p) => on && setPage(p),
      () => on && setPhase('failed'),
    );
    return () => {
      on = false;
    };
  }, [page, round]);

  const source = useMemo(() => {
    if (page === null) return null;
    let store: Record<string, string>;
    try {
      store = readAll();
    } catch (e) {
      // never start empty instead: the first change would be saved over the real progress
      console.warn('saved data could not be read', e);
      return null;
    }
    return { html: withBoot(page, { os, store, start: lastPlace(), layout: layoutNow.current }), baseUrl: ORIGIN };
    // `round` loads the page again with what is saved by then
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, round]);

  const unreadable = page !== null && source === null;
  useEffect(() => {
    if (unreadable) setPhase('failed');
  }, [unreadable, round]);

  // a page that never draws gets a message instead of an endless splash screen
  useEffect(() => {
    if (phase !== 'loading' || page === null) return;
    const t = setTimeout(() => setPhase('failed'), 20_000);
    return () => clearTimeout(t);
  }, [phase, page, round]);

  useEffect(() => {
    if (phase !== 'loading') quiet(SplashScreen.hideAsync());
  }, [phase]);

  useEffect(() => {
    if (phase === 'shown') send({ type: 'layout', layout });
  }, [phase, layout, send]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase !== 'shown') return false;
      send({ type: 'back' });
      return true;
    });
    return () => sub.remove();
  }, [phase, send]);

  // the bar makes room for the keyboard
  const [keys, setKeys] = useState(0);
  useEffect(() => {
    if (os !== 'android') return;
    const a = Keyboard.addListener('keyboardDidShow', (e) => setKeys(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardDidHide', () => setKeys(0));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  // the system closed the web view to free memory: load it again where you were, unless it keeps failing
  const crashed = () => {
    const now = Date.now();
    crashes.current = [...crashes.current.filter((t) => now - t < 60_000), now];
    if (crashes.current.length > 3) setPhase('failed');
    else restart();
  };

  const onMessage = (e: WebViewMessageEvent) => {
    let m: ToApp;
    try {
      m = JSON.parse(e.nativeEvent.data) as ToApp;
    } catch {
      return;
    }
    switch (m.type) {
      case 'ready':
        return setPhase('shown');
      case 'outdated':
        return setPhase('outdated');
      case 'error':
        console.warn('course page:', m.text);
        return;
      case 'reload':
        return restart();
      case 'exit':
        return BackHandler.exitApp();
      case 'route':
        setTab(m.tab);
        setCalm(CALM.has(m.path));
        return savePlace(m.path);
      case 'store':
        try {
          save(m.key, m.value);
          saveFailed.current = false;
        } catch {
          if (!saveFailed.current) Alert.alert('Your progress could not be saved', 'Free some storage on this device, then log it again.');
          saveFailed.current = true;
        }
        return;
      case 'haptic':
        return buzz(m.kind);
      case 'awake':
        return quiet(m.on ? activateKeepAwakeAsync(AWAKE) : deactivateKeepAwake(AWAKE));
      case 'full':
        return setFull(m.on);
      case 'open':
        return void openLink(m.url);
      case 'export':
        return void shareFile(m.name, m.text).then((ok) => send({ type: 'exported', ok }));
      case 'import':
        return void pickFile().then((text) => send({ type: 'imported', text }));
    }
  };

  const onTab = (to: AppTab) => {
    buzz('tick');
    setTab(to);
    send({ type: 'tab', tab: to });
  };

  const showBars = phase === 'shown' && !full;
  return (
    <View
      style={[
        styles.root,
        { flexDirection: rail ? 'row' : 'column', paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: keys || (rail && !full ? insets.bottom : 0) },
      ]}
    >
      {rail && showBars ? <Rail tab={tab} onTab={onTab} onHome={() => send({ type: 'home' })} top={insets.top} /> : null}
      <View style={styles.page}>
        {source && (
          <WebView<object>
            key={round}
            ref={web}
            source={source}
            originWhitelist={['*']}
            onMessage={onMessage}
            onShouldStartLoadWithRequest={(r) => r.url === ORIGIN || r.url.startsWith('about:') || r.url.startsWith('data:')}
            onRenderProcessGone={crashed}
            onContentProcessDidTerminate={crashed}
            style={styles.web}
            containerStyle={styles.web}
            webviewDebuggingEnabled={__DEV__ || process.env.EXPO_PUBLIC_WEB_DEBUG === '1'}
            // nothing outside the page: no files, no windows, no mixed content
            allowFileAccess={false}
            setSupportMultipleWindows={false}
            mixedContentMode="never"
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            // move like an app, not like a website
            bounces={false}
            overScrollMode="never"
            decelerationRate={0.998}
            allowsLinkPreview={false}
            automaticallyAdjustContentInsets={false}
            contentInsetAdjustmentBehavior="never"
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
          />
        )}
        <UpdateBar hidden={!showBars || !calm} bottom={rail ? 16 + insets.bottom : 12} />
      </View>
      {!rail && showBars && !keys ? <TabBar tab={tab} onTab={onTab} bottom={insets.bottom} /> : null}

      {phase === 'failed' && (
        <Notice title="Calym could not start" text="Your progress is saved on this device and is not affected. Try again, or close the app and open it once more." action="Try again" onAction={restart} />
      )}
      {phase === 'outdated' &&
        (os === 'android' ? (
          <Notice
            title="One update needed"
            text="Calym uses Android System WebView, and the version on this device is too old. Update it in the Play Store, then open Calym again."
            action="Open the Play Store"
            onAction={() => void Linking.openURL(`market://details?id=${WEBVIEW_APP}`).catch(() => Linking.openURL(`https://play.google.com/store/apps/details?id=${WEBVIEW_APP}`))}
          />
        ) : (
          <Notice title="One update needed" text="Calym needs iOS 16.4 or newer. Update it in Settings, General, Software Update." />
        ))}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style="light" />
      <Course />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.space },
  page: { flex: 1, backgroundColor: C.space, overflow: 'hidden' },
  web: { flex: 1, backgroundColor: C.space },
});
