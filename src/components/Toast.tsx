import React, { useCallback, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { EASE, useToastSink } from '../anim';
import { Icon, type IconName } from '../icons';
import { colors, isLight, veil } from '../theme';
import { isTV } from '../ui';

/** Affiche les confirmations envoyées par `toast()` : glisse depuis le bas, reste 2 secondes, repart. */
export function ToastHost({ bottom }: { bottom: number }) {
  const [msg, setMsg] = useState<{ text: string; icon?: string; id: number } | null>(null);
  const t = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const show = useCallback((m: { text: string; icon?: string; id: number }) => {
    setMsg(m);
    clearTimeout(timer.current);
    t.setValue(0);
    Animated.spring(t, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 9 }).start();
    timer.current = setTimeout(() => {
      Animated.timing(t, { toValue: 0, duration: 220, easing: EASE, useNativeDriver: true }).start(() => setMsg(null));
    }, 2200);
  }, [t]);
  useToastSink(show);
  if (!msg) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.toast, isTV ? { top: 40, alignSelf: 'center' } : { bottom }, {
        opacity: t,
        transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [isTV ? -24 : 24, 0] }) }, { scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
      }]}
    >
      {!!msg.icon && <Icon name={msg.icon as IconName} size={18} color={colors.clap400} strokeWidth={2.4} />}
      <Text style={styles.text} numberOfLines={2}>{msg.text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 420,
    paddingHorizontal: 18, paddingVertical: 12, borderRadius: 999, backgroundColor: colors.ink800,
    borderWidth: StyleSheet.hairlineWidth, borderColor: veil(0.14),
    shadowColor: '#000', shadowOpacity: isLight() ? 0.16 : 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 12,
  },
  text: { color: colors.white, fontSize: isTV ? 18 : 14, fontWeight: '700' },
});
