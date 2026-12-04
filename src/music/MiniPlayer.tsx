import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../icons';
import { TV_RAIL } from '../layout';
import { useNav } from '../nav';
import { colors, isLight, veil } from '../theme';
import { Focusable, isTV } from '../ui';
import { tr } from '../i18n';
import { next, toggle, usePlayer } from './player';
import { Cover } from './ui';

const H = 64;
/** Place à laisser en bas des pages quand le petit lecteur est affiché. */
export function useMiniSpace() {
  return usePlayer().index >= 0 ? H + 12 : 0;
}

/**
 * Petit lecteur toujours là pendant l'écoute : au-dessus de la barre d'onglets sur téléphone,
 * en bas à droite sur la télé. Un appui ouvre le grand lecteur.
 */
export function MiniPlayer({ bottom }: { bottom: number }) {
  const nav = useNav();
  const p = usePlayer();
  const tr0 = p.queue[p.index];
  if (!tr0) return null;
  const pct = p.duration > 0 ? Math.min(1, p.time / p.duration) : 0;
  return (
    <View style={[styles.wrap, isTV ? styles.tv : null, { bottom }]} pointerEvents="box-none">
      <View style={styles.card}>
        <View style={styles.track}><View style={[styles.progress, { width: `${pct * 100}%` }]} /></View>
        <Focusable onPress={() => nav.push({ name: 'nowPlaying' })} style={styles.main} scale={1.02} accessibilityLabel={tr('Ouvrir le lecteur')}>
          <Cover path={tr0.cover} size={44} radius={8} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title} numberOfLines={1}>{tr0.title}</Text>
            <Text style={[styles.sub, !!p.error && { color: colors.error }]} numberOfLines={1}>
              {p.error ? tr('Lecture impossible') : p.castDevice ? tr('Sur {0}', [p.castDevice]) : tr0.artist}
            </Text>
          </View>
        </Focusable>
        <Focusable onPress={toggle} style={styles.btn} scale={1.12} accessibilityLabel={p.playing ? tr('Pause') : tr('Lecture')}>
          {p.waiting ? <ActivityIndicator color={colors.white} /> : <Icon name={p.playing ? 'pause' : 'play'} size={22} color={colors.white} />}
        </Focusable>
        <Focusable onPress={next} style={styles.btn} scale={1.12} accessibilityLabel={tr('Suivant')}>
          <Icon name="next" size={20} color={p.index < p.queue.length - 1 || p.repeat === 'all' ? colors.white : colors.ink500} />
        </Focusable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  tv: { left: TV_RAIL + 48, right: 48, alignItems: 'flex-end' },
  card: {
    flexDirection: 'row', alignItems: 'center', height: H, width: '100%', maxWidth: isTV ? 420 : 520, borderRadius: 20, paddingHorizontal: 10, gap: 4, overflow: 'hidden',
    backgroundColor: colors.bar, borderWidth: StyleSheet.hairlineWidth, borderColor: veil(0.14),
    shadowColor: '#000', shadowOpacity: isLight() ? 0.14 : 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 14,
  },
  track: { position: 'absolute', left: 0, right: 0, top: 0, height: 2, backgroundColor: veil(0.08) },
  progress: { height: 2, backgroundColor: colors.clap500 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  title: { color: colors.white, fontSize: 14.5, fontWeight: '700' },
  sub: { color: colors.ink300, fontSize: 12.5, marginTop: 1 },
  btn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
});
