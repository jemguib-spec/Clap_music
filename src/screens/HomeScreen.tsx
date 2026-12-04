import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { api, list } from '../api';
import { ClapMark } from '../brand';
import { useTabBarScroll } from '../components/TabBar';
import { Icon } from '../icons';
import { PAD, T, TV_RAIL } from '../layout';
import { useNav, useRefreshKey } from '../nav';
import { colors, veil } from '../theme';
import { ErrorView, Focusable, Loading, isTV, useApi, useRefresh } from '../ui';
import { tr } from '../i18n';
import { useMiniSpace } from '../music/MiniPlayer';
import { playTracks } from '../music/player';
import type { MusicGenre, MusicHome, MusicPlaylist, MusicTrack } from '../music/types';
import { AlbumCard, ALBUM_W, GenreTile, PlaylistCard, Shelf, TrackRow, SectionTitle } from '../music/ui';
import type { User } from '../types';

/** Lecture aléatoire de toute la bibliothèque (ou d'un style, d'un artiste). */
export async function shuffleAll(query = '') {
  const tracks = await api<MusicTrack[]>(`/api/music/tracks?shuffle=1&limit=300${query}`);
  playTracks(tracks, 0, { shuffle: true });
}

const hello = () => {
  const h = new Date().getHours();
  return h < 5 ? tr('Bonne nuit') : h < 12 ? tr('Bonjour') : h < 18 ? tr('Bon après-midi') : tr('Bonsoir');
};

/** Écouter : ce que vous avez écouté, vos playlists, les nouveautés, les styles, et de quoi lancer une lecture d'un geste. */
export function HomeScreen({ user, topInset, bottomInset }: { user: User; topInset: number; bottomInset: number }) {
  const nav = useNav();
  const onScroll = useTabBarScroll();
  const mini = useMiniSpace();
  const home = useApi<MusicHome>('/api/music/home');
  const recent = useApi<MusicTrack[]>('/api/music/recent');
  const playlists = useApi<MusicPlaylist[]>('/api/music/playlists');
  const genres = useApi<MusicGenre[]>('/api/music/genres');
  const key = useRefreshKey();
  const reloadAll = () => { void home.reload(); void recent.reload(); void playlists.reload(); void genres.reload(); };
  useRefresh(reloadAll, key);
  if (home.error && !home.data) return <ErrorView message={home.error} onRetry={reloadAll} />;
  if (!home.data) return <Loading />;
  const h = home.data;
  if (!h.counts.tracks) return <Empty topInset={topInset} />;
  const tile = isTV ? 220 : 168;
  return (
    <ScrollView
      onScroll={onScroll}
      scrollEventThrottle={32}
      style={styles.fill}
      contentContainerStyle={{ paddingTop: isTV ? 40 : topInset + 12, paddingBottom: bottomInset + mini + 20, paddingLeft: isTV ? TV_RAIL + 12 : 0 }}
      refreshControl={isTV ? undefined : <RefreshControl refreshing={false} onRefresh={reloadAll} tintColor={colors.clap500} />}
    >
      <LinearGradient colors={['rgba(255,106,77,0.18)', 'rgba(255,106,77,0)']} style={styles.glow} pointerEvents="none" />
      <View style={styles.head}>
        {!isTV && <ClapMark size={30} />}
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>{tr('Clap Musique')}</Text>
          <Text style={styles.hello}>{hello()}, {user.username}</Text>
        </View>
      </View>
      <View style={styles.quick}>
        <Quick icon="shuffle" label={tr('Tout en aléatoire')} detail={tr('{0} morceaux', [h.counts.tracks])} onPress={() => void shuffleAll()} first />
        <Quick icon="list" label={tr('Mes playlists')} detail={tr('{0} playlists', [list(playlists.data).length])} onPress={() => nav.setTab('library')} />
      </View>
      {list(recent.data).length > 0 && (
        <View style={{ marginBottom: 26 }}>
          <SectionTitle title={tr('Vos derniers morceaux')} />
          {list(recent.data).slice(0, 4).map((t, i, all) => <TrackRow key={`${t.id}-${i}`} track={t} index={i} list={all} showAlbum />)}
        </View>
      )}
      <Shelf title={tr('Écouté récemment')} items={h.recentlyPlayed} keyOf={(a) => a.id} render={(a, i) => <AlbumCard album={a} hasTVPreferredFocus={isTV && i === 0} />} />
      <Shelf title={tr('Vos playlists')} items={list(playlists.data)} keyOf={(p) => p.id} render={(p) => <PlaylistCard playlist={p} />} onMore={() => nav.setTab('library')} />
      <Shelf title={tr('Ajoutés récemment')} items={h.recentAlbums} keyOf={(a) => a.id} render={(a) => <AlbumCard album={a} />} onMore={() => nav.push({ name: 'albums', sort: 'added', title: tr('Ajoutés récemment') })} />
      <Shelf title={tr('Styles')} items={list(genres.data)} keyOf={(g) => g.name} itemWidth={tile} render={(g, i) => <GenreTile genre={g} index={i} width={tile} />} />
      <Shelf title={tr('À redécouvrir')} items={h.randomAlbums} keyOf={(a) => a.id} itemWidth={ALBUM_W} render={(a) => <AlbumCard album={a} />} />
    </ScrollView>
  );
}

function Quick({ icon, label, detail, onPress, first }: { icon: 'shuffle' | 'list'; label: string; detail: string; onPress: () => void; first?: boolean }) {
  return (
    <Focusable onPress={onPress} style={styles.quickItem} scale={1.03} hasTVPreferredFocus={isTV && first} accessibilityLabel={label}>
      <View style={styles.quickIcon}><Icon name={icon} size={20} color={colors.clap400} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.quickLabel} numberOfLines={1}>{label}</Text>
        <Text style={styles.quickDetail} numberOfLines={1}>{detail}</Text>
      </View>
    </Focusable>
  );
}

function Empty({ topInset }: { topInset: number }) {
  return (
    <View style={[styles.empty, { paddingTop: topInset }]}>
      <View style={styles.emptyIcon}><Icon name="music" size={30} color={colors.clap400} /></View>
      <Text style={styles.emptyTitle}>{tr('Pas encore de musique')}</Text>
      <Text style={styles.emptyText}>{tr('L’administrateur ajoute un dossier de musique dans les réglages du serveur (Bibliothèques, type « Musique »). Les morceaux apparaissent ici après le scan.')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: PAD, marginBottom: 18 },
  eyebrow: { color: colors.clap400, fontSize: T.caption, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase' },
  hello: { color: colors.white, fontSize: isTV ? 30 : 26, fontWeight: '900', letterSpacing: -0.6, marginTop: 2 },
  quick: { flexDirection: 'row', gap: 12, paddingHorizontal: PAD, marginBottom: 26 },
  quickItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: veil(0.07), borderWidth: 2, borderColor: 'transparent', maxWidth: isTV ? 320 : undefined },
  quickIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,106,77,0.15)', alignItems: 'center', justifyContent: 'center' },
  quickLabel: { color: colors.white, fontSize: T.small + 1, fontWeight: '800' },
  quickDetail: { color: colors.ink300, fontSize: T.caption + 0.5, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colors.ink950 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.ink800, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  emptyTitle: { color: colors.white, fontSize: 20, fontWeight: '800' },
  emptyText: { color: colors.ink300, fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 21, maxWidth: 420 },
});
