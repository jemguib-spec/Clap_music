import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { toast } from '../anim';
import { ScreenHeader, PromptSheet } from '../components/common';
import { showSheet } from '../components/ActionSheet';
import { PAD } from '../layout';
import { useNav, useRefreshKey } from '../nav';
import { colors } from '../theme';
import { ErrorView, Loading, forgetApi, isTV, useApi, useRefresh } from '../ui';
import { tr } from '../i18n';
import { DetailPage, RoundAction, detailStyles } from '../music/detail';
import { addToQueue, playTracks, toggle, usePlayer } from '../music/player';
import type { MusicAlbumDetail, MusicArtistDetail, MusicGenreDetail, MusicPlaylistDetail, MusicTrack } from '../music/types';
import { AlbumCard, ArtistCard, Cover, Mosaic, PlayBig, Shelf, TrackRow, minutes } from '../music/ui';
import { shuffleAll } from './HomeScreen';
import { AlbumsScreenBody } from './LibraryScreen';

const ART = isTV ? 220 : 230;

/** « Lecture » ou « Pause » selon que cette liste joue déjà. */
function PlayButton({ tracks, label = tr('Lecture') }: { tracks: MusicTrack[]; label?: string }) {
  const p = usePlayer();
  const mine = p.index >= 0 && tracks.some((t) => t.id === p.queue[p.index]?.id);
  return <PlayBig label={mine && p.playing ? tr('Pause') : label} icon={mine && p.playing ? 'pause' : 'play'} onPress={() => (mine ? toggle() : playTracks(tracks))} hasTVPreferredFocus={isTV} />;
}

export function AlbumScreen({ id }: { id: number }) {
  const nav = useNav();
  const { data: a, error, reload } = useApi<MusicAlbumDetail>(`/api/music/albums/${id}`);
  if (error) return <ErrorView message={error} onRetry={reload} />;
  if (!a) return <Loading />;
  const discs = new Set(a.tracks.map((t) => t.discNo ?? 1)).size > 1;
  return (
    <DetailPage
      art={<Cover path={a.cover} size={ART} radius={14} />}
      background={a.cover}
      eyebrow={tr('Album')}
      title={a.title}
      meta={[a.artist, a.year, a.genre, tr('{0} morceaux', [a.tracks.length]), minutes(a.duration)].filter(Boolean).join(' · ')}
      actions={<>
        <PlayButton tracks={a.tracks} />
        <RoundAction icon="shuffle" label={tr('Aléatoire')} onPress={() => playTracks(a.tracks, 0, { shuffle: true })} />
        <RoundAction icon="plus" label={tr('Ajouter à une playlist')} onPress={() => nav.push({ name: 'addToPlaylist', albumId: a.id, title: a.title })} />
        <RoundAction icon="more" label={tr('Plus d’actions')} onPress={() => showSheet({ title: a.title, subtitle: a.artist, actions: [
          { icon: 'list', label: tr('Ajouter à la file'), onPress: () => addToQueue(a.tracks) },
          { icon: 'user', label: tr('Voir l’artiste'), detail: a.artist, onPress: () => nav.push({ name: 'artist', id: a.artistId }) },
          ...(a.genre ? [{ icon: 'music' as const, label: tr('Style : {0}', [a.genre]), onPress: () => nav.push({ name: 'style', genre: a.genre! }) }] : []),
        ] })} />
      </>}
    >
      <View style={{ height: 20 }} />
      {a.tracks.map((t, i) => (
        <React.Fragment key={t.id}>
          {discs && (i === 0 || (a.tracks[i - 1]!.discNo ?? 1) !== (t.discNo ?? 1)) && <Text style={styles.disc}>{tr('Disque {0}', [t.discNo ?? 1])}</Text>}
          <TrackRow track={t} index={i} list={a.tracks} numbered />
        </React.Fragment>
      ))}
      {a.moreByArtist.length > 0 && <View style={{ marginTop: 28 }}><Shelf title={tr('Aussi de {0}', [a.artist])} items={a.moreByArtist} keyOf={(x) => x.id} render={(x) => <AlbumCard album={x} sub={x.year ? String(x.year) : ''} />} /></View>}
    </DetailPage>
  );
}

export function ArtistScreen({ id }: { id: number }) {
  const { data: r, error, reload } = useApi<MusicArtistDetail>(`/api/music/artists/${id}`);
  if (error) return <ErrorView message={error} onRetry={reload} />;
  if (!r) return <Loading />;
  return (
    <DetailPage
      round
      art={<Cover path={r.image ?? r.cover} size={200} round />}
      background={r.image ?? r.cover}
      eyebrow={tr('Artiste')}
      title={r.name}
      meta={r.albums.length > 1 ? tr('{0} albums', [r.albums.length]) : r.albums.length ? tr('1 album') : undefined}
      actions={<>
        <PlayButton tracks={r.topTracks} label={tr('Titres populaires')} />
        <RoundAction icon="shuffle" label={tr('Aléatoire')} onPress={() => void shuffleAll(`&artist=${r.id}`)} />
      </>}
    >
      {r.topTracks.length > 0 && <Text style={detailStyles.section}>{tr('Titres populaires')}</Text>}
      {r.topTracks.slice(0, 5).map((t, i) => <TrackRow key={t.id} track={t} index={i} list={r.topTracks} showAlbum />)}
      <View style={{ height: 24 }} />
      <Shelf title={tr('Albums')} items={r.albums} keyOf={(x) => x.id} render={(x) => <AlbumCard album={x} sub={x.year ? String(x.year) : ''} />} />
      <Shelf title={tr('Apparaît sur')} items={r.appearsOn} keyOf={(x) => x.id} render={(x) => <AlbumCard album={x} />} />
    </DetailPage>
  );
}

export function StyleScreen({ genre }: { genre: string }) {
  const nav = useNav();
  const { data: g, error, reload } = useApi<MusicGenreDetail>(`/api/music/genres/${encodeURIComponent(genre)}`);
  if (error) return <ErrorView message={error} onRetry={reload} />;
  if (!g) return <Loading />;
  const covers = g.albums.map((a) => a.cover).filter((c): c is string => !!c);
  return (
    <DetailPage
      art={<Mosaic covers={covers} size={ART} radius={14} />}
      background={covers[0]}
      eyebrow={tr('Style')}
      title={g.name}
      meta={[tr('{0} albums', [g.albums.length]), tr('{0} morceaux', [g.tracks]), minutes(g.duration)].join(' · ')}
      actions={<>
        <PlayBig label={tr('Lecture aléatoire')} icon="shuffle" onPress={() => void shuffleAll(`&genre=${encodeURIComponent(g.name)}`)} hasTVPreferredFocus={isTV} />
        <RoundAction icon="sparkles" label={tr('Créer une playlist automatique')} onPress={() => nav.push({ name: 'smartPlaylist', genre: g.name })} />
      </>}
    >
      <View style={{ height: 24 }} />
      <Shelf title={tr('Artistes')} items={g.artists} keyOf={(x) => x.id} render={(x) => <ArtistCard artist={x} />} />
      <Shelf title={tr('Albums')} items={g.albums} keyOf={(x) => x.id} render={(x) => <AlbumCard album={x} />} />
    </DetailPage>
  );
}

export function PlaylistScreen({ id }: { id: number }) {
  const nav = useNav();
  const path = `/api/music/playlists/${id}`;
  const { data: p, error, reload, setData } = useApi<MusicPlaylistDetail>(path);
  useRefresh(reload, useRefreshKey());
  const [renaming, setRenaming] = useState(false);
  if (error) return <ErrorView message={error} onRetry={reload} />;
  if (!p) return <Loading />;
  const manual = p.kind === 'manual';
  const changed = () => { forgetApi('/api/music/playlists'); nav.refresh(); };
  const reorder = async (from: number, to: number) => {
    const tracks = [...p.tracks];
    const [x] = tracks.splice(from, 1);
    tracks.splice(to, 0, x!);
    setData({ ...p, tracks });
    await api(`${path}/order`, { method: 'PUT', body: { entryIds: tracks.map((t) => t.entryId) } }).catch(() => {});
    changed();
  };
  const remove = () => Alert.alert(tr('Supprimer « {0} » ?', [p.name]), tr('Les morceaux restent dans votre bibliothèque.'), [
    { text: tr('Annuler'), style: 'cancel' },
    { text: tr('Supprimer'), style: 'destructive', onPress: async () => { await api(path, { method: 'DELETE' }); changed(); nav.pop(); } },
  ]);
  const more = () => showSheet({ title: p.name, actions: [
    ...(manual ? [{ icon: 'edit' as const, label: tr('Renommer'), onPress: () => setRenaming(true) }] : [{ icon: 'sparkles' as const, label: tr('Règles'), onPress: () => nav.push({ name: 'smartPlaylist', playlistId: p.id }) }]),
    { icon: 'users', label: p.shared ? tr('Ne plus partager') : tr('Partager avec les autres profils'), onPress: async () => { await api(path, { method: 'PATCH', body: { shared: !p.shared } }); toast(p.shared ? tr('Playlist privée') : tr('Playlist partagée')); void reload(); changed(); } },
    { icon: 'list', label: tr('Ajouter à la file'), onPress: () => addToQueue(p.tracks) },
    { icon: 'trash', label: tr('Supprimer'), danger: true, onPress: remove },
  ] });
  const extra = manual && p.mine ? (t: MusicTrack, i: number) => [
    ...(i > 0 ? [{ icon: 'arrowUp' as const, label: tr('Monter'), onPress: () => void reorder(i, i - 1) }] : []),
    ...(i < p.tracks.length - 1 ? [{ icon: 'arrowDown' as const, label: tr('Descendre'), onPress: () => void reorder(i, i + 1) }] : []),
    { icon: 'trash' as const, label: tr('Retirer de la playlist'), danger: true, onPress: async () => {
      setData({ ...p, tracks: p.tracks.filter((_, k) => k !== i) });
      await api(`${path}/tracks`, { method: 'DELETE', body: { entryIds: [t.entryId] } }).catch(() => {});
      changed();
    } },
  ] : undefined;
  const meta = [
    p.kind === 'smart' ? [tr('Automatique'), p.rules?.genres.join(', ')].filter(Boolean).join(' · ') : null,
    p.shared ? (p.mine ? tr('Partagée') : tr('Partagée avec vous')) : null,
    p.tracks.length > 1 ? tr('{0} morceaux', [p.tracks.length]) : p.tracks.length ? tr('1 morceau') : null,
    p.duration ? minutes(p.duration) : null,
  ].filter(Boolean).join(' · ');
  return (
    <>
      <DetailPage
        art={<Mosaic covers={p.covers} size={ART} smart={p.kind === 'smart'} radius={14} />}
        background={p.covers[0]}
        eyebrow={p.kind === 'smart' ? tr('Playlist automatique') : tr('Playlist')}
        title={p.name}
        meta={meta}
        actions={<>
          <PlayButton tracks={p.tracks} />
          <RoundAction icon="shuffle" label={tr('Aléatoire')} onPress={() => playTracks(p.tracks, 0, { shuffle: true })} />
          {p.mine && <RoundAction icon="more" label={tr('Plus d’actions')} onPress={more} />}
        </>}
      >
        <View style={{ height: 20 }} />
        {p.tracks.length ? p.tracks.map((t, i) => <TrackRow key={`${t.entryId ?? t.id}-${i}`} track={t} index={i} list={p.tracks} showAlbum extra={extra} />) : (
          <Text style={detailStyles.empty}>{manual ? tr('Playlist vide. Ajoutez des morceaux avec « ⋯ › Ajouter à une playlist », ou un album entier depuis sa page.') : tr('Aucun morceau ne correspond à ces règles pour l’instant.')}</Text>
        )}
      </DetailPage>
      <PromptSheet visible={renaming} title={tr('Renommer la playlist')} placeholder={p.name} confirm={tr('Renommer')} onCancel={() => setRenaming(false)}
        onConfirm={async (name) => { setRenaming(false); if (!name.trim()) return; await api(path, { method: 'PATCH', body: { name } }); void reload(); changed(); }} />
    </>
  );
}

/** Tous les albums (depuis « Tout voir »). */
export function AlbumsScreen({ sort = 'artist', title }: { sort?: string; title?: string }) {
  return (
    <View style={styles.fill}>
      <ScreenHeader title={title ?? tr('Albums')} />
      <AlbumsScreenBody sort={sort} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  disc: { color: colors.ink500, fontSize: 12, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase', paddingHorizontal: PAD, marginTop: 16, marginBottom: 4 },
});
