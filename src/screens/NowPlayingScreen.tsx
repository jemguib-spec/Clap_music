import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, ScrollView, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { imgFit } from '../api';
import { showSheet } from '../components/ActionSheet';
import { formatClock } from '../format';
import { Icon, type IconName } from '../icons';
import { PAD, TV_RAIL } from '../layout';
import { useNav } from '../nav';
import { colors, dark } from '../theme';
import { Focusable, IconButton, isTV } from '../ui';
import { tr } from '../i18n';
import { CastControl, canCast } from '../music/cast';
import { cycleRepeat, jump, next, prev, removeAt, move, seek, setShuffle, setSleepTimer, toggle, usePlayer } from '../music/player';
import { Cover, trackActions } from '../music/ui';

/** Grand lecteur : pochette, barre de lecture, commandes, minuterie, diffusion et file d'attente. */
export function NowPlayingScreen() {
  const nav = useNav();
  const p = usePlayer();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const t = p.queue[p.index];
  useEffect(() => { if (!t) nav.pop(); }, [t, nav]);
  if (!t) return null;
  const art = isTV ? Math.min(380, height - 260) : Math.min(width - PAD * 2 - 16, height * 0.42);
  const bg = imgFit(t.cover, 300);
  const RepeatIcon: IconName = p.repeat === 'one' ? 'repeatOne' : 'repeat';
  const controls = (
    <>
      <SeekBar time={p.time} duration={p.duration} />
      <View style={styles.times}><Text style={styles.time}>{formatClock(p.time)}</Text><Text style={styles.time}>-{formatClock(Math.max(0, p.duration - p.time))}</Text></View>
      <View style={styles.controls}>
        <Toggle icon="shuffle" on={p.shuffle} label={tr('Lecture aléatoire')} onPress={() => setShuffle(!p.shuffle)} />
        <Focusable onPress={prev} style={styles.skip} scale={1.12} accessibilityLabel={tr('Précédent')}><Icon name="prev" size={30} color={dark.white} /></Focusable>
        <Focusable onPress={toggle} style={styles.play} scale={1.08} hasTVPreferredFocus accessibilityLabel={p.playing ? tr('Pause') : tr('Lecture')}>
          {p.waiting ? <ActivityIndicator color={dark.ink950} /> : <Icon name={p.playing ? 'pause' : 'play'} size={32} color={dark.ink950} />}
        </Focusable>
        <Focusable onPress={next} style={styles.skip} scale={1.12} accessibilityLabel={tr('Suivant')}><Icon name="next" size={30} color={p.index < p.queue.length - 1 || p.repeat === 'all' ? dark.white : dark.ink500} /></Focusable>
        <Toggle icon={RepeatIcon} on={p.repeat !== 'off'} label={p.repeat === 'one' ? tr('Répéter ce morceau') : p.repeat === 'all' ? tr('Répéter la file') : tr('Répétition désactivée')} onPress={cycleRepeat} />
      </View>
      <View style={styles.extras}>
        <SleepButton />
        {canCast && <CastControl />}
        <Focusable onPress={() => nav.push({ name: 'queue' })} style={styles.pill} scale={1.05} accessibilityLabel={tr('File d’attente')}>
          <Icon name="queue" size={18} color={dark.ink100} /><Text style={styles.pillText}>{tr('À suivre')}</Text>
        </Focusable>
        <Focusable onPress={() => showSheet({ title: t.title, subtitle: t.artist, actions: trackActions(t, nav) })} style={styles.pill} scale={1.05} accessibilityLabel={tr('Plus d’actions')}>
          <Icon name="more" size={18} color={dark.ink100} />
        </Focusable>
      </View>
      {!!t.codec && <Text style={styles.codec}>{[t.codec === 'pcm_s16le' || t.codec === 'pcm_s24le' ? 'WAV' : t.codec.toUpperCase(), t.sampleRate ? `${(t.sampleRate / 1000).toLocaleString()} kHz` : null, t.bitrate ? `${Math.round(t.bitrate / 1000)} kb/s` : null].filter(Boolean).join(' · ')}</Text>}
    </>
  );
  const info = (
    <View style={{ marginTop: isTV ? 0 : 26, width: '100%' }}>
      {!!p.castDevice && <Text style={styles.cast}>{tr('Diffusion sur {0}', [p.castDevice])}</Text>}
      <Text style={styles.title} numberOfLines={1}>{t.title}</Text>
      <Text style={styles.artist} numberOfLines={1} onPress={() => t.artistId != null && nav.push({ name: 'artist', id: t.artistId })}>{t.artist} · <Text onPress={() => nav.push({ name: 'album', id: t.albumId })}>{t.album}</Text></Text>
      {p.error && <Text style={styles.error}>{tr('Lecture impossible')} : {p.error}</Text>}
    </View>
  );
  return (
    <View style={styles.fill}>
      {bg && <Image source={{ uri: bg }} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} blurRadius={50} />}
      <LinearGradient colors={['rgba(11,12,16,0.35)', 'rgba(11,12,16,0.8)', '#0b0c10']} style={StyleSheet.absoluteFill} />
      {isTV ? (
        <View style={styles.tv}>
          <Cover path={t.cover} size={art} radius={18} style={styles.artShadow} />
          <View style={{ flex: 1, maxWidth: 560 }}>{info}<View style={{ height: 22 }} />{controls}</View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: insets.bottom + 24, paddingHorizontal: PAD, alignItems: 'center' }}>
          <View style={styles.top}>
            <IconButton icon="chevronDown" label={tr('Réduire le lecteur')} onPress={nav.pop} background="transparent" color={dark.white} size={44} iconSize={28} />
            <Text style={styles.eyebrow}>{tr('Lecture en cours')}</Text>
            <View style={{ width: 44 }} />
          </View>
          <Cover path={t.cover} size={art} radius={18} style={[styles.artShadow, { marginTop: 18 }]} />
          {info}
          <View style={{ width: '100%', marginTop: 18 }}>{controls}</View>
        </ScrollView>
      )}
    </View>
  );
}

/** Barre de lecture : on touche ou on glisse pour avancer. Télé : gauche / droite avancent de 10 secondes. */
function SeekBar({ time, duration }: { time: number; duration: number }) {
  const [w, setW] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const shown = drag ?? (duration > 0 ? time / duration : 0);
  const at = (e: GestureResponderEvent) => Math.max(0, Math.min(1, e.nativeEvent.locationX / Math.max(1, w)));
  if (isTV) {
    return (
      <View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.min(1, shown) * 100}%` }]} /></View>
    );
  }
  return (
    <View
      style={styles.barHit}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(e) => setDrag(at(e))}
      onResponderMove={(e) => setDrag(at(e))}
      onResponderRelease={(e) => { const f = at(e); setDrag(null); seek(f * duration); }}
      onResponderTerminate={() => setDrag(null)}
      accessibilityRole="adjustable"
      accessibilityLabel={tr('Position dans le morceau')}
    >
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.min(1, shown) * 100}%` }]} />
      </View>
      <View style={[styles.knob, { left: `${Math.min(1, shown) * 100}%`, transform: [{ scale: drag != null ? 1.4 : 1 }] }]} />
    </View>
  );
}

function Toggle({ icon, on, label, onPress }: { icon: IconName; on: boolean; label: string; onPress: () => void }) {
  return (
    <Focusable onPress={onPress} style={[styles.toggle, on && { backgroundColor: 'rgba(255,106,77,0.16)' }]} scale={1.12} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label}>
      <Icon name={icon} size={20} color={on ? colors.clap400 : dark.ink300} />
    </Focusable>
  );
}

/** Minuterie de sommeil : 15 à 90 minutes (le son baisse doucement), ou à la fin du morceau. */
function SleepButton() {
  const p = usePlayer();
  const [, tick] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!p.sleepAt) return;
    timer.current = setInterval(() => tick((n) => n + 1), 15_000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [p.sleepAt]);
  const on = !!p.sleepAt || p.sleepEndOfTrack;
  const left = p.sleepAt ? Math.max(1, Math.ceil((p.sleepAt - Date.now()) / 60_000)) : 0;
  const label = p.sleepEndOfTrack ? tr('Fin du morceau') : p.sleepAt ? tr('{0} min', [left]) : tr('Minuterie');
  const open = () => showSheet({
    title: tr('Minuterie de sommeil'), subtitle: tr('Arrêter la musique dans'),
    actions: [
      ...[15, 30, 45, 60, 90].map((m) => ({ icon: 'clock' as const, label: tr('{0} min', [m]), onPress: () => setSleepTimer(m) })),
      { icon: 'disc', label: tr('À la fin du morceau'), active: p.sleepEndOfTrack, onPress: () => setSleepTimer('track') },
      ...(on ? [{ icon: 'close' as const, label: tr('Annuler la minuterie'), danger: true, onPress: () => setSleepTimer(null) }] : []),
    ],
  });
  return (
    <Focusable onPress={open} style={[styles.pill, on && { backgroundColor: 'rgba(255,106,77,0.18)' }]} scale={1.05} accessibilityLabel={tr('Minuterie de sommeil')}>
      <Icon name="moon" size={18} color={on ? colors.clap400 : dark.ink100} /><Text style={[styles.pillText, on && { color: colors.clap400 }]}>{label}</Text>
    </Focusable>
  );
}

/** File d'attente : à suivre (réordonner, retirer), et déjà écoutés. */
export function QueueScreen() {
  const nav = useNav();
  const p = usePlayer();
  const insets = useSafeAreaInsets();
  const upNext = p.queue.map((x, i) => ({ x, i })).slice(p.index + 1);
  return (
    <View style={[styles.qFill, { paddingTop: isTV ? 36 : insets.top + 6, paddingLeft: isTV ? TV_RAIL : 0 }]}>
      <View style={styles.qHead}>
        {!isTV && <IconButton icon="back" label={tr('Retour')} onPress={nav.pop} size={40} />}
        <Text style={styles.qTitle}>{tr('À suivre')}</Text>
        <Text style={styles.qCount}>{tr('{0} morceaux dans la file', [p.queue.length])}</Text>
      </View>
      <FlatList
        data={upNext}
        keyExtractor={({ x, i }) => `${x.id}-${i}`}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        ListEmptyComponent={<Text style={styles.qEmpty}>{p.repeat === 'all' ? tr('La file reprendra au début.') : tr('Rien après ce morceau. Ajoutez des titres avec « Lire ensuite » ou « Ajouter à la file ».')}</Text>}
        renderItem={({ item: { x, i } }) => (
          <Focusable onPress={() => jump(i)} style={styles.qRow} scale={1.01} accessibilityLabel={x.title}
            onLongPress={() => showSheet({ title: x.title, subtitle: x.artist, actions: [
              ...(i > p.index + 1 ? [{ icon: 'arrowUp' as const, label: tr('Monter'), onPress: () => move(i, i - 1) }] : []),
              ...(i < p.queue.length - 1 ? [{ icon: 'arrowDown' as const, label: tr('Descendre'), onPress: () => move(i, i + 1) }] : []),
              { icon: 'trash' as const, label: tr('Retirer de la file'), danger: true, onPress: () => removeAt(i) },
            ] })}>
            <Cover path={x.cover} size={44} radius={6} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.qRowTitle} numberOfLines={1}>{x.title}</Text>
              <Text style={styles.qRowSub} numberOfLines={1}>{x.artist}</Text>
            </View>
            {!isTV && <Focusable onPress={() => removeAt(i)} hitSlop={10} style={{ padding: 6 }} accessibilityLabel={tr('Retirer de la file')}><Icon name="close" size={18} color={colors.ink500} /></Focusable>}
          </Focusable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0b0c10' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' },
  eyebrow: { color: dark.ink300, fontSize: 11.5, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase' },
  artShadow: { shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 30, shadowOffset: { width: 0, height: 18 }, elevation: 18 },
  tv: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 56, paddingLeft: TV_RAIL + 64, paddingRight: 64 },
  cast: { color: colors.clap400, fontSize: 12.5, fontWeight: '700', marginBottom: 6 },
  title: { color: dark.white, fontSize: isTV ? 30 : 26, fontWeight: '900', letterSpacing: -0.6 },
  artist: { color: dark.ink300, fontSize: 16, marginTop: 4 },
  error: { color: colors.error, fontSize: 13, marginTop: 8 },
  barHit: { height: 28, justifyContent: 'center' },
  barTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  barFill: { height: 4, backgroundColor: colors.clap500 },
  knob: { position: 'absolute', width: 14, height: 14, borderRadius: 7, marginLeft: -7, backgroundColor: '#fff' },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  time: { color: dark.ink300, fontSize: 12, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  toggle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  skip: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  play: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  extras: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 22 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 2, borderColor: 'transparent' },
  pillText: { color: dark.ink100, fontSize: 13.5, fontWeight: '700' },
  codec: { color: dark.ink500, fontSize: 10.5, letterSpacing: 2, textAlign: 'center', marginTop: 16 },
  qFill: { flex: 1, backgroundColor: colors.ink950 },
  qHead: { paddingHorizontal: PAD, marginBottom: 10, gap: 6 },
  qTitle: { color: colors.white, fontSize: 26, fontWeight: '900', marginTop: 8 },
  qCount: { color: colors.ink300, fontSize: 13 },
  qEmpty: { color: colors.ink300, fontSize: 15, margin: PAD, lineHeight: 21 },
  qRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: PAD, borderWidth: 2, borderColor: 'transparent', borderRadius: 12 },
  qRowTitle: { color: colors.white, fontSize: 15, fontWeight: '600' },
  qRowSub: { color: colors.ink300, fontSize: 13, marginTop: 2 },
});
