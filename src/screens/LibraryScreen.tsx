import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { api, list } from '../api';
import { Segmented } from '../components/common';
import { useTabBarScroll } from '../components/TabBar';
import { PromptSheet } from '../components/common';
import { PAD, T, TV_RAIL } from '../layout';
import { useNav, useRefreshKey } from '../nav';
import { colors } from '../theme';
import { Button, Focusable, Loading, isTV, useApi, useRefresh } from '../ui';
import { tr } from '../i18n';
import { useMiniSpace } from '../music/MiniPlayer';
import type { MusicAlbum, MusicArtist, MusicGenre, MusicPlaylist } from '../music/types';
import { AlbumCard, ArtistCard, GenreTile, PlaylistCard } from '../music/ui';

type View_ = 'albums' | 'artists' | 'playlists' | 'styles';
const SORTS = [
  { id: 'artist', label: tr('Artiste') }, { id: 'title', label: tr('Titre') }, { id: 'added', label: tr('Ajout') }, { id: 'year', label: tr('Année') },
];

/** Colonnes d'une grille selon la largeur de l'écran. */
function useColumns(min: number) {
  const { width } = useWindowDimensions();
  const avail = width - (isTV ? TV_RAIL + 48 * 2 : PAD * 2);
  const gap = isTV ? 18 : 14;
  const cols = Math.max(2, Math.floor((avail + gap) / (min + gap)));
  return { cols, size: Math.floor((avail - gap * (cols - 1)) / cols), gap };
}

/** Bibliothèque : albums, artistes, playlists et styles. */
export function LibraryScreen({ topInset, bottomInset }: { topInset: number; bottomInset: number }) {
  const [view, setView] = useState<View_>('albums');
  return (
    <View style={[styles.fill, { paddingTop: isTV ? 36 : topInset + 8, paddingLeft: isTV ? TV_RAIL + 48 - PAD : 0 }]}>
      <Text style={styles.title}>{tr('Bibliothèque')}</Text>
      <View style={{ paddingHorizontal: PAD, marginBottom: 14, maxWidth: 620 }}>
        <Segmented value={view} onChange={setView} options={[
          { value: 'albums', label: tr('Albums') }, { value: 'artists', label: tr('Artistes') },
          { value: 'playlists', label: tr('Playlists') }, { value: 'styles', label: tr('Styles') },
        ]} />
      </View>
      {view === 'albums' ? <Albums bottomInset={bottomInset} /> : view === 'artists' ? <Artists bottomInset={bottomInset} /> : view === 'playlists' ? <Playlists bottomInset={bottomInset} /> : <Styles bottomInset={bottomInset} />}
    </View>
  );
}

function Grid<T>({ data, render, keyOf, min, header, bottomInset }: { data: T[]; render: (x: T, size: number, i: number) => React.ReactElement; keyOf: (x: T) => string | number; min: number; header?: React.ReactElement; bottomInset: number }) {
  const { cols, size, gap } = useColumns(min);
  const onScroll = useTabBarScroll();
  const mini = useMiniSpace();
  return (
    <FlatList
      key={cols}
      data={data}
      numColumns={cols}
      keyExtractor={(x) => String(keyOf(x))}
      onScroll={onScroll}
      scrollEventThrottle={32}
      ListHeaderComponent={header}
      columnWrapperStyle={{ gap, paddingHorizontal: PAD }}
      contentContainerStyle={{ gap: gap + 6, paddingBottom: bottomInset + mini + 24 }}
      renderItem={({ item, index }) => render(item, size, index)}
      initialNumToRender={18}
    />
  );
}

/** Albums : triés par artiste, titre, date d'ajout ou année. */
function Albums({ bottomInset }: { bottomInset: number }) {
  const [sort, setSort] = useState('artist');
  const { data } = useApi<MusicAlbum[]>(`/api/music/albums?sort=${sort}`);
  const header = (
    <View style={styles.sorts}>
      {SORTS.map((s) => (
        <Focusable key={s.id} onPress={() => setSort(s.id)} style={[styles.chip, sort === s.id && styles.chipOn]} scale={1.05} accessibilityRole="button" accessibilityState={{ selected: sort === s.id }}>
          <Text style={[styles.chipText, sort === s.id && { color: colors.clap400 }]}>{s.label}</Text>
        </Focusable>
      ))}
    </View>
  );
  if (!data) return <Loading />;
  return <Grid data={data} keyOf={(a) => a.id} min={isTV ? 150 : 150} header={header} bottomInset={bottomInset} render={(a, size) => <AlbumCard album={a} width={size} />} />;
}

export function AlbumsScreenBody({ sort }: { sort: string }) {
  const { data } = useApi<MusicAlbum[]>(`/api/music/albums?sort=${sort}`);
  if (!data) return <Loading />;
  return <Grid data={data} keyOf={(a) => a.id} min={150} bottomInset={0} render={(a, size) => <AlbumCard album={a} width={size} />} />;
}

function Artists({ bottomInset }: { bottomInset: number }) {
  const { data } = useApi<MusicArtist[]>('/api/music/artists');
  if (!data) return <Loading />;
  return <Grid data={data} keyOf={(a) => a.id} min={isTV ? 130 : 100} bottomInset={bottomInset} render={(a, size) => <ArtistCard artist={a} width={size} />} />;
}

function Playlists({ bottomInset }: { bottomInset: number }) {
  const nav = useNav();
  const { data, reload } = useApi<MusicPlaylist[]>('/api/music/playlists');
  useRefresh(reload, useRefreshKey());
  const [naming, setNaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const create = async (name: string) => {
    setBusy(true); setError('');
    try {
      const p = await api<MusicPlaylist>('/api/music/playlists', { method: 'POST', body: { name } });
      setNaming(false);
      void reload();
      nav.push({ name: 'playlist', id: p.id });
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  if (!data) return <Loading />;
  const header = (
    <View style={styles.plHead}>
      <Button label={tr('Nouvelle playlist')} icon="plus" compact onPress={() => setNaming(true)} hasTVPreferredFocus={isTV} />
      <Button label={tr('Automatique')} icon="sparkles" variant="secondary" compact onPress={() => nav.push({ name: 'smartPlaylist' })} />
    </View>
  );
  return (
    <>
      {data.length ? <Grid data={data} keyOf={(p) => p.id} min={150} header={header} bottomInset={bottomInset} render={(p, size) => <PlaylistCard playlist={p} width={size} />} /> : (
        <View>{header}<Text style={styles.empty}>{tr('Pas encore de playlist. Créez-en une, ou ajoutez un morceau avec « ⋯ › Ajouter à une playlist ». Une playlist automatique se fait à partir d’un style.')}</Text></View>
      )}
      <PromptSheet visible={naming} title={tr('Nouvelle playlist')} placeholder={tr('Nom de la playlist')} confirm={tr('Créer')} busy={busy} error={error} onCancel={() => setNaming(false)} onConfirm={(v) => void create(v)} />
    </>
  );
}

function Styles({ bottomInset }: { bottomInset: number }) {
  const { data } = useApi<MusicGenre[]>('/api/music/genres');
  if (!data) return <Loading />;
  if (!list(data).length) return <Text style={styles.empty}>{tr('Aucun style trouvé dans les étiquettes de vos fichiers.')}</Text>;
  return <Grid data={data} keyOf={(g) => g.name} min={isTV ? 220 : 160} bottomInset={bottomInset} render={(g, size, i) => <GenreTile genre={g} index={i} width={size} />} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  title: { color: colors.white, fontSize: isTV ? 30 : 28, fontWeight: '900', letterSpacing: -0.6, paddingHorizontal: PAD, marginBottom: 14 },
  sorts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: PAD, marginBottom: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  chipOn: { backgroundColor: 'rgba(255,106,77,0.15)' },
  chipText: { color: colors.ink300, fontSize: T.small, fontWeight: '700' },
  plHead: { flexDirection: 'row', gap: 10, paddingHorizontal: PAD, marginBottom: 4 },
  empty: { color: colors.ink300, fontSize: T.body, lineHeight: 21, marginHorizontal: PAD, marginTop: 16, padding: 16, borderRadius: 16, backgroundColor: colors.ink900 },
});
