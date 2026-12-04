/**
 * Aperçu de l'appli dans un navigateur : un faux serveur Clap répond aux appels de l'API musique,
 * pour voir les écrans (téléphone, tablette, télé ; clair ou sombre) sans appareil.
 * Paramètres : ?tv=1  ?theme=light|dark  ?tab=library|search|account  ?open=album:3|artist:2|playlist:4|style:Jazz|nowPlaying|queue
 *   ?playing=1 (une file en cours)  ?off=1 (musique désactivée sur le serveur)  ?login=1  ?profiles=1
 */
import { AppRegistry, DeviceEventEmitter, Platform } from 'react-native';
import fx from './music-fixtures.json';

const q = new URLSearchParams(location.search);
(Platform as { isTV?: boolean }).isTV = q.get('tv') === '1';
if (q.get('setup')) localStorage.removeItem('clap:server'); else localStorage.setItem('clap:server', location.origin);
localStorage.setItem('clap:theme', q.get('theme') ?? 'dark');
const f = fx as any;
const user = { id: 1, username: 'Jérémie', isAdmin: true, profileCount: q.get('profiles') ? 3 : 1, locked: !!q.get('profiles'), avatar: { color: 'amber' } };
// Une file en cours : l'album « Minuit Électrique », au 2e morceau.
if (q.get('playing')) {
  const album = Object.values(f.albums as Record<string, any>).find((a: any) => a.title === 'Minuit Électrique') as any;
  localStorage.setItem('clap:music-queue', JSON.stringify({ queue: album.tracks.concat(f.tracks.slice(0, 8)), index: 1, time: 2, shuffle: false, repeat: 'off' }));
} else localStorage.removeItem('clap:music-queue');
const routes: [RegExp, (m: RegExpMatchArray) => unknown][] = [
  [/^\/api\/status/, () => ({ user: q.get('login') ? null : user, setupRequired: false, version: 'aperçu', features: { music: !q.get('off') } })],
  [/^\/api\/profiles$/, () => [
    { ...user, active: true, avatar: { color: 'amber', art: 'renard' } },
    { id: 2, username: 'Léa', avatar: { color: 'sky' }, hasPin: true },
    { id: 3, username: 'Tom', avatar: { color: 'pink', art: 'koala' }, kid: true },
    { id: 4, username: 'Mamie', avatar: { color: 'teal', icon: '🦉' } },
  ]],
  [/^\/api\/profiles\/wall/, () => Object.values(f.albums).map((a: any) => ({ kind: 'movie', id: a.id, posterPath: a.cover }))],
  [/^\/api\/v1\/auth\/pair\/poll/, () => ({ status: 'pending' })],
  [/^\/api\/v1\/auth\/pair/, () => ({ ticket: 't', code: 'K7QM-3XPA', path: '/appairer?code=K7QM3XPA', expiresAt: Date.now() + 600000 })],
  [/^\/api\/account\/devices/, () => [
    { id: 1, device: 'Clap Musique · Google Pixel 8', profile: 'Jérémie', current: true, app: true, lastSeen: Date.now() },
    { id: 2, device: 'Clap Musique · TV Sony BRAVIA', profile: 'Jérémie', app: true, lastSeen: Date.now() - 2 * 3600000 },
  ]],
  [/^\/api\/account\/2fa/, () => ({ enabled: false, backupCodesLeft: 0 })],
  [/^\/api\/music\/home/, () => f.home],
  [/^\/api\/music\/recent/, () => f.recent],
  [/^\/api\/music\/playlists\/(\d+)/, (m) => f.playlistDetail[m[1]!]],
  [/^\/api\/music\/playlists/, () => f.playlists],
  [/^\/api\/music\/genres\/([^?]+)/, (m) => f.genreDetail[decodeURIComponent(m[1]!).toLowerCase()]],
  [/^\/api\/music\/genres/, () => f.genres],
  [/^\/api\/music\/albums\/(\d+)/, (m) => f.albums[m[1]!]],
  [/^\/api\/music\/albums\?sort=(\w+)/, (m) => [...f.albumsList].sort((a: any, b: any) => (m[1] === 'year' ? (b.year ?? 0) - (a.year ?? 0) : m[1] === 'title' ? a.title.localeCompare(b.title) : m[1] === 'added' ? b.id - a.id : 0))],
  [/^\/api\/music\/artists\/(\d+)/, (m) => f.artistDetail[m[1]!]],
  [/^\/api\/music\/artists/, () => f.artists],
  [/^\/api\/music\/tracks/, () => [...f.tracks].sort(() => Math.random() - 0.5)],
  [/^\/api\/music\/search/, () => f.search],
];
const realFetch = window.fetch.bind(window);
window.fetch = (async (input: RequestInfo, init?: RequestInit) => {
  const u = new URL(typeof input === 'string' ? input : input.url, location.origin);
  if (u.pathname.startsWith('/api/') && !u.pathname.startsWith('/api/image')) {
    const path = u.pathname + u.search;
    const hit = routes.find(([re]) => re.test(path));
    await new Promise((r) => setTimeout(r, 30));
    if (!hit) return new Response(JSON.stringify({ ok: true }), { status: 200 });
    const body = hit[1](path.match(hit[0])!);
    if (typeof body === 'string') return new Response(body, { status: 200, headers: { 'Content-Type': 'text/vtt' } });
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  return realFetch(input, init);
}) as typeof fetch;

// Ouvre directement un onglet ou un écran (pour les captures).
if (q.get('idle')) (window as any).__clapIdleMs = Number(q.get('idle'));
// Télé : les flèches, Entrée et Retour arrière du clavier jouent le rôle de la télécommande (événements « onHWKeyEvent »).
if (q.get('tv') === '1') {
  const keys: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'select', ' ': 'playPause' };
  window.addEventListener('keydown', (e) => { const k = keys[e.key]; if (k) DeviceEventEmitter.emit('onHWKeyEvent', { eventType: k, eventKeyAction: 0 }); });
}
(window as any).__clapStart = { tab: q.get('tab'), open: q.get('open') };

// eslint-disable-next-line @typescript-eslint/no-var-requires
// Langue : français par défaut dans l'aperçu (?lang=en pour l'anglais).
try { localStorage.setItem('clap:lang', q.get('lang') === 'en' ? 'en' : 'fr'); } catch { /* stockage bloqué */ }
require('../index.js');
const root = document.getElementById('root')!;
AppRegistry.runApplication('ClapApp', { rootTag: root });
