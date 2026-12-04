import React, { useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE } from '../anim';
import type { IconName } from '../icons';
import { useNav } from '../nav';
import { colors, veil } from '../theme';
import { Button, Focusable, IconButton, isTV } from '../ui';
import { PAD } from '../layout';
import { TVField, TVOverlay } from './TVInput';
import { tr } from '../i18n';

/** En-tête d'un écran secondaire : retour, titre, actions à droite. */
export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: (isTV ? 32 : insets.top) + 8 }]}>
      {!isTV && <IconButton icon="back" label={tr('Retour')} onPress={nav.pop} background={veil(0.08)} size={42} />}
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

/** Onglets d'un écran (« Calendrier » / « Demandes ») avec un trait qui glisse sous l'onglet actif. */
export function Segmented<T extends string>({ value, options, onChange }: {
  value: T; options: { value: T; label: string; icon?: IconName; count?: number }[]; onChange: (v: T) => void;
}) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const x = useRef(new Animated.Value(index)).current;
  useEffect(() => { Animated.timing(x, { toValue: index, duration: 260, easing: EASE, useNativeDriver: true }).start(); }, [index, x]);
  const cell = width / options.length;
  return (
    <View style={styles.segmented} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 8)}>
      {cell > 0 && <Animated.View style={[styles.segPill, { width: cell, transform: [{ translateX: Animated.multiply(x, cell) }] }]} />}
      {options.map((o) => (
        <Focusable key={o.value} onPress={() => onChange(o.value)} style={styles.seg} scale={1.04} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }}>
          <Text style={[styles.segLabel, o.value === value && { color: colors.white }]}>{o.label}</Text>
          {!!o.count && <Text style={styles.count}>{o.count}</Text>}
        </Focusable>
      ))}
    </View>
  );
}

/** Petite pastille d'état (« En attente », « Acceptée »…). */
export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' }) {
  const bg = { neutral: veil(0.12), accent: 'rgba(255,106,77,0.22)', success: 'rgba(74,222,128,0.18)', warning: 'rgba(251,191,36,0.2)', danger: 'rgba(248,113,113,0.2)', info: 'rgba(56,189,248,0.2)' }[tone];
  const fg = { neutral: colors.ink100, accent: colors.clap400, success: colors.success, warning: colors.warning, danger: colors.danger, info: colors.info }[tone];
  return <Text style={[styles.badge, { backgroundColor: bg, color: fg }]}>{label}</Text>;
}

/** Fenêtre du bas avec un champ de texte (message d'une demande, motif d'un refus). */
export function PromptSheet({ visible, title, message, placeholder, confirm, onCancel, onConfirm, busy, error }: {
  visible: boolean; title: string; message?: string; placeholder?: string; confirm: string; busy?: boolean; error?: string;
  onCancel: () => void; onConfirm: (text: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  useEffect(() => { if (visible) setText(''); }, [visible]);
  const body = (
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={styles.grip} />
          <Text style={styles.sheetTitle}>{title}</Text>
          {!!message && <Text style={styles.sheetText}>{message}</Text>}
          {isTV ? <TVField label={tr('Message (facultatif)')} value={text} onChangeText={setText} placeholder={placeholder} /> : <TextInput
            value={text}
            onChangeText={setText}
            placeholder={placeholder}
            placeholderTextColor={colors.ink500}
            style={styles.input}
            multiline
            maxLength={300}
          />}
          {!!error && <Text style={styles.error}>{error}</Text>}
          <View style={styles.sheetActions}>
            <Button label={tr('Annuler')} variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
            <Button label={busy ? tr('Envoi…') : confirm} icon="send" onPress={() => onConfirm(text.trim())} disabled={busy} style={{ flex: 1 }} hasTVPreferredFocus />
          </View>
        </View>
      </KeyboardAvoidingView>
  );
  // Télé : un calque dans l'écran (un Modal ferait perdre la sélection visible de la télécommande).
  if (isTV) return <TVOverlay visible={visible} onBack={onCancel}>{body}</TVOverlay>;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      {body}
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, paddingBottom: 12 },
  title: { color: colors.white, fontSize: isTV ? 20 : 26, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { color: colors.ink300, fontSize: isTV ? 11.5 : 13, marginTop: 2 },
  segmented: { flexDirection: 'row', marginHorizontal: PAD, ...(isTV ? { width: 280, padding: 3, borderRadius: 12 } : null), padding: 4, borderRadius: 16, backgroundColor: colors.ink900, borderWidth: StyleSheet.hairlineWidth, borderColor: veil(0.1) },
  segPill: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 12, backgroundColor: colors.ink700 },
  seg: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: isTV ? 4 : 10, borderRadius: isTV ? 9 : 12, borderWidth: 2, borderColor: 'transparent' },
  segLabel: { color: colors.ink300, fontSize: isTV ? 12 : 15, fontWeight: '700' },
  count: { color: colors.onAccent, backgroundColor: colors.clap500, fontSize: 11, fontWeight: '800', paddingHorizontal: 6, borderRadius: 8, overflow: 'hidden' },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden', alignSelf: 'flex-start' },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { backgroundColor: colors.ink900, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, borderWidth: StyleSheet.hairlineWidth, borderColor: veil(0.12) },
  grip: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.ink700, marginBottom: 14 },
  sheetTitle: { color: colors.white, fontSize: 20, fontWeight: '800' },
  sheetText: { color: colors.ink300, fontSize: 14, marginTop: 6, lineHeight: 20 },
  input: { marginTop: 14, minHeight: 80, borderRadius: 14, backgroundColor: colors.ink800, color: colors.white, fontSize: 16, padding: 14, textAlignVertical: 'top' },
  error: { color: colors.error, fontSize: 14, marginTop: 10 },
  sheetActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
});
