import React, { useEffect, useRef, useState } from 'react';
import { Animated, Appearance, Modal, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE, FadeIn } from '../anim';
import { getThemeMode, reloadInterface, schemeFor, setThemeMode } from '../appearance';
import { ScreenHeader } from '../components/common';
import { PAD } from '../layout';
import { Icon } from '../icons';
import { haptic } from '../system';
import { colors, type Scheme, type ThemeMode } from '../theme';
import { Focusable, isTV } from '../ui';
import { tr } from '../i18n';

const OPTIONS: { mode: ThemeMode; label: string; detail: string }[] = [
  { mode: 'auto', label: tr('Automatique'), detail: tr('Comme le téléphone') },
  { mode: 'light', label: tr('Clair'), detail: tr('Fond blanc') },
  { mode: 'dark', label: tr('Sombre'), detail: tr('Comme au cinéma') },
];

/** Thème de l'appli : automatique (suit le système), clair ou sombre. */
export function AppearanceScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState<ThemeMode | null>(null);
  const [switching, setSwitching] = useState<Scheme | null>(null);
  const veilAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => { void getThemeMode().then(setMode); }, []);

  const choose = async (m: ThemeMode) => {
    if (m === mode) return;
    haptic('confirm');
    setMode(m);
    if (!(await setThemeMode(m))) return;
    // Fondu vers la couleur du nouveau thème, puis l'interface se recharge (on revient sur cet écran).
    setSwitching(schemeFor(m));
    Animated.timing(veilAnim, { toValue: 1, duration: 420, easing: EASE, useNativeDriver: true }).start(() => { void reloadInterface('appearance'); });
  };

  const gap = 12;
  const max = Math.min(width - PAD * 2, 720);
  const cardW = Math.floor((max - gap * 2) / 3);
  const system = Appearance.getColorScheme() === 'light' ? 'clair' : 'sombre';

  return (
    <View style={styles.fill}>
      <ScreenHeader title={tr('Apparence')} subtitle={tr('Thème de l’appli sur cet appareil.')} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: insets.bottom + 32 }}>
        <View style={[styles.row, { gap, maxWidth: max }]}>
          {OPTIONS.map((o, i) => (
            <FadeIn key={o.mode} delay={i * 70}>
              <ThemeCard option={o} width={cardW} active={mode === o.mode} first={i === 0} onPress={() => void choose(o.mode)} />
            </FadeIn>
          ))}
        </View>
        <Text style={styles.hint}>
          {mode === 'auto'
            ? tr('Automatique suit le réglage du téléphone (actuellement {0}) et change tout seul, par exemple le soir.', [system])
            : tr('Le thème choisi reste le même, quel que soit le réglage du téléphone.')}
          {' '}{tr('Le lecteur vidéo reste toujours sombre.')}
        </Text>
      </ScrollView>
      <Modal visible={!!switching} transparent animationType="none" statusBarTranslucent>
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, { opacity: veilAnim, backgroundColor: switching === 'light' ? '#f5f5f8' : '#0b0c10' }]}>
          <Icon name={switching === 'light' ? 'sun' : 'moon'} size={36} color={switching === 'light' ? '#ff6a4d' : '#ff8a6b'} />
        </Animated.View>
      </Modal>
    </View>
  );
}

function ThemeCard({ option, width, active, first, onPress }: {
  option: (typeof OPTIONS)[number]; width: number; active: boolean; first: boolean; onPress: () => void;
}) {
  const on = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(on, { toValue: active ? 1 : 0, useNativeDriver: true, speed: 18, bounciness: 10 }).start();
  }, [active, on]);
  const h = Math.round(width * 1.25);
  return (
    <Focusable onPress={onPress} feedback="none" hasTVPreferredFocus={isTV && first} accessibilityRole="radio" accessibilityState={{ selected: active }} accessibilityLabel={option.label}
      style={[styles.card, { width }, active && styles.cardActive]} scale={1.04}>
      <View style={[styles.mock, { height: h }]}>
        {option.mode === 'auto' ? (
          <View style={{ flex: 1, flexDirection: 'row' }}>
            <View style={{ flex: 1, overflow: 'hidden' }}><Mock scheme="light" width={width} /></View>
            <View style={{ flex: 1, overflow: 'hidden' }}><View style={{ marginLeft: -width / 2 }}><Mock scheme="dark" width={width} /></View></View>
          </View>
        ) : <Mock scheme={option.mode} width={width} />}
        <Animated.View style={[styles.check, { opacity: on, transform: [{ scale: on.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
          <Icon name="check" size={14} color="#fff" strokeWidth={3} />
        </Animated.View>
      </View>
      <Text style={[styles.label, active && { color: colors.clap400 }]} numberOfLines={1}>{option.label}</Text>
      <Text style={styles.detail} numberOfLines={1}>{option.detail}</Text>
    </Focusable>
  );
}

/** Mini écran d'accueil dessiné aux couleurs du thème. */
function Mock({ scheme, width }: { scheme: Scheme; width: number }) {
  const light = scheme === 'light';
  const bg = light ? '#f5f5f8' : '#0b0c10';
  const card = light ? '#dfe1e8' : '#272a36';
  const text = light ? '#23252f' : '#e9eaf0';
  const p = Math.max(6, Math.round(width * 0.07));
  const poster = (width - p * 2 - 8) / 3;
  return (
    <View style={{ width, flex: 1, backgroundColor: bg }}>
      <View style={{ height: width * 0.5, backgroundColor: light ? '#c9cdd8' : '#1b1d26' }}>
        <View style={{ position: 'absolute', left: p, bottom: p, width: width * 0.4, height: 6, borderRadius: 3, backgroundColor: '#fff' }} />
        <View style={{ position: 'absolute', left: p, bottom: p + 10, width: width * 0.25, height: 8, borderRadius: 4, backgroundColor: '#ff6a4d' }} />
      </View>
      <View style={{ margin: p, marginBottom: 6, width: width * 0.35, height: 5, borderRadius: 3, backgroundColor: text, opacity: 0.8 }} />
      <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: p }}>
        {[0, 1, 2].map((i) => <View key={i} style={{ width: poster, height: poster * 1.4, borderRadius: 4, backgroundColor: card }} />)}
      </View>
      <View style={{ position: 'absolute', left: p, right: p, bottom: p, height: 12, borderRadius: 6, backgroundColor: light ? 'rgba(255,255,255,0.95)' : 'rgba(18,19,25,0.95)', borderWidth: StyleSheet.hairlineWidth, borderColor: light ? '#d9dbe3' : '#3a3d4a' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  row: { flexDirection: 'row', marginTop: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 18, padding: 6, paddingBottom: 10, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.ink900 },
  cardActive: { borderColor: colors.clap500 },
  mock: { borderRadius: 12, overflow: 'hidden' },
  check: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.clap500, alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.white, fontSize: 15, fontWeight: '700', marginTop: 10, textAlign: 'center' },
  detail: { color: colors.ink500, fontSize: 12, marginTop: 2, textAlign: 'center' },
  hint: { color: colors.ink300, fontSize: 14, lineHeight: 20, marginTop: 20, maxWidth: 640 },
});
