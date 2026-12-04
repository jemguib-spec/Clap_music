import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { imgFit } from '../api';
import { Icon, type IconName } from '../icons';
import { PAD, T, TV_RAIL } from '../layout';
import { useNav } from '../nav';
import { colors, isLight, veil } from '../theme';
import { Focusable, IconButton, isTV } from '../ui';
import { tr } from '../i18n';
import { useMiniSpace } from './MiniPlayer';

/**
 * Page d'un album, d'un artiste, d'une playlist ou d'un style : la pochette en grand sur son reflet flouté,
 * le titre, les boutons, puis le contenu. Télé : pochette à gauche, texte à droite.
 */
export function DetailPage({ art, background, eyebrow, title, meta, actions, children, round }: {
  round?: boolean; art: React.ReactNode; background?: string | null; eyebrow: string; title: string; meta?: string; actions?: React.ReactNode; children: React.ReactNode;
}) {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const mini = useMiniSpace();
  const { width } = useWindowDimensions();
  const bg = imgFit(background, 300);
  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: (isTV ? 40 : insets.bottom + 24) + mini, paddingLeft: isTV ? TV_RAIL : 0 }}>
        {bg && (
          <View style={[styles.bg, { height: isTV ? 420 : width * 1.1 }]} pointerEvents="none">
            <Image source={{ uri: bg }} style={StyleSheet.absoluteFill} blurRadius={40} />
            <LinearGradient colors={[isLight() ? 'rgba(245,245,248,0.35)' : 'rgba(11,12,16,0.35)', colors.ink950]} style={StyleSheet.absoluteFill} />
          </View>
        )}
        <View style={[isTV ? styles.tvHead : styles.head, { paddingTop: isTV ? 48 : insets.top + 8 }]}>
          {!isTV && <IconButton icon="back" label={tr('Retour')} onPress={nav.pop} background={veil(0.12)} size={40} style={styles.back} />}
          <View style={isTV ? undefined : [styles.artPhone, round && { borderRadius: 999 }]}>{art}</View>
          <View style={isTV ? styles.tvText : styles.text}>
            <Text style={styles.eyebrow}>{eyebrow}</Text>
            <Text style={[styles.title, !isTV && { textAlign: 'center' }]} numberOfLines={2}>{title}</Text>
            {!!meta && <Text style={[styles.meta, !isTV && { textAlign: 'center' }]} numberOfLines={2}>{meta}</Text>}
            {actions && <View style={[styles.actions, !isTV && { justifyContent: 'center' }]}>{actions}</View>}
          </View>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

/** Petit bouton rond secondaire (aléatoire, ajouter, plus). */
export function RoundAction({ icon, label, onPress, active }: { icon: IconName; label: string; onPress: () => void; active?: boolean }) {
  return (
    <Focusable onPress={onPress} style={[styles.round, active && { backgroundColor: 'rgba(255,106,77,0.18)' }]} scale={1.08} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={isTV ? 18 : 20} color={active ? colors.clap400 : colors.white} />
    </Focusable>
  );
}

export const detailStyles = StyleSheet.create({
  section: { color: colors.white, fontSize: T.title, fontWeight: '800', paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  empty: { color: colors.ink300, fontSize: T.body, marginHorizontal: PAD, padding: 16, borderRadius: 16, backgroundColor: veil(0.06), lineHeight: 21 },
});

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  bg: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.9 },
  head: { alignItems: 'center', paddingHorizontal: PAD },
  back: { position: 'absolute', left: PAD, top: 0, marginTop: 8, zIndex: 2 },
  artPhone: { marginTop: 36, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 14 }, elevation: 12 },
  text: { alignItems: 'center', marginTop: 20, width: '100%' },
  tvHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 32, paddingHorizontal: 48 },
  tvText: { flex: 1, paddingBottom: 6 },
  eyebrow: { color: colors.clap400, fontSize: T.caption, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase' },
  title: { color: colors.white, fontSize: isTV ? 34 : 28, fontWeight: '900', letterSpacing: -0.8, marginTop: 6 },
  meta: { color: colors.ink300, fontSize: T.small + 1, marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 18 },
  round: { width: isTV ? 40 : 48, height: isTV ? 40 : 48, borderRadius: 999, backgroundColor: veil(0.12), alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
});
