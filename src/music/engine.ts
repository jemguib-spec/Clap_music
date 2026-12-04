import TrackPlayer, { AppKilledPlaybackBehavior, Capability, Event, RepeatMode, State } from 'react-native-track-player';

/**
 * Moteur de lecture natif : react-native-track-player (lecture en arrière-plan, écran verrouillé, casque
 * Bluetooth, notification Android, centre de contrôle et AirPlay sur iPhone). La file vit dans le moteur,
 * pour que « suivant » marche aussi écran éteint ; player.ts garde la même file côté interface.
 * L'aperçu dans le navigateur remplace ce fichier (preview/stubs/engine.js).
 */
export interface EngineTrack {
  /** Clé unique dans la file (un même morceau peut y être deux fois). */
  key: string;
  url: string;
  headers: Record<string, string>;
  title: string; artist: string; album: string; artwork?: string; duration: number;
}
export type EngineEvent =
  | { type: 'index'; index: number }
  | { type: 'state'; playing: boolean; waiting: boolean }
  | { type: 'progress'; time: number; duration: number }
  | { type: 'ended' }
  | { type: 'error'; message: string };
export interface Engine {
  setup(): Promise<void>;
  setQueue(tracks: EngineTrack[], index: number, at: number, autoplay: boolean): Promise<void>;
  insert(tracks: EngineTrack[], at: number): Promise<void>;
  remove(index: number): Promise<void>;
  move(from: number, to: number): Promise<void>;
  /** Remplace le morceau en cours (version convertie qui repart d'une autre position). */
  replace(index: number, track: EngineTrack, autoplay: boolean): Promise<void>;
  skip(index: number, autoplay: boolean): Promise<void>;
  play(): void; pause(): void; seek(sec: number): void; stop(): void;
  setVolume(v: number): void;
  setRepeat(mode: 'off' | 'all' | 'one'): void;
  on(cb: (e: EngineEvent) => void): () => void;
}

let ready: Promise<void> | null = null;
const listeners = new Set<(e: EngineEvent) => void>();
const emit = (e: EngineEvent) => listeners.forEach((l) => l(e));
const toNative = (t: EngineTrack) => ({ id: t.key, url: t.url, headers: t.headers, title: t.title, artist: t.artist, album: t.album, artwork: t.artwork, duration: t.duration });

export const engine: Engine = {
  setup() {
    ready ??= (async () => {
      await TrackPlayer.setupPlayer({ autoHandleInterruptions: true });
      await TrackPlayer.updateOptions({
        capabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext, Capability.SkipToPrevious, Capability.SeekTo, Capability.Stop],
        compactCapabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext],
        progressUpdateEventInterval: 1,
        android: { appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification },
      });
      TrackPlayer.addEventListener(Event.PlaybackActiveTrackChanged, (e) => { if (e.index != null) emit({ type: 'index', index: e.index }); });
      TrackPlayer.addEventListener(Event.PlaybackState, (e) => emit({ type: 'state', playing: e.state === State.Playing, waiting: e.state === State.Buffering || e.state === State.Loading }));
      TrackPlayer.addEventListener(Event.PlaybackProgressUpdated, (e) => emit({ type: 'progress', time: e.position, duration: e.duration }));
      TrackPlayer.addEventListener(Event.PlaybackQueueEnded, () => emit({ type: 'ended' }));
      TrackPlayer.addEventListener(Event.PlaybackError, (e) => emit({ type: 'error', message: e.message }));
    })();
    return ready;
  },
  async setQueue(tracks, index, at, autoplay) {
    await engine.setup();
    await TrackPlayer.reset();
    await TrackPlayer.add(tracks.map(toNative));
    await TrackPlayer.skip(index, at);
    if (autoplay) await TrackPlayer.play();
  },
  async insert(tracks, at) { await TrackPlayer.add(tracks.map(toNative), at); },
  async remove(index) { await TrackPlayer.remove(index); },
  async move(from, to) { await TrackPlayer.move(from, to); },
  async replace(index, track, autoplay) {
    await TrackPlayer.add([toNative(track)], index + 1);
    await TrackPlayer.skip(index + 1);
    await TrackPlayer.remove(index);
    if (autoplay) await TrackPlayer.play();
  },
  async skip(index, autoplay) { await TrackPlayer.skip(index); if (autoplay) await TrackPlayer.play(); },
  play: () => void TrackPlayer.play(),
  pause: () => void TrackPlayer.pause(),
  seek: (sec) => void TrackPlayer.seekTo(sec),
  stop: () => void TrackPlayer.reset(),
  setVolume: (v) => void TrackPlayer.setVolume(v),
  setRepeat: (mode) => void TrackPlayer.setRepeatMode(mode === 'one' ? RepeatMode.Track : mode === 'all' ? RepeatMode.Queue : RepeatMode.Off),
  on(cb) { listeners.add(cb); return () => listeners.delete(cb); },
};

/** Service de lecture (appelé par index.js) : boutons de l'écran verrouillé, du casque et de la notification. */
export async function playbackService() {
  TrackPlayer.addEventListener(Event.RemotePlay, () => void TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => void TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteStop, () => void TrackPlayer.reset());
  TrackPlayer.addEventListener(Event.RemoteNext, () => void TrackPlayer.skipToNext());
  TrackPlayer.addEventListener(Event.RemotePrevious, async () => {
    const { position } = await TrackPlayer.getProgress();
    if (position > 3) await TrackPlayer.seekTo(0); else await TrackPlayer.skipToPrevious();
  });
  TrackPlayer.addEventListener(Event.RemoteSeek, (e) => void TrackPlayer.seekTo(e.position));
}
