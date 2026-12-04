import { PixelRatio, Platform } from 'react-native';
import { clearSessionCookie, setSessionCookie } from './cookies';
import { dropKept } from './apiStore';
import { getToken, setToken } from './storage';
import { tr, tServer } from './i18n';

export const APP_VERSION = '1.0.0';
export const USER_AGENT = `ClapMusique/${APP_VERSION} (${Platform.isTV ? 'TV' : Platform.OS === 'ios' ? 'iOS' : 'Mobile'})`;

export class ApiError extends Error {
  constructor(public status: number, message: string, public data: Record<string, unknown> = {}) {
    super(message);
  }
}

let server = '';
let token: string | null = null;
type Listener = (event: 'logout' | 'locked') => void;
const listeners = new Set<Listener>();

/** Adresse du serveur utilisé par toutes les requêtes (« https://clap.mondomaine.fr »). */
export const setApiServer = (s: string) => { server = s.replace(/\/+$/, ''); };
export const getApiServer = () => server;

/** En-tête du jeton d'appli, quand l'appli en a un pour ce serveur. */
const bearer = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});

/** Relit le jeton d'appli gardé pour ce serveur (au démarrage, ou après un changement de serveur). */
export async function loadApiToken() {
  token = await getToken(server);
  if (token) await setSessionCookie(server, token);
}

/** Nouveau jeton d'appli reçu à la connexion : gardé sur l'appareil et utilisé par toutes les requêtes. */
export async function saveApiToken(t: string) {
  token = t;
  await Promise.all([setToken(server, t), setSessionCookie(server, t)]);
}

/** Déconnexion : rend le jeton au serveur (même injoignable, l'appareil l'oublie), puis l'efface. */
export async function signOut() {
  if (token) await api('/api/v1/auth/token', { method: 'DELETE', timeout: 6000 }).catch(() => undefined);
  token = null;
  dropKept();
  await Promise.all([setToken(server, null), clearSessionCookie(server)]);
}

/** Session expirée (401) ou profil verrouillé (423) : l'appli revient à la connexion ou au choix du profil. */
export function onSessionEvent(l: Listener) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

/** Adresse complète d'un chemin du serveur (« /api/stream/movie/3 »). */
export const url = (path: string) => (/^https?:\/\//.test(path) ? path : server + (path.startsWith('/') ? path : `/${path}`));

/** En-têtes à joindre aux vidéos (lecteur, bande-annonce, vignettes) : le jeton d'appli. */
export const mediaHeaders = (): Record<string, string> => ({ 'User-Agent': USER_AGENT, ...bearer() });

/** Envoie une requête au serveur Clap, avec le jeton d'appli. Pas d'en-tête Origin : le serveur accepte les appels des applis. */
async function send(path: string, init: { method?: string; body?: unknown; timeout?: number }, extra: Record<string, string> = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init.timeout ?? 20000);
  try {
    return await fetch(url(path), {
      method: init.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
        ...bearer(),
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...extra,
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: 'include',
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, tr('Le serveur Clap ne répond pas. Vérifiez qu’il est allumé et que cet appareil est connecté à Internet.'));
  } finally {
    clearTimeout(timer);
  }
}

/** Lit la réponse JSON ; une erreur devient une ApiError (et prévient l'appli d'une session expirée ou d'un profil verrouillé). */
async function read<T>(res: Response, path: string): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    // Codes stables de l'API v1 (« unauthorized », « profile_locked »), sinon le statut HTTP (serveur plus ancien).
    const code = typeof data.code === 'string' ? data.code : res.status === 401 ? 'unauthorized' : res.status === 423 ? 'profile_locked' : '';
    const signingIn = path.startsWith('/api/login') || path.startsWith('/api/v1/auth/') || path.startsWith('/api/auth/');
    if (code === 'unauthorized' && !signingIn) listeners.forEach((l) => l('logout'));
    if (code === 'profile_locked') listeners.forEach((l) => l('locked'));
    const message = typeof data.error === 'string' ? tServer(data.error) : tr('Erreur du serveur ({0})', [res.status]);
    throw new ApiError(res.status, message, data);
  }
  return data as T;
}

/** Requête JSON vers le serveur Clap. */
export async function api<T>(path: string, init: { method?: string; body?: unknown; timeout?: number } = {}): Promise<T> {
  return read<T>(await send(path, init), path);
}

/**
 * Lecture conditionnelle : avec l'empreinte (ETag) d'une réponse déjà gardée, le serveur répond « rien de neuf »
 * (304) au lieu de tout renvoyer ; on reçoit alors `null`. Sinon, la nouvelle réponse et son empreinte.
 */
export async function apiIfChanged<T>(path: string, etag?: string): Promise<{ data: T; etag: string | null } | null> {
  const res = await send(path, {}, etag ? { 'If-None-Match': etag } : {});
  if (etag && res.status === 304) return null;
  return { data: await read<T>(res, path), etag: res.headers.get('ETag') };
}

/**
 * Image à la bonne taille pour sa place à l'écran (largeur en points × densité de l'écran) :
 * une affiche de 80 points sur une télé ne charge pas une image de 500 pixels. Moins de données,
 * moins de mémoire, un défilement plus fluide.
 */
const SIZES = [['w185', 185], ['w342', 342], ['w500', 500], ['w780', 780], ['w1280', 1280]] as const;
export function imgFit(p: string | null | undefined, widthDp: number) {
  const px = widthDp * PixelRatio.get();
  const size = SIZES.find(([, w]) => w >= px * 0.9)?.[0] ?? 'w1280';
  return img(p, size);
}

export function img(p: string | null | undefined, size: 'w185' | 'w342' | 'w500' | 'w780' | 'w1280' | 'original' = 'w342') {
  if (!p) return undefined;
  if (/^https?:\/\//.test(p)) return p;
  if (p.startsWith('/api/')) return url(p);
  // WebP : la même image, environ un tiers plus légère (le serveur la convertit une fois, puis la garde).
  return url(`/api/image/${size}${p.startsWith('/') ? p : '/' + p}?format=webp`);
}

/** Tableau quoi qu'il arrive (un champ absent ou d'un autre type ne fait pas planter l'écran). */
export const list = <T,>(v: T[] | null | undefined): T[] => (Array.isArray(v) ? v : []);

/** Texte brut (sous-titres WebVTT). */
export async function fetchText(path: string): Promise<string> {
  const res = await fetch(url(path), { headers: { 'User-Agent': USER_AGENT, ...bearer() }, credentials: 'include' });
  if (!res.ok) throw new ApiError(res.status, tr('Erreur du serveur ({0})', [res.status]));
  return res.text();
}

/** Réglages du double sous-titrage du profil actif. */
