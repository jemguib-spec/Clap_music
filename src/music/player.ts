import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, img, mediaHeaders, url } from '../api';
import { engine, type EngineTrack } from './engine';
import type { MusicTrack } from './types';

/**
 * Lecteur de musique de l'appli : une file d'attente, l'aléatoire, la répétition et la minuterie de sommeil.
 * Le son passe par le moteur natif (engine.ts) ; ici, l'état que les écrans affichent.
 * La file est gardée sur l'appareil : on la retrouve en rouvrant l'appli (sans relancer la lecture).
 */
export type Repeat = 'off' | 'all' | 'one';
export interface PlayerState {
  queue: MusicTrack[];
  index: number;
  playing: boolean;
  waiting: boolean;
  time: number;
  duration: number;
  shuffle: boolean;
  repeat: Repeat;
  error: string | null;
  /** Minuterie : heure d'arrêt (ms), ou arrêt à la fin du morceau. */
  sleepAt: number | null;
  sleepEndOfTrack: boolean;
  /** Diffusion en cours (Chromecast) : nom de l'appareil. */
  castDevice: string | null;
}

const KEY = 'clap:music-queue';
const QUALITY_KEY = 'clap:music-quality';
let state: PlayerState = {
  queue: [], index: -1, playing: false, waiting: false, time: 0, duration: 0, shuffle: false, repeat: 'off', error: null,
  sleepAt: null, sleepEndOfTrack: false, castDevice: null,
};
const listeners = new Set<() => void>();
const set = (patch: Partial<PlayerState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
export const getState = () => state;
export function usePlayer(): PlayerState {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, getState, getState);
}

// ---------- Qualité : fichier d'origine, ou converti en AAC (données mobiles) ----------
export type Quality = 'original' | '256' | '128';
let quality: Quality = 'original';
void AsyncStorage.getItem(QUALITY_KEY).then((q) => { if (q === '256' || q === '128') quality = q; });
export const getQuality = () => quality;
export function setQuality(q: Quality) { quality = q; void AsyncStorage.setItem(QUALITY_KEY, q); }

/** Formats lus tels quels : partout (MP3, AAC, FLAC, WAV), plus Opus, Vorbis et ALAC sur Android. */
const ANDROID_EXTRA = new Set(['opus', 'vorbis', 'alac']);
const playsDirect = (t: MusicTrack) => quality === 'original' && (t.direct || (Platform.OS === 'android' && ANDROID_EXTRA.has(t.codec ?? '')));
/** Morceau converti : la position affichée = offset + position du flux (le flux converti repart de 0). */
let offset = 0;
let keySeq = 0;
const keys = new WeakMap<MusicTrack, string>();
const keyOf = (t: MusicTrack) => { let k = keys.get(t); if (!k) { k = `${t.id}:${++keySeq}`; keys.set(t, k); } return k; };

function toEngine(t: MusicTrack, start = 0): EngineTrack {
  const direct = playsDirect(t);
  const bitrate = quality === 'original' ? 256 : Number(quality);
  return {
    key: keyOf(t),
    url: url(direct ? t.streamUrl : `${t.streamUrl}?format=aac&bitrate=${bitrate}${start > 0 ? `&start=${Math.floor(start)}` : ''}`),
    headers: mediaHeaders(),
    title: t.title, artist: t.artist, album: t.album, artwork: img(t.cover, 'w500'), duration: t.duration,
  };
}

// ---------- Événements du moteur ----------
let counted = false;
engine.on((e) => {
  if (e.type === 'index') {
    if (e.index !== state.index) { offset = 0; counted = false; }
    set({ index: e.index, time: offset, duration: state.queue[e.index]?.duration ?? 0, error: null });
    if (state.sleepEndOfTrack && e.index !== sleepTrackIndex) { engine.pause(); set({ sleepEndOfTrack: false }); }
    save();
  } else if (e.type === 'state') {
    set({ playing: e.playing, waiting: e.waiting });
    if (!e.playing) save();
  } else if (e.type === 'progress') {
    const time = offset + e.time;
    const cur = state.queue[state.index];
    // Écoute comptée après 30 secondes ou à la moitié du morceau (comme sur le site).
    if (!counted && cur && (time >= 30 || (cur.duration > 0 && time >= cur.duration / 2))) {
      counted = true;
      void api('/api/music/plays', { method: 'POST', body: { trackId: cur.id } }).catch(() => {});
    }
    set({ time, duration: cur?.duration || e.duration });
  } else if (e.type === 'ended') {
    set({ playing: false, sleepEndOfTrack: false });
  } else if (e.type === 'error') {
    set({ playing: false, waiting: false, error: e.message });
  }
});

// ---------- Commandes ----------
const shuffled = <T,>(list: T[]) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j]!, out[i]!]; }
  return out;
};
let original: MusicTrack[] | null = null;

async function start(queue: MusicTrack[], index: number, at = 0, autoplay = true) {
  offset = 0;
  counted = false;
  const cur = queue[index];
  if (cur && at > 0 && !playsDirect(cur)) offset = at;
  set({ queue, index, time: at, duration: cur?.duration ?? 0, waiting: autoplay, error: null });
  save();
  // Diffusion en cours : la nouvelle file part sur le Chromecast.
  if (remote && autoplay) { remote.jump(index); return; }
  await engine.setQueue(queue.map((t, i) => toEngine(t, i === index ? offset : 0)), index, playsDirect(cur!) ? at : 0, autoplay).catch((e) => set({ error: String(e?.message ?? e), waiting: false }));
}

/** Lance une liste (album, artiste, playlist) à partir d'un morceau, éventuellement mélangée. */
export function playTracks(tracks: MusicTrack[], from = 0, opts: { shuffle?: boolean } = {}) {
  if (!tracks.length) return;
  const shuffle = !!opts.shuffle;
  original = shuffle ? [...tracks] : null;
  let queue = [...tracks];
  let index = Math.max(0, Math.min(from, tracks.length - 1));
  if (shuffle) {
    const first = from > 0 ? tracks[index] : undefined;
    queue = shuffled(tracks.filter((x) => x !== first));
    if (first) queue.unshift(first);
    index = 0;
  }
  set({ shuffle });
  void start(queue, index);
}

/** « Lire ensuite » : juste après le morceau en cours. */
export function playNext(tracks: MusicTrack[]) {
  if (state.index < 0) return playTracks(tracks);
  const queue = [...state.queue];
  queue.splice(state.index + 1, 0, ...tracks);
  set({ queue });
  void engine.insert(tracks.map((t) => toEngine(t)), state.index + 1);
  save();
}

/** « Ajouter à la file » : à la fin. */
export function addToQueue(tracks: MusicTrack[]) {
  if (state.index < 0) return playTracks(tracks);
  set({ queue: [...state.queue, ...tracks] });
  void engine.insert(tracks.map((t) => toEngine(t)), state.queue.length - tracks.length);
  save();
}

export function removeAt(i: number) {
  if (i === state.index) {
    const queue = state.queue.filter((_, k) => k !== i);
    if (!queue.length) return clear();
    void start(queue, Math.min(i, queue.length - 1), 0, state.playing);
    return;
  }
  set({ queue: state.queue.filter((_, k) => k !== i), index: i < state.index ? state.index - 1 : state.index });
  void engine.remove(i);
  save();
}

export function move(from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= state.queue.length || to >= state.queue.length) return;
  const queue = [...state.queue];
  const [x] = queue.splice(from, 1);
  queue.splice(to, 0, x!);
  let index = state.index;
  if (from === index) index = to;
  else if (from < index && to >= index) index--;
  else if (from > index && to <= index) index++;
  set({ queue, index });
  void engine.move(from, to);
  save();
}

export function jump(i: number) {
  if (!state.queue[i]) return;
  if (remote) { remote.jump(i); return; }
  if (!engineLoaded) { void start(state.queue, i); return; }
  offset = 0;
  void engine.skip(i, true);
}

/** File reprise au démarrage : le moteur n'a encore rien, le premier appui la charge. */
let engineLoaded = false;
engine.on((e) => { if (e.type === 'index' || e.type === 'state') engineLoaded = true; });

export function toggle() {
  if (state.index < 0) return;
  if (remote) { remote.toggle(); return; }
  if (!engineLoaded) { void start(state.queue, state.index, state.time); return; }
  if (state.playing) engine.pause(); else engine.play();
}

export function next() {
  if (state.index < state.queue.length - 1) jump(state.index + 1);
  else if (state.repeat === 'all' && state.queue.length) jump(0);
}

/** Précédent : au début du morceau s'il joue depuis plus de 3 secondes, sinon le morceau d'avant. */
export function prev() {
  if (state.time > 3 || state.index === 0) seek(0);
  else jump(state.index - 1);
}

export function seek(sec: number) {
  const cur = state.queue[state.index];
  if (!cur) return;
  const t = Math.max(0, Math.min(sec, state.duration || sec));
  set({ time: t });
  if (remote) { remote.seek(t); return; }
  if (!engineLoaded) return;
  // Version convertie : le flux ne permet pas d'avancer, on le redemande à partir de la nouvelle position.
  if (!playsDirect(cur)) {
    offset = t;
    void engine.replace(state.index, toEngine(cur, t), state.playing);
    return;
  }
  engine.seek(t);
}

export function setShuffle(on: boolean) {
  const cur = state.queue[state.index];
  if (on) {
    original = [...state.queue];
    const rest = shuffled(state.queue.filter((_, i) => i !== state.index));
    const queue = cur ? [cur, ...rest] : rest;
    set({ shuffle: true });
    void start(queue, 0, state.time, state.playing);
  } else {
    const queue = original ?? state.queue;
    original = null;
    set({ shuffle: false });
    void start(queue, cur ? Math.max(0, queue.indexOf(cur)) : 0, state.time, state.playing);
  }
}

export function cycleRepeat() {
  const repeat: Repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
  set({ repeat });
  engine.setRepeat(repeat);
  save();
}

export function clear() {
  engine.stop();
  engineLoaded = false;
  original = null;
  setSleepTimer(null);
  set({ queue: [], index: -1, playing: false, waiting: false, time: 0, duration: 0 });
  void AsyncStorage.removeItem(KEY);
}

// ---------- Minuterie de sommeil ----------
let sleepTimer: ReturnType<typeof setTimeout> | null = null;
let fadeTimer: ReturnType<typeof setInterval> | null = null;
let sleepTrackIndex = -1;
/** Arrête la musique dans `minutes` minutes (le son baisse pendant les 10 dernières secondes), à la fin du morceau, ou annule. */
export function setSleepTimer(minutes: number | 'track' | null) {
  if (sleepTimer) clearTimeout(sleepTimer);
  if (fadeTimer) clearInterval(fadeTimer);
  sleepTimer = fadeTimer = null;
  engine.setVolume(1);
  if (minutes === 'track') { sleepTrackIndex = state.index; set({ sleepAt: null, sleepEndOfTrack: true }); return; }
  if (!minutes) { set({ sleepAt: null, sleepEndOfTrack: false }); return; }
  const at = Date.now() + minutes * 60_000;
  set({ sleepAt: at, sleepEndOfTrack: false });
  sleepTimer = setTimeout(() => {
    let v = 1;
    fadeTimer = setInterval(() => {
      v = Math.max(0, v - 0.05);
      engine.setVolume(v);
      if (v <= 0) {
        if (fadeTimer) clearInterval(fadeTimer);
        engine.pause();
        engine.setVolume(1);
        set({ sleepAt: null });
      }
    }, 500);
  }, Math.max(0, at - Date.now() - 10_000));
}

// ---------- Diffusion (Chromecast) : le lecteur affiche l'appareil, castAndroid.tsx pilote ----------
interface RemoteControl { toggle: () => void; seek: (t: number) => void; jump: (i: number) => void }
let remote: RemoteControl | null = null;
export const setRemoteControl = (r: RemoteControl | null) => { remote = r; };
export function setCastDevice(castDevice: string | null) {
  if (castDevice != null && state.castDevice == null && engineLoaded) engine.pause();
  set({ castDevice });
}
/** Fin de la diffusion : le téléphone reprend là où le Chromecast s'est arrêté, en pause. */
export function resumeLocal(index: number, time: number) {
  if (index < 0 || !state.queue[index]) return;
  void start(state.queue, index, time, false);
}
/** Position et état lus sur le Chromecast pendant la diffusion. */
export const setRemote = (patch: Partial<Pick<PlayerState, 'time' | 'playing' | 'waiting' | 'index'>>) => set(patch);

// ---------- File gardée sur l'appareil ----------
let saveTimer: ReturnType<typeof setTimeout> | null = null;
function save() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (state.index < 0) return;
    void AsyncStorage.setItem(KEY, JSON.stringify({ queue: state.queue.slice(0, 500), index: state.index, time: Math.floor(state.time), shuffle: state.shuffle, repeat: state.repeat }));
  }, 400);
}
/** Reprend la dernière file (sans lancer la lecture). */
export async function restoreQueue() {
  if (state.index >= 0) return;
  try {
    const s = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');
    if (!s || !Array.isArray(s.queue) || !s.queue.length) return;
    const index = Math.min(Math.max(0, Number(s.index) || 0), s.queue.length - 1);
    set({ queue: s.queue, index, time: Number(s.time) || 0, duration: s.queue[index]?.duration ?? 0, shuffle: !!s.shuffle, repeat: ['off', 'all', 'one'].includes(s.repeat) ? s.repeat : 'off' });
  } catch { /* file illisible */ }
}
