import { createContext, useContext } from 'react';

/** Écrans empilés au-dessus des onglets (album, artiste, lecteur…). */
export type Route =
  | { name: 'album'; id: number }
  | { name: 'artist'; id: number }
  | { name: 'playlist'; id: number }
  | { name: 'style'; genre: string }
  | { name: 'albums'; sort?: string; title?: string }
  | { name: 'nowPlaying' }
  | { name: 'queue' }
  | { name: 'addToPlaylist'; trackIds?: number[]; albumId?: number; title: string }
  | { name: 'smartPlaylist'; genre?: string; playlistId?: number }
  | { name: 'devices' }
  | { name: 'appearance' }
  | { name: 'twoFactor' }
  | { name: 'licenses' };

/** Onglets : Écouter (accueil), Bibliothèque, Recherche, Profil. */
export type Tab = 'home' | 'library' | 'search' | 'account';

export interface Nav {
  push: (r: Route) => void;
  pop: () => void;
  replace: (r: Route) => void;
  setTab: (t: Tab) => void;
  /** Recharge les écrans après un changement (profil, playlist modifiée) : voir useRefreshKey. */
  refresh: () => void;
}

/** Toujours le même objet : les cartes (qui s'en servent pour ouvrir un écran) ne se redessinent jamais à cause de lui. */
export const NavContext = createContext<Nav | null>(null);
/** Compteur augmenté par nav.refresh() : seuls les écrans qui rechargent leurs données le lisent. */
export const RefreshContext = createContext(0);
export const useRefreshKey = () => useContext(RefreshContext);

export function useNav(): Nav {
  const n = useContext(NavContext);
  if (!n) throw new Error('NavContext manquant');
  return n;
}
