import { useEffect, useRef, useState } from 'react';
import { DeviceEventEmitter, NativeModules, Platform } from 'react-native';

/** Module natif de l'appli (ClapSystemModule.kt) : Android seulement, absent sur iOS. */
interface ClapSystemModule {
  setImmersive(on: boolean): void;
  setPictureInPicture(width: number, height: number): void;
  haptic(kind: string): void;
  setSystemBars(light: boolean, argb: number): void;
  focusView(tag: number): void;
  preloadUiSounds(): void;
  uiSound(kind: string, volume: number): void;
  reload(): void;
  listen(prompt: string, language: string): Promise<string | null>;
  setWatchNext(items: WatchNextItem[]): void;
  /** Constante du module : une fenêtre « Parlez » (reconnaissance vocale) existe sur l'appareil. */
  voiceSearch?: boolean;
}
export const clapSystem: ClapSystemModule | null = Platform.OS === 'android' ? NativeModules.ClapSystem : null;

/** Une entrée de la rangée « Continuer à regarder » d'Android TV (temps en millisecondes). */
export interface WatchNextItem {
  key: string; kind: 'movie' | 'episode'; title: string; episodeTitle?: string; season?: number; episode?: number;
  image?: string; position: number; duration: number; at: number; upNext?: boolean; uri: string;
}

/** Recherche vocale possible (micro de la télécommande ou du téléphone) ? */
export const canListen = !!clapSystem?.voiceSearch;
/** Ouvre la fenêtre « Parlez » du système et rend la phrase reconnue (null si annulé). */
export const listen = (prompt: string, language: string) => clapSystem?.listen(prompt, language) ?? Promise.resolve(null);

/** Android : cache la barre d'état et la barre de navigation pendant la lecture (module natif de l'appli). */
export function setImmersive(on: boolean) {
  clapSystem?.setImmersive(on);
}

/**
 * Image dans l'image (téléphone Android) : tant que `aspect` est donné (largeur et hauteur de la vidéo),
 * quitter l'appli fait passer la vidéo en petite fenêtre. `onClosed` : la petite fenêtre a été fermée.
 * Sur iPhone, c'est le lecteur vidéo du système qui s'en charge. Renvoie true pendant la petite fenêtre.
 */
export function usePictureInPicture(aspect: { width: number; height: number } | null, onClosed: () => void): boolean {
  const [active, setActive] = useState(false);
  const closed = useRef(onClosed);
  closed.current = onClosed;
  const width = aspect?.width ?? 0;
  const height = aspect?.height ?? 0;
  useEffect(() => {
    if (Platform.isTV) return;
    clapSystem?.setPictureInPicture(width, height);
  }, [width, height]);
  useEffect(() => {
    if (Platform.isTV || !clapSystem) return;
    const sub = DeviceEventEmitter.addListener('clapPictureInPicture', (state: 'active' | 'expanded' | 'closed') => {
      setActive(state === 'active');
      if (state === 'closed') closed.current();
    });
    return () => { sub.remove(); clapSystem?.setPictureInPicture(0, 0); };
  }, []);
  return active;
}

export type RemoteKey = 'select' | 'playPause' | 'rewind' | 'fastForward' | 'stop' | 'next' | 'previous' | 'up' | 'down' | 'left' | 'right' | 'info' | 'menu';

/**
 * Touches de la télécommande (Android TV) : React Native les envoie sous le nom « onHWKeyEvent ».
 * Seul l'appui est transmis (pas le relâchement) ; maintenir la touche répète l'appui.
 */
export function useRemote(handler: (key: RemoteKey) => void, enabled = true) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!enabled || !Platform.isTV) return;
    const sub = DeviceEventEmitter.addListener('onHWKeyEvent', (e: { eventType?: string; eventKeyAction?: number }) => {
      if (e?.eventKeyAction !== 0 || !e.eventType || e.eventType === 'focus' || e.eventType === 'blur') return;
      ref.current(e.eventType as RemoteKey);
    });
    return () => sub.remove();
  }, [enabled]);
}

/** Retour haptique discret (Android) : « tap » pour un bouton, « tick » pour un choix, « confirm » pour une action réussie. */
export function haptic(kind: 'tap' | 'tick' | 'confirm' | 'long' = 'tap') {
  if (!Platform.isTV) clapSystem?.haptic(kind);
}

/** Couleur des icônes des barres système selon le thème (Android). */
export function setSystemBars(light: boolean, navColor: string) {
  if (!clapSystem) return;
  const hex = navColor.replace('#', '');
  const argb = 0xff000000 + parseInt(hex.slice(0, 6), 16);
  clapSystem.setSystemBars(light, argb);
}

/** Télé : redonne le focus de la télécommande à une vue (par son numéro natif). */
export function focusView(tag: number | null | undefined) {
  if (tag != null) clapSystem?.focusView(tag);
}
