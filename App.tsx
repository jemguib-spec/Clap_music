import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Appearance, BackHandler, StatusBar, StyleSheet, Text, View } from 'react-native';
import Orientation from 'react-native-orientation-locker';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, loadApiToken, onSessionEvent, setApiServer, signOut } from './src/api';
import { EASE, ScreenEnter } from './src/anim';
import { ClapMark, ClapSplash, splashPlayed } from './src/brand';
import { getThemeMode, reloadInterface, schemeFor, takeResume } from './src/appearance';
import { ToastHost } from './src/components/Toast';
import { SheetHost } from './src/components/ActionSheet';
import { TabBar, useTabBarSpace } from './src/components/TabBar';
import { TVOverlayHost, useTVOverlayOpen } from './src/components/TVInput';
import { TV_RAIL, isTablet } from './src/layout';
import { NavContext, RefreshContext, type Nav, type Route, type Tab } from './src/nav';
import { uiSound } from './src/sounds';
import { AccountScreen } from './src/screens/AccountScreen';
import { AppearanceScreen } from './src/screens/AppearanceScreen';
import { DevicesScreen } from './src/screens/DevicesScreen';
import { LicensesScreen } from './src/screens/LicensesScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { ProfilesScreen } from './src/screens/ProfilesScreen';
import { SetupScreen } from './src/screens/SetupScreen';
import { TwoFactorScreen } from './src/screens/TwoFactorScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { AlbumScreen, AlbumsScreen, ArtistScreen, PlaylistScreen, StyleScreen } from './src/screens/DetailScreens';
import { NowPlayingScreen, QueueScreen } from './src/screens/NowPlayingScreen';
import { AddToPlaylistScreen, SmartPlaylistScreen } from './src/screens/PlaylistEditScreens';
import { CastBridge } from './src/music/cast';
import { MiniPlayer } from './src/music/MiniPlayer';
import { clear as clearMusic, restoreQueue } from './src/music/player';
import { isAllowedServer } from './src/server';
import { getServer, setServer } from './src/storage';
import { focusView, setSystemBars } from './src/system';
import { colors, isLight, scheme } from './src/theme';
import type { User } from './src/types';
import { Button, Loading, ScreenActiveContext, TabScopeContext, TabShownContext, clearApiCache, isTV, preloadApi, tabFocusTarget } from './src/ui';
import { tr } from './src/i18n';

type Phase = 'loading' | 'setup' | 'unreachable' | 'disabled' | 'login' | 'profiles' | 'main';
interface Status { user?: (User & { locked?: boolean }) | null; version?: string; setupRequired?: boolean; features?: { music?: boolean } }
type Stacked = Route & { key: number };
const TABS: Tab[] = ['home', 'library', 'search', 'account'];

/**
 * Clap Musique : l'appli de musique de Clap, pour iPhone, iPad, téléphones et tablettes Android, et Android TV.
 * Elle reprend la connexion, l'appairage de la télé par code, les profils, l'apparence et les réglages de l'appli Clap,
 * et parle à l'API musique du même serveur (à activer par l'administrateur dans la console).
 */
export default function App() {
  return (
    <SafeAreaProvider style={{ backgroundColor: colors.ink950 }}>
      <StatusBar barStyle={isLight() ? 'dark-content' : 'light-content'} translucent backgroundColor="transparent" />
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const overlay = useTVOverlayOpen() && isTV;
  const [phase, setPhase] = useState<Phase>('loading');
  const [splashDone, setSplashDone] = useState(splashPlayed);
  const [server, setServerState] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [version, setVersion] = useState<string | undefined>();
  const [problem, setProblem] = useState('');
  const [stack, setStack] = useState<Stacked[]>([]);
  const [tab, setTab] = useState<Tab>('home');
  const [visited, setVisited] = useState<Set<Tab>>(new Set(['home']));
  const [refreshKey, setRefreshKey] = useState(0);
  const seq = useRef(0);

  useEffect(() => { if (!isTV && !isTablet) Orientation.lockToPortrait(); }, []);
  useEffect(() => { setSystemBars(isLight(), colors.ink950); }, []);
  const resume = useRef<string | null>(null);

  /** Joint le serveur, regarde si la session est encore ouverte et si la musique est activée. */
  const connect = useCallback(async (s: string, firstLaunch: boolean) => {
    setApiServer(s);
    clearApiCache();
    setPhase('loading');
    try {
      await loadApiToken();
      const st = await api<Status>('/api/status', { timeout: 8000 });
      setVersion(st.version);
      if (st.setupRequired) { setProblem(tr('Ce serveur Clap n’est pas encore configuré. Ouvrez-le une première fois dans un navigateur pour créer le compte administrateur.')); setPhase('unreachable'); return; }
      if (!st.user) { setUser(null); setPhase('login'); return; }
      setUser(st.user);
      if (st.features?.music === false) { setPhase('disabled'); return; }
      if (st.user.locked || (firstLaunch && (st.user.profileCount ?? 1) > 1)) { setPhase('profiles'); return; }
      await warmUp();
      setPhase('main');
    } catch (e) {
      setProblem((e as Error).message);
      setPhase('unreachable');
    }
  }, []);

  useEffect(() => {
    void Promise.all([getServer(), takeResume()]).then(([s, back]) => {
      resume.current = back;
      setServerState(s);
      if (s && isAllowedServer(s)) void connect(s, !back);
      else setPhase('setup');
    });
    void restoreQueue();
  }, [connect]);

  useEffect(() => onSessionEvent((ev) => {
    setStack([]);
    if (ev === 'logout') { void signOut(); clearMusic(); setUser(null); setPhase('login'); } else setPhase('profiles');
  }), []);

  // La musique désactivée puis réactivée par l'administrateur : on revérifie en revenant dans l'appli.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active' && phase === 'disabled' && server) void connect(server, false); });
    return () => sub.remove();
  }, [phase, server, connect]);

  const nav = useMemo<Nav>(() => ({
    push: (r) => setStack((st) => [...st, { ...r, key: ++seq.current }]),
    pop: () => setStack((st) => st.slice(0, -1)),
    replace: (r) => setStack((st) => [...st.slice(0, -1), { ...r, key: ++seq.current }]),
    setTab: (t) => {
      const go = () => { setStack([]); setTab(t); setVisited((v) => (v.has(t) ? v : new Set(v).add(t))); };
      if (isTV) requestAnimationFrame(go); else go();
    },
    refresh: () => setRefreshKey((n) => n + 1),
  }), []);

  // Aperçu dans le navigateur (dossier preview/) : ouvre directement un onglet ou un écran.
  useEffect(() => {
    const start = (globalThis as { __clapStart?: { tab?: string | null; open?: string | null } }).__clapStart;
    if (phase !== 'main' || !start) return;
    if (start.tab) nav.setTab(start.tab as Tab);
    const [name, arg] = (start.open ?? '').split(':');
    if (name === 'album' || name === 'artist' || name === 'playlist') nav.push({ name, id: Number(arg) });
    else if (name === 'style') nav.push({ name, genre: decodeURIComponent(arg ?? '') });
    else if (name === 'smartPlaylist') nav.push({ name, genre: arg ? decodeURIComponent(arg) : undefined });
    else if (name === 'addToPlaylist') nav.push({ name, trackIds: [Number(arg)], title: '' });
    else if (name === 'nowPlaying' || name === 'queue' || name === 'appearance' || name === 'devices' || name === 'licenses' || name === 'twoFactor') nav.push({ name });
    (globalThis as { __clapStart?: unknown }).__clapStart = undefined;
  }, [phase, nav]);

  useEffect(() => {
    if (phase !== 'main' || !resume.current) return;
    if (resume.current === 'appearance') { nav.setTab('account'); nav.push({ name: 'appearance' }); }
    resume.current = null;
  }, [phase, nav]);

  // Thème automatique : quand le téléphone passe en clair ou en sombre, l'interface suit (la musique continue).
  useEffect(() => {
    if (isTV) return;
    const sub = Appearance.addChangeListener(() => {
      void getThemeMode().then((mode) => { if (mode === 'auto' && schemeFor('auto') !== scheme) void reloadInterface('home'); });
    });
    return () => sub.remove();
  }, []);

  // Retour (Android, télécommande) : écran du dessus, puis onglet Écouter, puis on quitte (la musique continue).
  const state = useRef({ stack, tab, phase, server });
  state.current = { stack, tab, phase, server };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const s = state.current;
      if (s.stack.length) { uiSound('back'); setStack((st) => st.slice(0, -1)); return true; }
      if (s.phase === 'setup' && s.server) { void connect(s.server, false); return true; }
      if (s.phase === 'main' && s.tab !== 'home') { uiSound('back'); nav.setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [connect, nav]);

  const changeServer = () => { setStack([]); clearMusic(); setPhase('setup'); };
  const logout = async () => {
    await signOut();
    clearMusic();
    clearApiCache();
    setStack([]);
    setUser(null);
    setTab('home');
    setPhase('login');
  };
  const chosen = (u: User) => {
    clearApiCache(); clearMusic(); setUser(u); setStack([]); setTab('home'); setVisited(new Set(['home'])); setRefreshKey((n) => n + 1);
    setPhase('loading');
    void warmUp().then(() => setPhase('main'));
  };

  const top = isTV ? 36 : insets.top;
  let base: React.ReactNode = null;
  if (phase === 'loading' || !splashDone) base = <Splash onDone={() => setSplashDone(true)} />;
  else if (phase === 'setup') {
    base = (
      <View style={[styles.fill, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <SetupScreen initial={server} tv={isTV} onDone={(u) => { void setServer(u); setServerState(u); void connect(u, true); }} />
      </View>
    );
  } else if (phase === 'unreachable' || phase === 'disabled') {
    const off = phase === 'disabled';
    base = (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ClapMark size={64} />
        <Text style={styles.title}>{off ? tr('La musique n’est pas activée') : tr('Impossible de joindre Clap')}</Text>
        <Text style={styles.text}>{off ? tr('L’administrateur de ce serveur Clap l’active dans la console : Réglages › Musique. Revenez ensuite dans l’appli.') : problem}</Text>
        <View style={styles.row}>
          <Button label={tr('Réessayer')} icon="refresh" hasTVPreferredFocus onPress={() => server && void connect(server, true)} />
          <Button label={tr('Changer de serveur')} variant="secondary" onPress={changeServer} />
          {off && <Button label={tr('Se déconnecter')} variant="ghost" onPress={() => void logout()} />}
        </View>
      </View>
    );
  } else if (phase === 'login' && server) {
    base = <View style={[styles.fill, { paddingTop: insets.top }]}><LoginScreen server={server} onLoggedIn={(u) => { setUser(u); void connect(server, true); }} onChangeServer={changeServer} /></View>;
  } else if (phase === 'profiles') {
    base = <View style={[styles.fill, { paddingTop: insets.top }]}><ProfilesScreen onChosen={(u) => chosen(u)} locked={!!(user as Status['user'])?.locked} /></View>;
  } else if (phase === 'main' && server && user) {
    const screen = (t: Tab) => {
      switch (t) {
        case 'home': return <HomeScreen user={user} topInset={top} bottomInset={tabSpace} />;
        case 'library': return <LibraryScreen topInset={top} bottomInset={tabSpace} />;
        case 'search': return <SearchScreen topInset={top} bottomInset={tabSpace} />;
        case 'account': return (
          <AccountScreen user={user} server={server} serverVersion={version} topInset={top} bottomInset={tabSpace}
            onSwitchProfile={() => setPhase('profiles')} onChangeServer={changeServer} onLogout={() => void logout()} />
        );
      }
    };
    base = (
      <View style={styles.fill}>
        {TABS.filter((t) => visited.has(t)).map((t) => (
          <View key={t} style={[styles.fill, t !== tab && styles.hidden]}>
            <ScreenActiveContext.Provider value={t === tab && !stack.length && !overlay}><TabScopeContext.Provider value={t}><TabShownContext.Provider value={t === tab}><TabFade active={t === tab}>{screen(t)}</TabFade></TabShownContext.Provider></TabScopeContext.Provider></ScreenActiveContext.Provider>
          </View>
        ))}
        {!stack.length && <TabBar tab={tab} onChange={nav.setTab} user={user} />}
      </View>
    );
  }

  // Télé : en revenant d'un écran (Retour), la sélection reprend sur l'élément d'où l'on était parti.
  const prevDepth = useRef(stack.length);
  const prevOverlay = useRef(overlay);
  useEffect(() => {
    const popped = stack.length < prevDepth.current || (prevOverlay.current && !overlay);
    prevDepth.current = stack.length;
    prevOverlay.current = overlay;
    if (!isTV || !popped || overlay) return;
    const front = stack[stack.length - 1];
    focusView(tabFocusTarget(front ? `stack:${front.key}` : tab));
  }, [stack, overlay, tab]);

  const topRoute = stack[stack.length - 1]?.name;
  const showMini = phase === 'main' && topRoute !== 'nowPlaying' && topRoute !== 'queue' && !overlay;
  return (
    <NavContext.Provider value={nav}><RefreshContext.Provider value={refreshKey}>
      <View style={styles.fill}>
        <View style={[styles.fill, (stack.length > 0 || overlay) && styles.hidden]}>{base}</View>
        {stack.map((r, i) => (
          <View key={r.key} style={[StyleSheet.absoluteFill, styles.fill, (i < stack.length - 1 || overlay) && styles.hidden]}>
            <ScreenEnter fade={r.name === 'nowPlaying'}>
              <ScreenActiveContext.Provider value={i === stack.length - 1 && !overlay}>
                <TabScopeContext.Provider value={`stack:${r.key}`}><RouteView route={r} /></TabScopeContext.Provider>
              </ScreenActiveContext.Provider>
            </ScreenEnter>
          </View>
        ))}
        {showMini && <MiniPlayer bottom={isTV ? 24 : stack.length ? insets.bottom + 10 : tabSpace} />}
        {phase === 'main' && <CastBridge />}
        {isTV && <TVOverlayHost />}
        {!isTV && <SheetHost />}
        <ToastHost bottom={(stack.length ? insets.bottom + 24 : tabSpace + 4) + (showMini ? 76 : 0)} />
      </View>
    </RefreshContext.Provider></NavContext.Provider>
  );
}

/** Changement d'onglet : le nouvel écran apparaît en fondu (sans être rechargé). */
function TabFade({ active, children }: { active: boolean; children: React.ReactNode }) {
  const t = useRef(new Animated.Value(1)).current;
  const was = useRef(active);
  useEffect(() => {
    if (active && !was.current) {
      t.setValue(0);
      Animated.timing(t, { toValue: 1, duration: 260, easing: EASE, useNativeDriver: true }).start();
    }
    was.current = active;
  }, [active, t]);
  return (
    <Animated.View style={{ flex: 1, opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

// memo : ouvrir un écran ne redessine pas ceux déjà ouverts en dessous.
const RouteView = React.memo(function RouteView({ route }: { route: Route }) {
  switch (route.name) {
    case 'album': return <AlbumScreen id={route.id} />;
    case 'artist': return <ArtistScreen id={route.id} />;
    case 'playlist': return <PlaylistScreen id={route.id} />;
    case 'style': return <StyleScreen genre={route.genre} />;
    case 'albums': return <AlbumsScreen sort={route.sort} title={route.title} />;
    case 'nowPlaying': return <NowPlayingScreen />;
    case 'queue': return <QueueScreen />;
    case 'addToPlaylist': return <AddToPlaylistScreen trackIds={route.trackIds} albumId={route.albumId} title={route.title} />;
    case 'smartPlaylist': return <SmartPlaylistScreen genre={route.genre} playlistId={route.playlistId} />;
    case 'appearance': return <AppearanceScreen />;
    case 'devices': return <DevicesScreen />;
    case 'twoFactor': return <TwoFactorScreen isAdmin={false} />;
    case 'licenses': return <LicensesScreen />;
  }
});

/** L'accueil se prépare derrière le logo (au plus 2,5 s : un serveur lent n'allonge pas l'attente). */
async function warmUp() {
  const ready = Promise.all(['/api/music/home', '/api/music/recent', '/api/music/playlists', '/api/music/genres'].map((p) => preloadApi(p)));
  await Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]);
}

const SPLASH = 120;
function Splash({ onDone }: { onDone: () => void }) {
  const [waiting, setWaiting] = useState(false);
  return (
    <View style={styles.center}>
      <ClapSplash size={SPLASH} onDone={() => { setWaiting(true); onDone(); }} />
      {waiting && <View style={[StyleSheet.absoluteFill, styles.splashWait, { paddingTop: SPLASH + 150 }]}><Loading style={{ flex: 0, backgroundColor: 'transparent' }} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  hidden: { display: 'none' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink950, padding: 32, paddingLeft: isTV ? TV_RAIL + 32 : 32 },
  title: { color: colors.ink100, fontSize: 22, fontWeight: '700', marginTop: 20, textAlign: 'center' },
  text: { color: colors.ink300, fontSize: 16, textAlign: 'center', marginTop: 10, maxWidth: 520, lineHeight: 22 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 28 },
  splashWait: { alignItems: 'center', justifyContent: 'center' },
});
