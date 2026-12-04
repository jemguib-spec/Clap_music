import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import { toast } from '../anim';
import { PromptSheet, ScreenHeader } from '../components/common';
import { TVField } from '../components/TVInput';
import { Icon } from '../icons';
import { PAD, T } from '../layout';
import { useNav } from '../nav';
import { colors, veil } from '../theme';
import { Button, Focusable, Loading, forgetApi, isTV, useApi } from '../ui';
import { tr } from '../i18n';
import type { MusicPlaylist, MusicPlaylistDetail, SmartOrder } from '../music/types';
import { Mosaic } from '../music/ui';

/** « Ajouter à une playlist » : vos playlists faites à la main, ou une nouvelle. */
export function AddToPlaylistScreen({ trackIds, albumId, title }: { trackIds?: number[]; albumId?: number; title: string }) {
  const nav = useNav();
  const { data } = useApi<MusicPlaylist[]>('/api/music/playlists');
  const [naming, setNaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const mine = (data ?? []).filter((p) => p.mine && p.kind === 'manual');
  const add = async (p: MusicPlaylist) => {
    setBusy(true);
    try {
      const r = await api<{ added: number }>(`/api/music/playlists/${p.id}/tracks`, { method: 'POST', body: { trackIds: trackIds ?? [], albumId } });
      forgetApi('/api/music/playlists');
      toast(r.added > 1 ? tr('{0} morceaux ajoutés à « {1} »', [r.added, p.name]) : tr('Ajouté à « {0} »', [p.name]), 'check');
      nav.refresh();
      nav.pop();
    } catch (e) { toast((e as Error).message); setBusy(false); }
  };
  const create = async (name: string) => {
    if (!name.trim()) return;
    setNaming(false);
    const p = await api<MusicPlaylist>('/api/music/playlists', { method: 'POST', body: { name, trackIds: trackIds ?? [] } });
    if (albumId) await add(p); else { forgetApi('/api/music/playlists'); toast(tr('Ajouté à « {0} »', [p.name]), 'check'); nav.refresh(); nav.pop(); }
  };
  return (
    <View style={styles.fill}>
      <ScreenHeader title={tr('Ajouter à une playlist')} subtitle={title} />
      {!data ? <Loading /> : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: 40, gap: 6 }}>
          <Focusable onPress={() => setNaming(true)} style={styles.row} scale={1.02} hasTVPreferredFocus={isTV} accessibilityLabel={tr('Nouvelle playlist…')}>
            <View style={styles.newIcon}><Icon name="plus" size={22} color={colors.clap400} /></View>
            <Text style={[styles.rowTitle, { color: colors.clap400 }]}>{tr('Nouvelle playlist…')}</Text>
          </Focusable>
          {mine.map((p) => (
            <Focusable key={p.id} onPress={() => !busy && void add(p)} style={styles.row} scale={1.02} accessibilityLabel={p.name}>
              <Mosaic covers={p.covers} size={52} radius={8} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{p.name}</Text>
                <Text style={styles.rowSub}>{p.trackCount > 1 ? tr('{0} morceaux', [p.trackCount]) : p.trackCount ? tr('1 morceau') : tr('Vide')}</Text>
              </View>
            </Focusable>
          ))}
        </ScrollView>
      )}
      <PromptSheet visible={naming} title={tr('Nouvelle playlist')} placeholder={tr('Nom de la playlist')} confirm={tr('Créer')} onCancel={() => setNaming(false)} onConfirm={(v) => void create(v)} />
    </View>
  );
}

const ORDERS: { value: SmartOrder; label: string }[] = [
  { value: 'random', label: tr('Mélangé à chaque écoute') },
  { value: 'plays', label: tr('Vos plus écoutés d’abord') },
  { value: 'added', label: tr('Derniers ajoutés d’abord') },
  { value: 'year', label: tr('Du plus récent au plus ancien') },
];

/** Playlist automatique : à partir d'un style (ou modifier les règles d'une playlist existante). */
export function SmartPlaylistScreen({ genre, playlistId }: { genre?: string; playlistId?: number }) {
  const existing = useApi<MusicPlaylistDetail>(playlistId ? `/api/music/playlists/${playlistId}` : null).data;
  if (playlistId && !existing) return <Loading />;
  return <SmartForm genre={genre} existing={existing} />;
}

function SmartForm({ genre, existing }: { genre?: string; existing: MusicPlaylistDetail | null }) {
  const nav = useNav();
  const genres = existing?.rules?.genres ?? (genre ? [genre] : []);
  const allGenres = useApi<{ name: string }[]>(genres.length ? null : '/api/music/genres').data ?? [];
  const [picked, setPicked] = useState<string[]>(genres);
  const [name, setName] = useState(existing?.name ?? (genre ? tr('{0} : le meilleur', [genre]) : ''));
  const [order, setOrder] = useState<SmartOrder>(existing?.rules?.order ?? 'random');
  const [limit, setLimit] = useState(existing?.rules?.limit ?? 100);
  const [from, setFrom] = useState(existing?.rules?.yearFrom ? String(existing.rules.yearFrom) : '');
  const [to, setTo] = useState(existing?.rules?.yearTo ? String(existing.rules.yearTo) : '');
  const [error, setError] = useState('');
  const save = async () => {
    setError('');
    const rules = { genres: picked, order, limit, yearFrom: Number(from) || null, yearTo: Number(to) || null };
    try {
      const p = existing
        ? await api<MusicPlaylist>(`/api/music/playlists/${existing.id}`, { method: 'PATCH', body: { name, rules } })
        : await api<MusicPlaylist>('/api/music/playlists', { method: 'POST', body: { name, kind: 'smart', rules } });
      forgetApi('/api/music/playlists');
      nav.refresh();
      if (existing) nav.pop(); else nav.replace({ name: 'playlist', id: p.id });
    } catch (e) { setError((e as Error).message); }
  };
  const field = (value: string, set: (v: string) => void, label: string, placeholder: string, kind: 'text' | 'number' = 'text') => isTV
    ? <TVField label={label} value={value} onChangeText={set} kind={kind} />
    : <TextInput value={value} onChangeText={(v) => set(kind === 'number' ? v.replace(/\D/g, '').slice(0, 4) : v)} placeholder={placeholder} placeholderTextColor={colors.ink500} keyboardType={kind === 'number' ? 'number-pad' : 'default'} style={styles.input} />;
  return (
    <View style={styles.fill}>
      <ScreenHeader title={existing ? tr('Modifier la playlist automatique') : tr('Playlist automatique')} subtitle={picked.join(' · ') || undefined} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: 40, maxWidth: 620, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>{tr('Elle se remplit toute seule avec la musique de ce style, et suit votre bibliothèque : un album ajouté y entre sans rien faire.')}</Text>
        {!genres.length && (
          <>
            <Text style={styles.label}>{tr('Styles')}</Text>
            <View style={styles.chips}>
              {allGenres.map((g) => {
                const on = picked.includes(g.name);
                return (
                  <Focusable key={g.name} onPress={() => setPicked(on ? picked.filter((x) => x !== g.name) : [...picked, g.name])} style={[styles.chip, on && styles.chipOn]} scale={1.05}>
                    <Text style={[styles.chipText, on && { color: colors.clap400 }]}>{g.name}</Text>
                  </Focusable>
                );
              })}
            </View>
          </>
        )}
        <Text style={styles.label}>{tr('Nom')}</Text>
        {field(name, setName, tr('Nom'), tr('Nom de la playlist'))}
        <Text style={styles.label}>{tr('Ordre')}</Text>
        {ORDERS.map((o) => (
          <Focusable key={o.value} onPress={() => setOrder(o.value)} style={[styles.option, order === o.value && styles.optionOn]} scale={1.02} accessibilityRole="radio" accessibilityState={{ checked: order === o.value }}>
            <View style={[styles.radio, order === o.value && styles.radioOn]} />
            <Text style={[styles.optionText, order === o.value && { color: colors.white }]}>{o.label}</Text>
          </Focusable>
        ))}
        <Text style={styles.label}>{tr('Morceaux')}</Text>
        <View style={styles.chips}>
          {[25, 50, 100, 200, 500].map((n) => (
            <Focusable key={n} onPress={() => setLimit(n)} style={[styles.chip, limit === n && styles.chipOn]} scale={1.05}>
              <Text style={[styles.chipText, limit === n && { color: colors.clap400 }]}>{n}</Text>
            </Focusable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Text style={styles.label}>{tr('De l’année')}</Text>{field(from, setFrom, tr('De l’année'), '1970', 'number')}</View>
          <View style={{ flex: 1 }}><Text style={styles.label}>{tr('À l’année')}</Text>{field(to, setTo, tr('À l’année'), '1989', 'number')}</View>
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Button label={existing ? tr('Enregistrer') : tr('Créer la playlist')} icon="sparkles" onPress={() => void save()} disabled={!name.trim() || (!picked.length && !from && !to)} style={{ marginTop: 24, alignSelf: 'flex-start' }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  newIcon: { width: 52, height: 52, borderRadius: 8, backgroundColor: 'rgba(255,106,77,0.14)', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: colors.white, fontSize: T.body + 1, fontWeight: '700' },
  rowSub: { color: colors.ink300, fontSize: T.small, marginTop: 2 },
  intro: { color: colors.ink300, fontSize: T.body, lineHeight: 21 },
  label: { color: colors.ink300, fontSize: T.small, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  input: { height: 48, borderRadius: 14, paddingHorizontal: 14, backgroundColor: veil(0.08), color: colors.white, fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: veil(0.07), borderWidth: 2, borderColor: 'transparent' },
  chipOn: { backgroundColor: 'rgba(255,106,77,0.16)' },
  chipText: { color: colors.ink100, fontSize: T.small + 0.5, fontWeight: '700' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 14, marginBottom: 4, borderWidth: 2, borderColor: 'transparent' },
  optionOn: { backgroundColor: 'rgba(255,106,77,0.13)' },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.ink500 },
  radioOn: { borderColor: colors.clap500, backgroundColor: colors.clap500 },
  optionText: { color: colors.ink300, fontSize: T.body },
  error: { color: colors.error, marginTop: 14 },
});
