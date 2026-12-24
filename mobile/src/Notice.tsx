import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, FONT } from './theme';

/** a full-screen message with one way forward, for the rare cases where the course cannot be shown */
export function Notice({ title, text, action, onAction }: { title: string; text: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.wrap}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.text}>{text}</Text>
      {action && (
        <Pressable accessibilityRole="button" onPress={onAction} style={({ pressed }) => [styles.btn, pressed && styles.pressed]}>
          <Text style={styles.btnText}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, backgroundColor: C.space, justifyContent: 'center', padding: 28, gap: 16 },
  title: { color: C.ink, fontSize: 26, fontWeight: '600' },
  text: { color: C.ink2, fontSize: 16, lineHeight: 24, maxWidth: 520 },
  btn: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 6, backgroundColor: C.cali, marginTop: 8 },
  pressed: { opacity: 0.8 },
  btnText: { color: C.space, fontFamily: FONT, fontSize: 16 },
});
