import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Updates from 'expo-updates';
import { C, FONT } from './theme';

const AGAIN = 30 * 60_000;
const quiet = (p: Promise<unknown>) => void p.catch(() => {});

async function lookForUpdate() {
  if ((await Updates.checkForUpdateAsync()).isAvailable) await Updates.fetchUpdateAsync();
}

/**
 * True once a newer version is on the device. Starting the app looks for one by itself; this also looks when
 * you come back after a while, because the app can stay open for days.
 */
function useNewVersion() {
  const { isUpdatePending } = Updates.useUpdates();
  const last = useRef(0);
  useEffect(() => {
    if (!Updates.isEnabled) return;
    last.current = Date.now();
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || Date.now() - last.current < AGAIN) return;
      last.current = Date.now();
      quiet(lookForUpdate());
    });
    return () => sub.remove();
  }, []);
  return isUpdatePending;
}

/** offers the new version; without an answer it is used the next time the app starts */
export function UpdateBar({ hidden, bottom }: { hidden: boolean; bottom: number }) {
  const ready = useNewVersion();
  const [later, setLater] = useState(false);
  if (!ready || later || hidden) return null;
  const restart = () => quiet(Updates.reloadAsync({ reloadScreenOptions: { backgroundColor: C.space, fade: true, spinner: { enabled: true, color: C.cali } } }));
  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom }]}>
      <View accessibilityLiveRegion="polite" style={styles.bar}>
        <Text style={styles.text}>A new version is ready</Text>
        <Pressable accessibilityRole="button" hitSlop={6} onPress={() => setLater(true)} style={({ pressed }) => [styles.btn, pressed && styles.pressed]}>
          <Text style={styles.later}>Later</Text>
        </Pressable>
        <Pressable accessibilityRole="button" hitSlop={6} onPress={restart} style={({ pressed }) => [styles.btn, styles.main, pressed && styles.pressed]}>
          <Text style={styles.now}>Restart</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  bar: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    paddingLeft: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.bar,
  },
  text: { flex: 1, color: C.ink, fontFamily: FONT, fontSize: 15 },
  btn: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 6 },
  main: { backgroundColor: C.cali },
  pressed: { opacity: 0.75 },
  later: { color: C.ink2, fontFamily: FONT, fontSize: 15 },
  now: { color: C.space, fontFamily: FONT, fontSize: 15 },
});
