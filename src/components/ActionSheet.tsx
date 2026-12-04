import React, { useEffect, useRef, useState } from 'react';
import { Animated, DeviceEventEmitter, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE } from '../anim';
import { Icon, type IconName } from '../icons';
import { haptic } from '../system';
import { colors, veil } from '../theme';
import { Focusable } from '../ui';

export interface SheetAction {
  icon: IconName;
  label: string;
  detail?: string;
  active?: boolean;
  danger?: boolean;
  onPress: () => void;
}
export interface SheetSpec {
  title?: string;
  subtitle?: string;
  /** Au-dessus des actions (affiche et titre d'un film, par exemple). */
  header?: React.ReactNode;
  actions: SheetAction[];
}

const EVENT = 'clap:sheet';

/** Ouvre la feuille d'actions qui monte du bas de l'écran (téléphone et tablette). */
export function showSheet(spec: SheetSpec) {
  haptic('long');
  DeviceEventEmitter.emit(EVENT, spec);
}

/**
 * La feuille elle-même, posée une fois au-dessus de toute l'appli : fond qui s'assombrit, panneau qui glisse,
 * une action touchée referme la feuille puis s'exécute.
 */
export function SheetHost() {
  const [spec, setSpec] = useState<SheetSpec | null>(null);
  const [open, setOpen] = useState(false);
  const t = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(EVENT, (s: SheetSpec) => { setSpec(s); setOpen(true); });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!open) return;
    t.setValue(0);
    Animated.spring(t, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 3 }).start();
  }, [open, spec, t]);

  const close = (then?: () => void) => {
    Animated.timing(t, { toValue: 0, duration: 200, easing: EASE, useNativeDriver: true }).start(() => {
      setOpen(false);
      setSpec(null);
      then?.();
    });
  };

  if (!spec) return null;
  const wide = width >= 600;
  return (
    <Modal visible={open} transparent animationType="none" statusBarTranslucent onRequestClose={() => close()}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: t }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityLabel="Fermer" />
      </Animated.View>
      <View style={[styles.place, wide && styles.placeWide]} pointerEvents="box-none">
        <Animated.View style={[styles.sheet, wide && styles.sheetWide, { paddingBottom: insets.bottom + 12, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }] }]}>
          <View style={styles.grip} />
          {spec.header}
          {(!!spec.title || !!spec.subtitle) && (
            <View style={styles.head}>
              {!!spec.title && <Text style={styles.title} numberOfLines={2}>{spec.title}</Text>}
              {!!spec.subtitle && <Text style={styles.subtitle} numberOfLines={2}>{spec.subtitle}</Text>}
            </View>
          )}
          <ScrollView bounces={false} style={{ maxHeight: 420 }}>
            {spec.actions.map((a, i) => (
              <Focusable key={`${a.label}-${i}`} onPress={() => close(a.onPress)} style={styles.row} scale={1} pressScale={0.98} accessibilityLabel={a.label} accessibilityState={{ selected: !!a.active }}>
                <View style={[styles.icon, a.active && styles.iconOn]}>
                  <Icon name={a.icon} size={20} color={a.danger ? colors.error : a.active ? colors.clap400 : colors.white} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, a.danger && { color: colors.error }]}>{a.label}</Text>
                  {!!a.detail && <Text style={styles.detail} numberOfLines={1}>{a.detail}</Text>}
                </View>
                {a.active && <Icon name="check" size={18} color={colors.clap400} strokeWidth={2.6} />}
              </Focusable>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.55)' },
  place: { flex: 1, justifyContent: 'flex-end' },
  placeWide: { alignItems: 'center' },
  sheet: {
    backgroundColor: colors.ink900, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 12, paddingTop: 8,
    borderWidth: StyleSheet.hairlineWidth, borderColor: veil(0.12),
  },
  sheetWide: { width: 520, marginBottom: 24, borderRadius: 26 },
  grip: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: veil(0.22), marginBottom: 10 },
  head: { paddingHorizontal: 8, paddingBottom: 8 },
  title: { color: colors.white, fontSize: 18, fontWeight: '800' },
  subtitle: { color: colors.ink300, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 8, paddingVertical: 10, borderRadius: 14, borderWidth: 0 },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.ink800, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: 'rgba(255,106,77,0.16)' },
  label: { color: colors.white, fontSize: 16, fontWeight: '600' },
  detail: { color: colors.ink500, fontSize: 12, marginTop: 1 },
});
