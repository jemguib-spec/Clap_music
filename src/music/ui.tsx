import React, { memo } from 'react';
import { FlatList, Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { imgFit } from '../api';
import { FadeImage } from '../anim';
import { showSheet, type SheetAction } from '../components/ActionSheet';
import { formatClock } from '../format';
import { Icon } from '../icons';
import { PAD, R, T } from '../layout';
import { useNav } from '../nav';
import { colors, veil } from '../theme';
import { Focusable, isTV } from '../ui';
import { tr } from '../i18n';
import { addToQueue, playNext, playTracks, usePlayer } from './player';
import type { MusicAlbum, MusicArtist, MusicGenre, MusicPlaylist, MusicTrack } from './types';

/** Largeur d'une pochette dans une rangée : téléphone, tablette, télé. */
export const ALBUM_W = isTV ? 150 : 150;

/** Pochette carrée (ronde pour un artiste) ; sans image, un disque sur le dégradé de Clap. */
export const Cover = memo(function Cover({ path, size, round, style, radius }: { path: string | null | undefined; size: number; round?: boolean; style?: StyleProp<ViewStyle>; radius?: number }) {
  const r = round ? size / 2 : radius ?? Math.max(6, Math.round(size * 0.07));
  const uri = imgFit(path, size);
  return (
    <View style={[{ width: size, height: size, borderRadius: r, overflow: 'hidden', backgroundColor: colors.ink800, alignItems: 'center', justifyContent: 'center' }, style]}>
      {uri ? <FadeImage source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Icon name={round ? 'user' : 'disc'} size={size * 0.34} color={colors.ink500} strokeWidth={1.4} />}
    </View>
  );
});

/** Quatre pochettes en carré (playlist, style), ou une seule. */
export function Mosaic({ covers, size, smart, radius }: { covers: string[]; size: number; smart?: boolean; radius?: number }) {
  const r = radius ?? Math.max(6, Math.round(size * 0.07));
  const four = covers.length >= 4 ? covers.slice(0, 4) : null;
  return (
    <View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden' }}>
      <LinearGradient colors={['rgba(232,54,107,0.55)', colors.ink800, colors.ink900]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.center]}>
        <Icon name={smart ? 'sparkles' : 'list'} size={size * 0.32} color="rgba(255,138,107,0.75)" strokeWidth={1.4} />
      </LinearGradient>
      {four ? (
        <View style={[StyleSheet.absoluteFill, styles.grid]}>
          {four.map((c) => <Image key={c} source={{ uri: imgFit(c, size / 2) }} style={{ width: size / 2, height: size / 2 }} />)}
        </View>
      ) : covers[0] ? <Image source={{ uri: imgFit(covers[0], size) }} style={StyleSheet.absoluteFill} /> : null}
      {smart && (
        <View style={styles.autoBadge}><Icon name="sparkles" size={10} color={colors.clap400} /><Text style={styles.autoText}>{tr('Auto')}</Text></View>
      )}
    </View>
  );
}

export const AlbumCard = memo(function AlbumCard({ album, width = ALBUM_W, sub, hasTVPreferredFocus }: { album: MusicAlbum; width?: number; sub?: string; hasTVPreferredFocus?: boolean }) {
  const nav = useNav();
  return (
    <Focusable onPress={() => nav.push({ name: 'album', id: album.id })} style={[styles.card, { width }]} scale={1.05} hasTVPreferredFocus={hasTVPreferredFocus} accessibilityLabel={album.title}>
      <Cover path={album.cover} size={width} style={styles.shadow} />
      <Text style={styles.cardTitle} numberOfLines={1}>{album.title}</Text>
      <Text style={styles.cardSub} numberOfLines={1}>{sub ?? [album.artist, album.year].filter(Boolean).join(' · ')}</Text>
    </Focusable>
  );
});

export const ArtistCard = memo(function ArtistCard({ artist, width = ALBUM_W - 20 }: { artist: MusicArtist; width?: number }) {
  const nav = useNav();
  return (
    <Focusable onPress={() => nav.push({ name: 'artist', id: artist.id })} style={[styles.card, { width, alignItems: 'center' }]} scale={1.05} accessibilityLabel={artist.name}>
      <Cover path={artist.image ?? artist.cover} size={width} round />
      <Text style={[styles.cardTitle, { textAlign: 'center' }]} numberOfLines={1}>{artist.name}</Text>
      {artist.albumCount != null && <Text style={[styles.cardSub, { textAlign: 'center' }]}>{artist.albumCount > 1 ? tr('{0} albums', [artist.albumCount]) : tr('1 album')}</Text>}
    </Focusable>
  );
});

export const PlaylistCard = memo(function PlaylistCard({ playlist, width = ALBUM_W }: { playlist: MusicPlaylist; width?: number }) {
  const nav = useNav();
  return (
    <Focusable onPress={() => nav.push({ name: 'playlist', id: playlist.id })} style={[styles.card, { width }]} scale={1.05} accessibilityLabel={playlist.name}>
      <Mosaic covers={playlist.covers} size={width} smart={playlist.kind === 'smart'} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 }}>
        {playlist.shared && <Icon name="users" size={13} color={colors.ink300} />}
        <Text style={[styles.cardTitle, { marginTop: 0, flex: 1 }]} numberOfLines={1}>{playlist.name}</Text>
      </View>
      <Text style={styles.cardSub} numberOfLines={1}>{playlist.trackCount > 1 ? tr('{0} morceaux', [playlist.trackCount]) : playlist.trackCount ? tr('1 morceau') : tr('Vide')}</Text>
    </Focusable>
  );
});

const TINTS = ['#e8366b', '#f59e0b', '#0284c7', '#059669', '#c026d3', '#e11d48'];
/** Style : tuile colorée avec deux pochettes penchées, comme un bac de disquaire étiqueté. */
export const GenreTile = memo(function GenreTile({ genre, index, width }: { genre: MusicGenre; index: number; width: number }) {
  const nav = useNav();
  const h = Math.round(width * 0.62);
  const tint = TINTS[index % TINTS.length]!;
  const c = Math.round(h * 0.62);
  return (
    <Focusable onPress={() => nav.push({ name: 'style', genre: genre.name })} style={[styles.genre, { width, height: h }]} scale={1.04} accessibilityLabel={genre.name}>
      <LinearGradient colors={[`${tint}cc`, colors.ink900]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.genreCovers, { right: -c * 0.18, bottom: -c * 0.12 }]}>
        {genre.covers.slice(0, 2).map((p) => <Image key={p} source={{ uri: imgFit(p, c) }} style={{ width: c, height: c, borderRadius: 8 }} />)}
      </View>
      <Text style={styles.genreName} numberOfLines={1}>{genre.name}</Text>
      <Text style={styles.genreSub}>{tr('{0} albums', [genre.albums])}</Text>
    </Focusable>
  );
});

/** Titre d'une rangée, avec « Tout voir ». */
export function SectionTitle({ title, onMore }: { title: string; onMore?: () => void }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onMore && (
        <Focusable onPress={onMore} style={styles.more} scale={1.05} accessibilityLabel={tr('Tout voir')}>
          <Text style={styles.moreText}>{tr('Tout voir')}</Text>
          <Icon name="chevronRight" size={14} color={colors.clap400} />
        </Focusable>
      )}
    </View>
  );
}

/** Rangée qui défile de côté. */
export function Shelf<T>({ title, items, render, keyOf, onMore, itemWidth = ALBUM_W }: { title: string; items: T[]; render: (x: T, i: number) => React.ReactElement; keyOf: (x: T) => string | number; onMore?: () => void; itemWidth?: number }) {
  if (!items.length) return null;
  return (
    <View style={{ marginBottom: isTV ? 22 : 26 }}>
      <SectionTitle title={title} onMore={onMore} />
      <FlatList
        horizontal
        data={items}
        keyExtractor={(x) => String(keyOf(x))}
        renderItem={({ item, index }) => render(item, index)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: PAD, gap: isTV ? 18 : 14 }}
        getItemLayout={(_, i) => ({ length: itemWidth + 14, offset: (itemWidth + 14) * i, index: i })}
        initialNumToRender={6}
      />
    </View>
  );
}

/** Petites barres animées sur le morceau en cours (fixes si en pause). */
export function Bars({ playing }: { playing: boolean }) {
  return (
    <View style={styles.bars}>
      {[0.55, 1, 0.75].map((h, i) => <View key={i} style={[styles.bar, { height: `${(playing ? h : 0.35) * 100}%` }]} />)}
    </View>
  );
}

/** Actions d'un morceau : lire ensuite, ajouter à la file ou à une playlist, voir l'album ou l'artiste, et celles de la liste. */
export function trackActions(track: MusicTrack, nav: ReturnType<typeof useNav>, extra: SheetAction[] = []): SheetAction[] {
  return [
    { icon: 'queue', label: tr('Lire ensuite'), onPress: () => playNext([track]) },
    { icon: 'list', label: tr('Ajouter à la file'), onPress: () => addToQueue([track]) },
    { icon: 'plus', label: tr('Ajouter à une playlist…'), onPress: () => nav.push({ name: 'addToPlaylist', trackIds: [track.id], title: track.title }) },
    ...extra,
    { icon: 'disc', label: tr('Voir l’album'), detail: track.album, onPress: () => nav.push({ name: 'album', id: track.albumId }) },
    ...(track.artistId != null ? [{ icon: 'user' as const, label: tr('Voir l’artiste'), detail: track.artist, onPress: () => nav.push({ name: 'artist', id: track.artistId! }) }] : []),
  ];
}

/**
 * Ligne d'un morceau : un appui lance la liste à partir de lui, « ⋯ » (ou un appui long) ouvre ses actions.
 * `numbered` : numéro de piste (page d'album) ; sinon la pochette.
 */
export const TrackRow = memo(function TrackRow({ track, index, list, numbered, showAlbum, extra }: {
  track: MusicTrack; index: number; list: MusicTrack[]; numbered?: boolean; showAlbum?: boolean; extra?: (t: MusicTrack, i: number) => SheetAction[];
}) {
  const nav = useNav();
  const p = usePlayer();
  const on = p.queue[p.index]?.id === track.id;
  const sub = [!numbered || track.artist !== track.albumArtist ? track.artist : null, showAlbum ? track.album : null].filter(Boolean).join(' · ');
  const more = () => showSheet({ title: track.title, subtitle: track.artist, actions: trackActions(track, nav, extra?.(track, index)) });
  return (
    <Focusable onPress={() => playTracks(list, index)} onLongPress={more} style={styles.row} focusStyle={styles.rowFocus} scale={1.01} accessibilityLabel={track.title}>
      <View style={styles.rowLead}>
        {numbered ? (on ? <Bars playing={p.playing} /> : <Text style={styles.trackNo}>{track.trackNo ?? index + 1}</Text>) : (
          <View>
            <Cover path={track.cover} size={44} radius={6} />
            {on && <View style={[StyleSheet.absoluteFill, styles.center, styles.coverVeil]}><Bars playing={p.playing} /></View>}
          </View>
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.rowTitle, on && { color: colors.clap400 }]} numberOfLines={1}>{track.title}</Text>
        {!!sub && <Text style={styles.rowSub} numberOfLines={1}>{sub}</Text>}
      </View>
      <Text style={styles.rowTime}>{formatClock(track.duration)}</Text>
      {!isTV && (
        <Focusable onPress={more} hitSlop={10} style={styles.rowMore} scale={1.1} accessibilityLabel={tr('Plus d’actions')}>
          <Icon name="more" size={18} color={colors.ink300} />
        </Focusable>
      )}
    </Focusable>
  );
});

/** Bouton principal « Lecture » (dégradé de Clap). */
export function PlayBig({ label, icon = 'play', onPress, hasTVPreferredFocus }: { label: string; icon?: 'play' | 'pause' | 'shuffle'; onPress: () => void; hasTVPreferredFocus?: boolean }) {
  return (
    <Focusable onPress={onPress} hasTVPreferredFocus={hasTVPreferredFocus} style={styles.playBig} scale={1.05} accessibilityRole="button" accessibilityLabel={label}>
      <LinearGradient colors={[colors.clap500, colors.clap600]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 999 }]} />
      <Icon name={icon} size={18} color="#fff" />
      <Text style={styles.playBigText}>{label}</Text>
    </Focusable>
  );
}

export const minutes = (sec: number) => {
  const m = Math.round(sec / 60);
  return m >= 60 ? tr('{0} h {1} min', [Math.floor(m / 60), String(m % 60).padStart(2, '0')]) : tr('{0} min', [m]);
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  shadow: { shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  autoBadge: { position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.6)' },
  autoText: { color: colors.clap400, fontSize: 9.5, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' },
  card: { borderRadius: R.poster, borderWidth: 2, borderColor: 'transparent' },
  cardTitle: { color: colors.white, fontSize: T.small + 0.5, fontWeight: '700', marginTop: 8 },
  cardSub: { color: colors.ink300, fontSize: T.caption + 0.5, marginTop: 2 },
  genre: { borderRadius: 16, overflow: 'hidden', padding: 12, borderWidth: 2, borderColor: 'transparent' },
  genreCovers: { position: 'absolute', flexDirection: 'row', gap: 6, transform: [{ rotate: '14deg' }] },
  genreName: { color: '#fff', fontSize: T.title, fontWeight: '800', letterSpacing: -0.3 },
  genreSub: { color: 'rgba(255,255,255,0.75)', fontSize: T.caption, marginTop: 2 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, marginBottom: 12 },
  sectionTitle: { color: colors.white, fontSize: T.title, fontWeight: '800', letterSpacing: -0.3 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  moreText: { color: colors.clap400, fontSize: T.small, fontWeight: '700' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 14 },
  bar: { width: 3, borderRadius: 2, backgroundColor: colors.clap400 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 10, marginHorizontal: PAD - 10, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
  rowFocus: { backgroundColor: veil(0.08) },
  rowLead: { width: 44, alignItems: 'center', justifyContent: 'center' },
  coverVeil: { backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 6 },
  trackNo: { color: colors.ink500, fontSize: T.body, fontVariant: ['tabular-nums'] },
  rowTitle: { color: colors.white, fontSize: T.body, fontWeight: '600' },
  rowSub: { color: colors.ink300, fontSize: T.small, marginTop: 2 },
  rowTime: { color: colors.ink500, fontSize: T.small, fontVariant: ['tabular-nums'] },
  rowMore: { padding: 6, borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  playBig: { flexDirection: 'row', alignItems: 'center', gap: 8, height: isTV ? 40 : 48, paddingHorizontal: isTV ? 20 : 24, borderRadius: 999, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  playBigText: { color: '#fff', fontSize: isTV ? 14 : 16, fontWeight: '800' },
});
