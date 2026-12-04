// Aperçu : react-native-track-player simulé (pas de son) ; la position avance comme pendant une vraie lecture.
const handlers = {};
let queue = [];
let index = -1;
let position = 0;
let playing = false;
let timer = null;
const emit = (type, data) => (handlers[type] ?? []).forEach((h) => h(data));
const tick = () => {
  if (!playing) return;
  position += 1;
  const t = queue[index];
  emit('playback-progress-updated', { position, duration: t?.duration ?? 0 });
  if (t && position >= t.duration) {
    if (index < queue.length - 1) { index++; position = 0; emit('playback-active-track-changed', { index }); }
    else { playing = false; emit('playback-state', { state: 'paused' }); emit('playback-queue-ended', {}); }
  }
};
const setPlaying = (on) => {
  playing = on;
  emit('playback-state', { state: on ? 'playing' : 'paused' });
  clearInterval(timer);
  if (on) timer = setInterval(tick, 1000);
};
const TrackPlayer = {
  setupPlayer: async () => {}, updateOptions: async () => {}, registerPlaybackService: () => {},
  addEventListener: (type, h) => { (handlers[type] ??= []).push(h); return { remove: () => {} }; },
  reset: async () => { queue = []; index = -1; position = 0; setPlaying(false); },
  add: async (tracks, at) => { const i = at ?? queue.length; queue.splice(i, 0, ...tracks); },
  remove: async (i) => { queue.splice(i, 1); },
  move: async (from, to) => { const [x] = queue.splice(from, 1); queue.splice(to, 0, x); },
  skip: async (i, at = 0) => { index = i; position = at; emit('playback-active-track-changed', { index }); emit('playback-progress-updated', { position, duration: queue[i]?.duration ?? 0 }); },
  skipToNext: async () => TrackPlayer.skip(Math.min(queue.length - 1, index + 1)),
  skipToPrevious: async () => TrackPlayer.skip(Math.max(0, index - 1)),
  play: async () => setPlaying(true), pause: async () => setPlaying(false),
  seekTo: async (s) => { position = s; emit('playback-progress-updated', { position, duration: queue[index]?.duration ?? 0 }); },
  setVolume: async () => {}, setRepeatMode: async () => {},
  getProgress: async () => ({ position, duration: queue[index]?.duration ?? 0 }),
};
export default TrackPlayer;
export const Event = {
  PlaybackActiveTrackChanged: 'playback-active-track-changed', PlaybackState: 'playback-state', PlaybackProgressUpdated: 'playback-progress-updated',
  PlaybackQueueEnded: 'playback-queue-ended', PlaybackError: 'playback-error', RemotePlay: 'remote-play', RemotePause: 'remote-pause',
  RemoteStop: 'remote-stop', RemoteNext: 'remote-next', RemotePrevious: 'remote-previous', RemoteSeek: 'remote-seek',
};
export const State = { Playing: 'playing', Paused: 'paused', Buffering: 'buffering', Loading: 'loading' };
export const Capability = {}; export const RepeatMode = { Off: 0, Track: 1, Queue: 2 };
export const AppKilledPlaybackBehavior = {};
