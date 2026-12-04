import React, { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { CastButton, MediaPlayerState, useCastDevice, useMediaStatus, useRemoteMediaClient, useStreamPosition } from 'react-native-google-cast';
import { api, url } from '../api';
import { colors } from '../theme';
import { getState, resumeLocal, setCastDevice, setRemote, setRemoteControl } from './player';

/** Réponse de POST /api/music/cast/:id : une adresse signée que le Chromecast lit sans cookie ni en-tête. */
interface CastPlan { url: string; contentType: string; duration: number; title: string; artist: string; album: string; imageUrl: string | null }

/** Android : bouton Google Cast (il n'apparaît que si un Chromecast est sur le réseau). */
export function AndroidCastButton() {
  return <CastButton style={styles.button} tintColor={colors.white} />;
}

/** Morceaux envoyés d'un coup au Chromecast (la suite part quand il arrive au bout). */
const BATCH = 25;

/**
 * Dès qu'une session Chromecast s'ouvre : la lecture du téléphone s'arrête et la file part sur le Chromecast,
 * à la même position. Les commandes du lecteur pilotent alors le Chromecast ; à la fin de la session,
 * le téléphone reprend (en pause) là où le Chromecast s'est arrêté.
 */
export function ChromecastBridge() {
  const client = useRemoteMediaClient();
  const device = useCastDevice();
  const status = useMediaStatus();
  const position = useStreamPosition(1);
  const base = useRef(0);
  const last = useRef({ index: -1, time: 0 });

  const load = async (from: number, at: number) => {
    if (!client) return;
    const s = getState();
    base.current = from;
    const tracks = s.queue.slice(from, from + BATCH);
    const plans = await Promise.all(tracks.map((t) => api<CastPlan>(`/api/music/cast/${t.id}`, { method: 'POST' }).catch(() => null)));
    const items = plans.flatMap((pl, k) => (pl ? [{
      autoplay: true,
      mediaInfo: {
        contentUrl: url(pl.url), contentType: pl.contentType, streamDuration: pl.duration,
        customData: { qi: from + k },
        metadata: { type: 'musicTrack' as const, title: pl.title, artist: pl.artist, albumTitle: pl.album, images: pl.imageUrl ? [{ url: url(pl.imageUrl) }] : [] },
      },
    }] : []));
    if (!items.length) return;
    await client.loadMedia({ queueData: { items, startIndex: 0 }, startTime: at, autoplay: true }).catch(() => {});
  };

  // Session ouverte ou fermée.
  useEffect(() => {
    if (!client) {
      if (getState().castDevice != null) { setRemoteControl(null); setCastDevice(null); resumeLocal(last.current.index, last.current.time); }
      return;
    }
    const s = getState();
    setCastDevice(device?.friendlyName ?? '');
    setRemoteControl({
      toggle: () => void (status?.playerState === MediaPlayerState.PLAYING ? client.pause() : client.play()),
      seek: (t) => void client.seek({ position: t }),
      jump: (i) => void load(i, 0),
    });
    if (s.index >= 0) void load(s.index, s.time);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client]);

  // Ce que joue le Chromecast : morceau, position, lecture ou pause.
  useEffect(() => {
    if (!client || !status) return;
    const qi = Number((status.mediaInfo?.customData as { qi?: number } | undefined)?.qi);
    const index = Number.isInteger(qi) ? qi : getState().index;
    const time = position ?? 0;
    last.current = { index, time };
    setRemote({
      index, time,
      playing: status.playerState === MediaPlayerState.PLAYING,
      waiting: status.playerState === MediaPlayerState.BUFFERING || status.playerState === MediaPlayerState.LOADING,
    });
    // Bout du lot atteint : la suite de la file part sur le Chromecast.
    const q = getState().queue;
    if (status.playerState === MediaPlayerState.IDLE && index === base.current + BATCH - 1 && index < q.length - 1) void load(index + 1, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, status, position]);

  return null;
}

const styles = StyleSheet.create({
  button: { width: 38, height: 38 },
});
