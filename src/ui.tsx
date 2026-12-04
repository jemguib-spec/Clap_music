import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, DeviceEventEmitter, Easing, Platform, Pressable, findNodeHandle, StyleSheet, Text, View, type PressableProps, type StyleProp, type ViewStyle,
} from 'react-native';
import { apiIfChanged } from './api';
import { keep, restoreKept } from './apiStore';
import { Icon, type IconName } from './icons';
import { focusView, haptic } from './system';
import { uiSound } from './sounds';
import { colors, dark, veil, type Palette } from './theme';
import { tr } from './i18n';

export const isTV = Platform.isTV;

/** Par-dessus une vidéo (lecteur) : les boutons gardent les couleurs sombres, quel que soit le thème. */
export const OnMedia = createContext(false);
export const usePalette = (): Palette => (useContext(OnMedia) ? dark : colors);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Élément qui se sélectionne au doigt ou à la télécommande : s'enfonce légèrement sous le doigt (ressort),
 * grossit et prend un contour blanc quand il a le focus
 * (le style doit prévoir une bordure transparente pour que le contour apparaisse).
 */

/**
 * Télé (Android) : React Native ne prévient pas un bouton qu'il a le focus de la télécommande.
 * Il envoie seulement un événement global « onHWKeyEvent » (focus / blur) avec le numéro de la vue native :
 * on le redistribue ici à chaque élément concerné.
 */
const FOCUS_EASE = Easing.bezier(0.22, 1, 0.36, 1);
const focusWatchers = new Map<number, (on: boolean) => void>();
let focusedTag = -1;
// Dernier élément qui a eu le focus (gardé après sa perte, pour savoir d'où vient la télécommande).
let lastTag = -1;
/**
 * Télé : zones de focus (voir FocusZone). Android choisit l'élément le plus proche dans la direction
 * de la flèche : en entrant dans le menu de gauche depuis une rangée basse, il tombait tout en bas.
 * En entrant dans une zone, le focus va à son entrée imposée (menu : la page en cours) ou au dernier
 * élément choisi dedans (rangée d'affiches).
 */
const zoneOf = new Map<number, string>();
const zoneEntry = new Map<string, number>();
const zoneLast = new Map<string, number>();
// Son de déplacement : seulement pour un focus déplacé par une flèche de la télécommande, comme le fait Android.
// Un focus posé par l'appli (fiche qui s'ouvre, retour sur la carte d'où l'on venait) reste silencieux.
const ARROWS = new Set(['up', 'down', 'left', 'right']);
const ARROW_MS = 250;
let arrowAt = 0;
if (Platform.isTV && Platform.OS === 'android') {
  DeviceEventEmitter.addListener('onHWKeyEvent', (e: { eventType?: string; eventKeyAction?: number; tag?: number }) => {
    if (e?.eventKeyAction === 0 && ARROWS.has(e.eventType ?? '')) { arrowAt = Date.now(); return; }
    if (typeof e?.tag !== 'number') return;
    if (e.eventType === 'focus') {
      const zone = zoneOf.get(e.tag);
      if (zone && zoneOf.get(lastTag) !== zone) {
        const target = zoneEntry.get(zone) ?? zoneLast.get(zone);
        if (target != null && target !== e.tag) { lastTag = e.tag; focusView(target); return; }
      }
      if (zone) zoneLast.set(zone, e.tag);
      lastTag = e.tag;
      if (focusedTag !== e.tag && focusWatchers.has(e.tag) && Date.now() - arrowAt < ARROW_MS) uiSound('move');
      if (focusedTag !== e.tag) focusWatchers.get(focusedTag)?.(false);
      focusedTag = e.tag;
      focusWatchers.get(e.tag)?.(true);
    } else if (e.eventType === 'blur') {
      if (focusedTag === e.tag) focusedTag = -1;
      focusWatchers.get(e.tag)?.(false);
    }
  });
}

/** Télé : être prévenu quand la vue native `tag` prend ou perd la sélection de la télécommande. */
export function watchFocus(tag: number, cb: (on: boolean) => void) {
  focusWatchers.set(tag, cb);
  if (focusedTag === tag) cb(true);
  return () => { if (focusWatchers.get(tag) === cb) focusWatchers.delete(tag); };
}

const ZoneContext = createContext<string | null>(null);
let zoneSeq = 0;
/** Télé : groupe d'éléments (une rangée, le menu de gauche) où l'on entre toujours au même endroit. */
export function FocusZone({ children }: { children: React.ReactNode }) {
  const [id] = useState(() => `zone${++zoneSeq}`);
  useEffect(() => () => { zoneEntry.delete(id); zoneLast.delete(id); }, [id]);
  return <ZoneContext.Provider value={id}>{children}</ZoneContext.Provider>;
}

/** Télé : la rangée (voir TVRows) qui doit venir se placer à l'écran quand un de ses éléments prend le focus. */
export const RowFocusContext = React.createContext<(() => void) | null>(null);

/**
 * Télé : onglet auquel appartient un élément. On retient, par onglet, le dernier élément qui a eu le focus
 * (et sinon celui qui le prend d'office), pour que « flèche droite » depuis le menu y revienne :
 * sinon Android choisit l'élément le plus proche, souvent le 2e film, le 1er étant sous le menu déplié.
 */
/** L'écran est-il celui qu'on voit (onglet affiché, haut de la pile) ? Sert à couper les bandes-annonces cachées. */
export const ScreenActiveContext = React.createContext(true);

export const TabScopeContext = React.createContext<string | null>(null);
/**
 * Télé : la page a-t-elle déjà été montrée ? Une page préparée en coulisse (cachée) ne doit pas prendre le focus.
 * Cette valeur ne change qu'une fois par page (à sa première apparition) : les boutons ne se redessinent pas à chaque clic.
 */
export const TabShownContext = React.createContext(true);
const lastInTab = new Map<string, number>();
const entryInTab = new Map<string, number>();
export const tabFocusTarget = (tab: string) => lastInTab.get(tab) ?? entryInTab.get(tab);

type FocusDir = 'up' | 'down' | 'left' | 'right';
/** Télé : voisin imposé à la télécommande dans chaque direction (numéro de vue native), props Android absentes des types. */
export type NextFocus = Partial<Record<'nextFocusUp' | 'nextFocusDown' | 'nextFocusLeft' | 'nextFocusRight', number>>;
const NEXT_PROP = { up: 'nextFocusUp', down: 'nextFocusDown', left: 'nextFocusLeft', right: 'nextFocusRight' } as const;

/** Voisins imposés, et l'élément lui-même là où la télécommande ne doit pas sortir. */
function nextFocus(next: NextFocus | undefined, trap: FocusDir[] | undefined, self: number | null): NextFocus {
  const out: NextFocus = { ...next };
  if (self != null) for (const d of trap ?? []) out[NEXT_PROP[d]] = self;
  return out;
}

export function Focusable({ style, focusStyle, children, scale = 1.05, pressScale = 0.96, feedback = 'tap', trap, next, onNode, zoneEntry: isZoneEntry = false, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  /** Télé : l'élément par lequel on entre dans sa FocusZone. */
  zoneEntry?: boolean;
  /** Télé : voisins imposés (la recherche automatique d'Android ne trouve pas un élément hors de l'écran). */
  next?: NextFocus;
  /** Télé : reçoit le numéro de la vue native, pour la désigner comme voisine d'une autre. */
  onNode?: (tag: number | null) => void;
  style?: StyleProp<ViewStyle>; focusStyle?: StyleProp<ViewStyle>; scale?: number; pressScale?: number;
  /** Télé : la télécommande ne sort pas de cet élément dans ces directions (bords d'un clavier, d'une fenêtre). */
  trap?: FocusDir[];
  /** Retour haptique au toucher (aucun avec « none »). */
  feedback?: 'tap' | 'tick' | 'confirm' | 'none';
  children: React.ReactNode | ((s: { focused: boolean }) => React.ReactNode);
}) {
  const c = usePalette();
  const [focused, setFocused] = useState(false);
  const anim = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(anim, { toValue: v, useNativeDriver: true, speed: 40, bounciness: v > 1 ? 6 : 2 }).start();
  const node = useRef<React.ElementRef<typeof Pressable> | null>(null);
  const isOn = useRef(false);
  const row = React.useContext(RowFocusContext);
  const scope = React.useContext(TabScopeContext);
  const zone = React.useContext(ZoneContext);
  // Télé : une page préparée en coulisse (cachée) ne prend pas le focus ; elle le prend à sa première apparition.
  const shown = React.useContext(TabShownContext);
  const latest = useRef({ scale, onFocus: rest.onFocus, onBlur: rest.onBlur, row, entry: !!rest.hasTVPreferredFocus, onNode });
  latest.current = { scale, onFocus: rest.onFocus, onBlur: rest.onBlur, row, entry: !!rest.hasTVPreferredFocus, onNode };
  // Un seul chemin pour le focus, qu'il vienne de la télécommande (Android TV) ou du clavier (aperçu web).
  const setOn = useCallback((on: boolean, e?: unknown) => {
    if (isOn.current === on) return;
    isOn.current = on;
    setFocused(on);
    // Télé : un agrandissement doux et sans rebond (le focus glisse d'un élément à l'autre).
    if (isTV) Animated.timing(anim, { toValue: on ? latest.current.scale : 1, duration: on ? 240 : 200, easing: FOCUS_EASE, useNativeDriver: true }).start();
    else Animated.spring(anim, { toValue: on ? latest.current.scale : 1, useNativeDriver: true, speed: 40, bounciness: on ? 6 : 2 }).start();
    if (on) latest.current.row?.();
    const cb = on ? latest.current.onFocus : latest.current.onBlur;
    cb?.(e as never);
  }, [anim]);
  const [self, setSelf] = useState<number | null>(null);
  useEffect(() => {
    if (!(Platform.isTV && Platform.OS === 'android')) return;
    const tag = findNodeHandle(node.current);
    if (tag == null) return;
    setSelf(tag);
    latest.current.onNode?.(tag);
    if (scope && latest.current.entry && !entryInTab.has(scope)) entryInTab.set(scope, tag);
    focusWatchers.set(tag, (on: boolean) => { if (on && scope) lastInTab.set(scope, tag); setOn(on); });
    if (focusedTag === tag) setOn(true);
    return () => {
      latest.current.onNode?.(null);
      focusWatchers.delete(tag);
      if (scope && lastInTab.get(scope) === tag) lastInTab.delete(scope);
      if (scope && entryInTab.get(scope) === tag) entryInTab.delete(scope);
    };
  }, [setOn, scope]);
  // Zone de focus : on y entre par l'élément imposé, sinon par le dernier choisi.
  useEffect(() => {
    if (self == null || !zone) return;
    zoneOf.set(self, zone);
    if (isZoneEntry) zoneEntry.set(zone, self);
    return () => {
      if (zoneOf.get(self) === zone) zoneOf.delete(self);
      if (zoneEntry.get(zone) === self) zoneEntry.delete(zone);
      if (zoneLast.get(zone) === self) zoneLast.delete(zone);
    };
  }, [self, zone, isZoneEntry]);
  return (
    <AnimatedPressable
      {...rest}
      hasTVPreferredFocus={!!rest.hasTVPreferredFocus && shown}
      ref={node as never}
      {...nextFocus(next, trap, self)}
      onFocus={(e) => setOn(true, e)}
      onBlur={(e) => setOn(false, e)}
      onPressIn={(e) => { if (!isTV) to(pressScale); rest.onPressIn?.(e); }}
      onPressOut={(e) => { if (!isTV) to(focused ? scale : 1); rest.onPressOut?.(e); }}
      onPress={rest.onPress ? (e) => { if (feedback !== 'none') haptic(feedback); uiSound('select'); rest.onPress?.(e); } : undefined}
      style={[style, { transform: [{ scale: anim }] }, focused && [{ borderColor: c.white }, focusStyle]]}
    >
      {typeof children === 'function' ? children({ focused }) : children}
    </AnimatedPressable>
  );
}

/** Bouton arrondi, avec une icône si besoin. */
export function Button({ label, icon, onPress, variant = 'primary', disabled, style, hasTVPreferredFocus, compact }: {
  label: string; icon?: IconName; onPress: () => void; variant?: 'primary' | 'secondary' | 'light' | 'ghost'; disabled?: boolean;
  style?: StyleProp<ViewStyle>; hasTVPreferredFocus?: boolean; compact?: boolean;
}) {
  const c = usePalette();
  const fg = variant === 'primary' ? c.onAccent : variant === 'light' ? c.ink950 : c.white;
  return (
    <Focusable
      onPress={onPress}
      disabled={disabled}
      hasTVPreferredFocus={hasTVPreferredFocus}
      accessibilityRole="button"
      accessibilityLabel={label}
      focusStyle={variant === 'light' ? { borderColor: c.clap400 } : undefined}
      style={[
        styles.button, compact && styles.compact, isTV && styles.tvButton, isTV && compact && styles.tvCompact,
        variant === 'primary' && { backgroundColor: c.clap500 },
        variant === 'secondary' && { backgroundColor: c === dark ? 'rgba(255,255,255,0.14)' : veil(0.14) },
        variant === 'light' && { backgroundColor: c.white },
        variant === 'ghost' && { backgroundColor: 'transparent' },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={compact || isTV ? 16 : 20} color={fg} />}
      <Text style={[styles.buttonLabel, { color: fg }, (compact || isTV) && styles.tvButtonLabel, isTV && compact && { fontSize: 12 }]}>{label}</Text>
    </Focusable>
  );
}

/** Bouton rond avec une seule icône. */
export function IconButton({ icon, label, onPress, size = 44, iconSize, color, background, hasTVPreferredFocus, style, onFocus, onBlur }: {
  icon: IconName; label: string; onPress: () => void; size?: number; iconSize?: number; color?: string; background?: string;
  hasTVPreferredFocus?: boolean; style?: StyleProp<ViewStyle>; onFocus?: () => void; onBlur?: () => void;
}) {
  const c = usePalette();
  color = color ?? c.white;
  background = background ?? (c === dark ? 'rgba(255,255,255,0.12)' : veil(0.12));
  return (
    <Focusable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      hasTVPreferredFocus={hasTVPreferredFocus}
      onFocus={onFocus}
      onBlur={onBlur}
      scale={1.12}
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: background, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Icon name={icon} size={iconSize ?? Math.round(size * 0.5)} color={color} />
    </Focusable>
  );
}

export function Loading({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.center, style]}>
      <ActivityIndicator color={colors.clap500} size="large" />
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Icon name="offline" size={40} color={colors.ink300} />
      <Text style={styles.errorText}>{message}</Text>
      {onRetry && <Button label={tr('Réessayer')} icon="refresh" onPress={onRetry} style={{ marginTop: 20 }} hasTVPreferredFocus />}
    </View>
  );
}

/** Barre d'avancement fine (reprise de lecture, téléchargement). */
export function ProgressBar({ value, style, height = 4 }: { value: number; style?: StyleProp<ViewStyle>; height?: number }) {
  return (
    <View style={[{ height, borderRadius: height, backgroundColor: useContext(OnMedia) ? 'rgba(255,255,255,0.25)' : veil(0.25), overflow: 'hidden' }, style]}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: '100%', backgroundColor: colors.clap500 }} />
    </View>
  );
}

/**
 * Dernières réponses reçues, par adresse : un écran qui s'ouvre affiche tout de suite ce qu'on a déjà
 * (l'accueil a déjà chargé les films et les séries). Une réponse de moins de 30 s n'est pas redemandée,
 * et deux écrans qui veulent la même adresse en même temps partagent une seule requête.
 * Chaque réponse garde son empreinte (ETag) : la redemander ne coûte qu'un « rien de neuf » si elle n'a pas changé.
 * Celles de l'accueil sont aussi gardées sur l'appareil (apiStore) pour le démarrage suivant.
 * Vidé au changement de profil ou de compte (clearApiCache).
 */
const FRESH_MS = 30_000;
const apiCache = new Map<string, { data: unknown; at: number; etag: string | null }>();
const inFlight = new Map<string, Promise<unknown>>();
const remember = (path: string, data: unknown, etag: string | null, at = Date.now()) => {
  apiCache.delete(path);
  apiCache.set(path, { data, at, etag });
  // Les plus anciennes réponses partent d'abord : la mémoire reste petite même après des heures de navigation.
  if (apiCache.size > 120) apiCache.delete(apiCache.keys().next().value as string);
};
// Change à chaque vidage : une réponse demandée pour l'ancien profil n'entre pas dans le cache du nouveau.
let generation = 0;
export const clearApiCache = () => { generation++; apiCache.clear(); inFlight.clear(); };
/** Oublie une réponse (la position de reprise change après une lecture) : le prochain écran la redemande. */
export const forgetApi = (path: string) => { apiCache.delete(path); };

/**
 * Remet en mémoire ce que l'appareil a gardé pour ce profil (au démarrage). Ces réponses s'affichent tout de suite
 * mais comptent comme anciennes : chaque écran les fait vérifier au serveur. Rend l'accueil gardé, s'il y en a un.
 */
export async function restoreApiCache<Home>(server: string, profile: number): Promise<Home | null> {
  const gen = generation;
  const kept = await restoreKept(server, profile);
  if (gen !== generation) return null;
  for (const k of kept) if (!apiCache.has(k.path)) remember(k.path, k.data, k.etag, 0);
  return (kept.find((k) => k.path === '/api/home')?.data as Home | undefined) ?? null;
}

/** La réponse du serveur pour cette adresse, en partageant la requête déjà en cours s'il y en a une. */
function fetchShared<T>(path: string): Promise<T> {
  const shared = inFlight.get(path);
  if (shared) return shared as Promise<T>;
  const gen = generation;
  const known = apiCache.get(path);
  const p: Promise<T> = apiIfChanged<T>(path, known?.etag ?? undefined)
    .then((r) => {
      const d = r ? r.data : (known!.data as T);
      if (gen === generation) {
        remember(path, d, r ? r.etag : known!.etag);
        if (r) keep(path, r.etag, r.data);
      }
      return d;
    })
    .finally(() => { if (inFlight.get(path) === p) inFlight.delete(path); });
  inFlight.set(path, p);
  return p;
}
const isFresh = (path: string) => Date.now() - (apiCache.get(path)?.at ?? 0) < FRESH_MS;
/** Demande une adresse en avance (sans attendre) : l'écran qui l'utilisera s'ouvrira rempli. */
export function prefetchApi(path: string) {
  if (!isFresh(path)) fetchShared(path).catch(() => {});
}
/** La réponse gardée si elle est toute récente (préparée en avance), sinon celle du serveur. */
export function getApi<T>(path: string): Promise<T> {
  const cached = apiCache.get(path);
  return cached && isFresh(path) ? Promise.resolve(cached.data as T) : fetchShared<T>(path);
}

/** Écrans qui affichent chaque adresse : un changement fait sur place leur arrive sans rien recharger d'autre. */
const shownApi = new Map<string, Set<(d: unknown) => void>>();
const tell = (path: string, d: unknown) => shownApi.get(path)?.forEach((f) => f(d));
/**
 * Change sur place une réponse gardée (un titre ajouté à Ma liste) : les écrans qui l'affichent se mettent à jour
 * tout de suite. Son empreinte est oubliée, pour que la prochaine vérification rapporte la version du serveur.
 */
export function patchApi<T>(path: string, change: (d: T) => T) {
  const known = apiCache.get(path);
  if (!known) return;
  const d = change(known.data as T);
  remember(path, d, null, known.at);
  tell(path, d);
}
/** Redemande une réponse en arrière-plan et la passe aux écrans qui l'affichent (seul ce qui a changé se redessine). */
export function revalidateApi(path: string) {
  if (!apiCache.has(path)) return;
  fetchShared(path).then((d) => tell(path, d), () => {});
}

/** Charge ces adresses dans le cache (écran de démarrage) ; ne rejette jamais. */
export const preloadApi = <T,>(path: string): Promise<T | null> => fetchShared<T>(path).catch(() => null);

/** Charge une réponse de l'API ; `reload` la redemande (en gardant l'ancienne affichée pendant ce temps). */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(() => (path ? (apiCache.get(path)?.data as T | undefined) ?? null : null));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path && !apiCache.has(path));
  const seq = useRef(0);
  const load = useCallback(async () => {
    if (!path) return;
    const n = ++seq.current;
    setLoading(true);
    try {
      const d = await fetchShared<T>(path);
      if (n === seq.current) { setData(d); setError(null); }
    } catch (e) {
      if (n === seq.current) setError((e as Error).message);
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, [path]);
  // À l'ouverture : rien à redemander si la réponse gardée est toute récente.
  useEffect(() => {
    if (!path) return;
    const cached = apiCache.get(path);
    if (cached && isFresh(path)) { setData(cached.data as T); setLoading(false); return; }
    void load();
  }, [path, load]);
  useEffect(() => {
    if (!path) return;
    const show = (d: unknown) => setData(d as T);
    if (!shownApi.has(path)) shownApi.set(path, new Set());
    shownApi.get(path)!.add(show);
    return () => { shownApi.get(path)?.delete(show); };
  }, [path]);
  return { data, error, loading, reload: load, setData };
}

export const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colors.ink950 },
  button: {
    minHeight: 48, paddingHorizontal: 22, borderRadius: 999, flexDirection: 'row', gap: 8,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent',
  },
  compact: { minHeight: 40, paddingHorizontal: 16 },
  tvButton: { minHeight: 38, paddingHorizontal: 18 },
  buttonLabel: { fontSize: 16, fontWeight: '700' },
  tvButtonLabel: { fontSize: 14 },
  tvCompact: { minHeight: 30, paddingHorizontal: 12, gap: 6 },
  errorText: { color: colors.ink300, fontSize: 16, textAlign: 'center', marginTop: 14, maxWidth: 520, lineHeight: 22 },
});

/**
 * Recharge quand l'appli le demande (retour du lecteur, changement de profil), pas au premier affichage.
 * Un écran caché (onglet en coulisse, page sous une autre) attend d'être de nouveau affiché : en sortant
 * d'un film, seule la page visible recharge, au lieu de toutes les pages ouvertes en même temps.
 */
export function useRefresh(reload: () => unknown, key: number) {
  const active = useContext(ScreenActiveContext);
  const done = useRef(key);
  useEffect(() => {
    if (key === done.current || !active) return;
    done.current = key;
    void reload();
  }, [key, active, reload]);
}
