import { useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { AppTab } from '../../src/lib/nativeMessages';
import { C, FONT } from './theme';

/** the same five sections and drawings as the website's tab bar */
const TABS: { id: AppTab; label: string; name: string; icon: ReactNode }[] = [
  { id: 'cali', label: 'Cali', name: 'Calisthenics', icon: <><Circle cx="12" cy="4.5" r="2" /><Path d="M12 7v7m0 0-4 6m4-6 4 6M5 9.5h14" /></> },
  { id: 'gym', label: 'Gym', name: 'Gymnastics', icon: <><Circle cx="16.5" cy="5.5" r="2" /><Path d="M5 19c2-6 6-10 12-10M9 13l-3-3m7 9 2-6" /></> },
  { id: 'train', label: 'Train', name: 'Train', icon: <><Circle cx="12" cy="13" r="7.5" /><Path d="M12 9v4l2.5 2.5M10 2.5h4" /></> },
  { id: 'test', label: 'Test', name: 'Level test', icon: <Path d="M4 20V10m5.3 10V4m5.4 16v-7M20 20V7" /> },
  { id: 'profile', label: 'Profile', name: 'Profile', icon: <><Circle cx="12" cy="8" r="3.5" /><Path d="M4.5 20c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" /></> },
];

function Item({ tab, active, rail, onPress }: { tab: (typeof TABS)[number]; active: boolean; rail: boolean; onPress: () => void }) {
  const [press] = useState(() => new Animated.Value(0));
  const to = (v: number) => Animated.timing(press, { toValue: v, duration: v ? 90 : 180, useNativeDriver: true }).start();
  const glow = tab.id === 'gym' ? C.gym : C.cali;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={tab.name}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onPressIn={() => to(1)}
      onPressOut={() => to(0)}
      style={rail ? styles.railItem : styles.barItem}
    >
      {active && <View style={[rail ? styles.railMark : styles.barMark, { backgroundColor: glow, boxShadow: `0 0 10px ${glow}` }]} />}
      <Animated.View style={[styles.inner, { transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) }] }]}>
        <Svg width={23} height={23} viewBox="0 0 24 24" fill="none" stroke={active ? glow : C.ink3} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          {tab.icon}
        </Svg>
        <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={[styles.label, active && styles.labelOn]}>
          {tab.label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

interface Props {
  tab: AppTab | null;
  onTab: (t: AppTab) => void;
}

/** phones, and tablets held upright */
export function TabBar({ tab, onTab, bottom }: Props & { bottom: number }) {
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { paddingBottom: bottom }]}>
      {TABS.map((t) => (
        <Item key={t.id} tab={t} active={t.id === tab} rail={false} onPress={() => onTab(t.id)} />
      ))}
    </View>
  );
}

/** wide screens and phones on their side, where height is short */
export function Rail({ tab, onTab, onHome, top }: Props & { onHome: () => void; top: number }) {
  return (
    <View style={[styles.rail, { paddingTop: top }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Calym home" onPress={onHome} style={styles.home}>
        <Svg width={34} height={34} viewBox="-1 -1 34 34" fill="none">
          <Circle cx="16" cy="16" r="12.5" stroke={C.line} strokeWidth={1.4} />
          <Circle cx="16" cy="16" r="4" fill={tab === 'gym' ? C.gym : C.cali} />
          <Circle cx="25.2" cy="7.6" r="2.6" fill={C.ready} />
        </Svg>
      </Pressable>
      <View accessibilityRole="tablist" style={styles.railItems}>
        {TABS.map((t) => (
          <Item key={t.id} tab={t} active={t.id === tab} rail onPress={() => onTab(t.id)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.bar, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  barItem: { flex: 1, height: 60, alignItems: 'center', justifyContent: 'center' },
  barMark: { position: 'absolute', top: -1, width: 26, height: 2, borderRadius: 1 },
  rail: { width: 80, backgroundColor: C.bar, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: C.line },
  home: { height: 60, alignItems: 'center', justifyContent: 'center' },
  railItems: { flex: 1, justifyContent: 'center' },
  railItem: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 48, maxHeight: 76, alignItems: 'center', justifyContent: 'center' },
  railMark: { position: 'absolute', left: -1, width: 2, height: 26, borderRadius: 1 },
  inner: { alignItems: 'center', gap: 3 },
  label: { fontFamily: FONT, fontSize: 11.5, color: C.ink3 },
  labelOn: { color: C.ink },
});
