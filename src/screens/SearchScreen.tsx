import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { TVField } from '../components/TVInput';
import { useTabBarScroll } from '../components/TabBar';
import { Icon } from '../icons';
import { PAD, T, TV_RAIL } from '../layout';
import { colors, veil } from '../theme';
import { isTV, useApi } from '../ui';
import { tr } from '../i18n';
import { useMiniSpace } from '../music/MiniPlayer';
import type { MusicGenre, MusicSearch } from '../music/types';
import { AlbumCard, ArtistCard, GenreTile, SectionTitle, Shelf, TrackRow } from '../music/ui';

/** Recherche : artistes, albums et morceaux, sans tenir compte des accents ; les styles en attendant la frappe. */
export function SearchScreen({ topInset, bottomInset }: { topInset: number; bottomInset: number }) {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const onScroll = useTabBarScroll();
  const mini = useMiniSpace();
  useEffect(() => { const h = setTimeout(() => setQuery(q.trim()), 250); return () => clearTimeout(h); }, [q]);
  const { data, loading } = useApi<MusicSearch>(query.length >= 2 ? `/api/music/search?q=${encodeURIComponent(query)}` : null);
  const genres = useApi<MusicGenre[]>('/api/music/genres').data ?? [];
  const nothing = data && !data.artists.length && !data.albums.length && !data.tracks.length;
  return (
    <ScrollView onScroll={onScroll} scrollEventThrottle={32} keyboardShouldPersistTaps="handled" style={styles.fill}
      contentContainerStyle={{ paddingTop: isTV ? 36 : topInset + 8, paddingBottom: bottomInset + mini + 24, paddingLeft: isTV ? TV_RAIL + 48 - PAD : 0 }}>
      <Text style={styles.title}>{tr('Recherche')}</Text>
      <View style={{ paddingHorizontal: PAD, marginBottom: 20, maxWidth: 620 }}>
        {isTV ? <TVField label={tr('Artiste, album, morceau…')} value={q} onChangeText={setQ} hasTVPreferredFocus /> : (
          <View style={styles.field}>
            <Icon name="search" size={18} color={colors.ink500} />
            <TextInput value={q} onChangeText={setQ} placeholder={tr('Artiste, album, morceau…')} placeholderTextColor={colors.ink500} style={styles.input} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
          </View>
        )}
      </View>
      {query.length < 2 ? (
        <>
          <SectionTitle title={tr('Parcourir les styles')} />
          <View style={styles.genres}>{genres.map((g, i) => <GenreTile key={g.name} genre={g} index={i} width={isTV ? 220 : 165} />)}</View>
        </>
      ) : nothing ? <Text style={styles.empty}>{tr('Rien trouvé pour « {0} ».', [query])}</Text> : data ? (
        <>
          {data.tracks.length > 0 && (
            <View style={{ marginBottom: 24 }}>
              <SectionTitle title={tr('Morceaux')} />
              {data.tracks.slice(0, 8).map((t, i) => <TrackRow key={t.id} track={t} index={i} list={data.tracks} showAlbum />)}
            </View>
          )}
          <Shelf title={tr('Artistes')} items={data.artists} keyOf={(a) => a.id} render={(a) => <ArtistCard artist={a} />} />
          <Shelf title={tr('Albums')} items={data.albums} keyOf={(a) => a.id} render={(a) => <AlbumCard album={a} />} />
        </>
      ) : loading ? null : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  title: { color: colors.white, fontSize: isTV ? 30 : 28, fontWeight: '900', letterSpacing: -0.6, paddingHorizontal: PAD, marginBottom: 14 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: 16, paddingHorizontal: 14, backgroundColor: veil(0.08) },
  input: { flex: 1, color: colors.white, fontSize: 16, padding: 0 },
  genres: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: PAD },
  empty: { color: colors.ink300, fontSize: T.body, textAlign: 'center', marginTop: 40 },
});
