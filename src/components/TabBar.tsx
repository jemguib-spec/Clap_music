import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE } from '../anim';
import { Icon, type IconName } from '../icons';
import { TV_RAIL } from '../layout';
import { useNav, type Tab } from '../nav';
import { focusView } from '../system';
import { colors, isLight, veil } from '../theme';
import type { User } from '../types';
import { usePlayer } from '../music/player';
import { FocusZone, Focusable, isTV, tabFocusTarget } from '../ui';
import { Avatar } from './Avatar';
import { tr } from '../i18n';
import { ClapMark, Wordmark } from '../brand';

const TABS: { tab: Tab; label: string; icon: IconName }[] = [
  { tab: 'home', label: tr('Écouter'), icon: 'music' },
  { tab: 'library', label: tr('Bibliothèque'), icon: 'disc' },
  { tab: 'search', label: tr('Recherche'), icon: 'search' },
  { tab: 'account', label: tr('Profil'), icon: 'user' },
];
const ACCOUNT = TABS.length - 1;

// ---------- La barre se range quand on fait défiler vers le bas, et revient dès qu'on remonte ----------
const tuck = new Animated.Value(0);
let tucked = false;
export function setTabBarTucked(on: boolean) {
  if (on === tucked) return;
  tucked = on;
  Animated.timing(tuck, { toValue: on ? 1 : 0, duration: 280, easing: EASE, useNativeDriver: true }).start();
}

/** À brancher sur le onScroll d'une liste d'onglet. */
export function useTabBarScroll() {
  const last = useRef(0);
  return useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isTV) return;
    const y = e.nativeEvent.contentOffset.y;
    const dy = y - last.current;
    last.current = y;
    if (y < 60) setTabBarTucked(false);
    else if (dy > 8) setTabBarTucked(true);
    else if (dy < -8) setTabBarTucked(false);
  }, []);
}

/** Hauteur occupée par la barre flottante (pour que le contenu défile au-dessus). */
export const useTabBarSpace = () => {
  const insets = useSafeAreaInsets();
  return isTV ? 0 : 66 + Math.max(insets.bottom, 10) + 10;
};

/** Barre d'onglets flottante et translucide (téléphone, tablette) ; menu latéral sur la télé. */
export function TabBar({ tab, onChange, user }: { tab: Tab; onChange: (t: Tab) => void; user: User | null }) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, TABS.findIndex((t) => t.tab === tab));
  const slide = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    Animated.spring(slide, { toValue: index, useNativeDriver: true, speed: 18, bounciness: 7 }).start();
    setTabBarTucked(false);
  }, [index, slide]);

  if (isTV) return <TVRail tab={tab} onChange={onChange} user={user} />;

  const bottom = Math.max(insets.bottom, 10);
  const cell = width ? (width - 12) / TABS.length : 0;
  return (
    <Animated.View
      style={[styles.wrap, { bottom, transform: [{ translateY: tuck.interpolate({ inputRange: [0, 1], outputRange: [0, 66 + bottom + 20] }) }] }]}
      pointerEvents="box-none"
    >
      <View style={styles.bar} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {cell > 0 && (
          <Animated.View style={[styles.indicator, { width: cell, transform: [{ translateX: Animated.multiply(slide, cell) }] }]} />
        )}
        {TABS.map((t) => (
          <TabItem key={t.tab} active={tab === t.tab} label={t.label} icon={t.icon} user={t.tab === 'account' ? user : null} onPress={() => onChange(t.tab)} />
        ))}
      </View>
    </Animated.View>
  );
}

/**
 * Télé : menu latéral à gauche, pensé pour la télécommande. Replié, c'est une fine colonne d'icônes où
 * la page en cours est marquée d'une pastille ; dès qu'il prend le focus (flèche gauche), il se déplie
 * avec les libellés par-dessus un dégradé sombre, et l'entrée sélectionnée devient une pilule blanche.
 */
// Télé : « Lecture en cours » ouvre le grand lecteur par-dessus (ce n'est pas un onglet).
const PLAYING = { tab: 'playing' as Tab, label: tr('Lecture en cours'), icon: 'play' as IconName };
const RAIL_OPEN = 196;
// Texte et icône sur la pilule blanche de l'entrée sélectionnée.
const RAIL_INK = '#0b0c10';
type RailEntry = { tab: Tab; label: string; icon: IconName };

function TVRail({ tab, onChange, user }: { tab: Tab; onChange: (t: Tab) => void; user: User | null }) {
  const nav = useNav();
  const playing = usePlayer().index >= 0;
  const [expanded, setExpanded] = useState(false);
  const focusCount = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const open = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(open, { toValue: expanded ? 1 : 0, duration: 220, easing: EASE, useNativeDriver: false }).start();
  }, [expanded, open]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  // Passer d'une entrée à l'autre fait « quitter » puis « entrer » : on attend un instant avant de replier.
  const focusChange = (d: 1 | -1) => {
    focusCount.current = Math.max(0, focusCount.current + d);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setExpanded(focusCount.current > 0), d > 0 ? 0 : 80);
  };
  // Une entrée choisie : la page reprend le focus (là où on l'avait laissée), donc le menu se replie.
  const picked = useRef(false);
  useEffect(() => {
    if (!picked.current) return;
    picked.current = false;
    // Une image plus tard : les éléments d'une page qui vient d'apparaître se sont déjà fait connaître.
    requestAnimationFrame(() => focusView(tabFocusTarget(tab)));
  }, [tab]);
  const choose = (t: RailEntry) => {
    if (t === PLAYING) nav.push({ name: 'nowPlaying' });
    else if (t.tab === tab) focusView(tabFocusTarget(tab));
    else { picked.current = true; onChange(t.tab); }
  };
  const width = open.interpolate({ inputRange: [0, 1], outputRange: [TV_RAIL, RAIL_OPEN] });
  // Recherche, Écouter, Bibliothèque ; puis « Lecture en cours » pendant l'écoute. Le profil reste en bas, à part.
  const groups = useMemo(() => [
    { title: null, entries: [TABS[2]!, TABS[0]!, TABS[1]!] },
    { title: tr('Écoute'), entries: playing ? [PLAYING] : [] },
  ].filter((g) => g.entries.length > 0), [playing]);
  // Haut / bas d'une entrée à l'autre, dans l'ordre du menu : Android ne trouve pas seul une entrée que
  // le menu n'a pas encore fait défiler à l'écran, et irait chercher le plus proche dans la page.
  const order = useMemo(() => [...groups.flatMap((g) => g.entries.map((e) => e.tab)), TABS[ACCOUNT]!.tab], [groups]);
  const [nodes, setNodes] = useState<Partial<Record<Tab, number>>>({});
  const nodeOf = useRef(new Map<Tab, (tag: number | null) => void>()).current;
  const onNode = (t: Tab) => {
    let f = nodeOf.get(t);
    if (!f) {
      f = (tag) => setNodes((n) => (n[t] === (tag ?? undefined) ? n : { ...n, [t]: tag ?? undefined }));
      nodeOf.set(t, f);
    }
    return f;
  };

  const item = (t: RailEntry) => {
    const active = tab === t.tab;
    const i = order.indexOf(t.tab);
    const right = tabFocusTarget(tab);
    const label = t.tab === 'account' ? user?.username ?? t.label : t.label;
    return (
      <Focusable
        key={t.tab}
        onPress={() => choose(t)}
        zoneEntry={active}
        // Le menu est au bord de l'écran : rien à sa gauche, ni au-dessus de la première entrée, ni sous la dernière.
        trap={['left', ...(i === 0 ? ['up' as const] : []), ...(i === order.length - 1 ? ['down' as const] : [])]}
        onNode={onNode(t.tab)}
        // Flèche droite : retour sur le dernier élément choisi de la page.
        next={{ nextFocusUp: i > 0 ? nodes[order[i - 1]!] : undefined, nextFocusDown: nodes[order[i + 1]!], ...(right != null ? { nextFocusRight: right } : null) }}
        onFocus={() => focusChange(1)}
        onBlur={() => focusChange(-1)}
        scale={1}
        focusStyle={styles.railFocused}
        style={[styles.railItem, active && styles.railActive]}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={label}
      >
        {({ focused }) => (
          <>
            <View style={styles.railIcon}>
              {t.tab === 'account' && user ? (
                <View style={[styles.avatarRing, active && { borderColor: focused ? RAIL_INK : colors.clap400 }]}><Avatar user={user} size={18} /></View>
              ) : (
                <Icon name={t.icon} size={18} color={focused ? RAIL_INK : active ? colors.clap400 : 'rgba(255,255,255,0.62)'} strokeWidth={active || focused ? 2.3 : 1.8} />
              )}
            </View>
            <Animated.Text numberOfLines={1} style={[styles.railLabel, { opacity: open }, focused ? { color: RAIL_INK } : active && styles.railLabelActive]}>{label}</Animated.Text>
          </>
        )}
      </Focusable>
    );
  };

  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: open }]}>
        <LinearGradient colors={['rgba(5,6,9,0.97)', 'rgba(5,6,9,0.9)', 'rgba(5,6,9,0)']} locations={[0, 0.24, 0.48]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={[styles.rail, { width }]}>
        <View style={styles.railBrand}>
          <ClapMark size={24} light={false} />
          <Animated.View style={{ opacity: open }}><Wordmark light={false} style={styles.railWordmark} /></Animated.View>
        </View>
        {/* Gauche depuis la page : on arrive toujours sur l'entrée de la page en cours, pas sur la plus proche. */}
        <FocusZone>
          {/* Les rubriques peuvent allonger le menu : il défile alors avec la sélection. */}
          <ScrollView style={styles.railScroll} contentContainerStyle={styles.railItems} showsVerticalScrollIndicator={false}>
            {groups.map((g) => (
              <React.Fragment key={g.title ?? ''}>
                {/* Replié : un trait entre les parties. Déplié : le trait laisse place au titre de la partie. */}
                {g.title && (
                  <View style={styles.railGroup}>
                    <Animated.View style={[styles.railDivider, { opacity: Animated.subtract(1, open) }]} />
                    <Animated.Text numberOfLines={1} style={[styles.railGroupTitle, { opacity: open }]}>{g.title}</Animated.Text>
                  </View>
                )}
                {g.entries.map(item)}
              </React.Fragment>
            ))}
          </ScrollView>
          <View style={styles.railFoot}>{item(TABS[ACCOUNT]!)}</View>
        </FocusZone>
      </Animated.View>
    </>
  );
}

function TabItem({ active, label, icon, user, onPress }: { active: boolean; label: string; icon: IconName; user: User | null; onPress: () => void }) {
  const s = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: active ? 1 : 0, useNativeDriver: true, speed: 20, bounciness: 10 }).start();
  }, [active, s]);
  return (
    <Focusable onPress={onPress} feedback="tick" style={styles.tab} scale={1} pressScale={0.9} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={label}>
      <Animated.View style={{ transform: [{ scale: s.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }, { translateY: s.interpolate({ inputRange: [0, 1], outputRange: [0, -1] }) }] }}>
        {user ? (
          <View style={[styles.avatarRing, active && { borderColor: colors.clap400 }]}><Avatar user={user} size={22} /></View>
        ) : (
          <Icon name={icon} size={22} color={active ? colors.clap400 : colors.ink500} strokeWidth={active ? 2.3 : 1.9} />
        )}
      </Animated.View>
      <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>{label}</Text>
    </Focusable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  bar: {
    flexDirection: 'row', height: 66, borderRadius: 26, padding: 6, width: '100%', maxWidth: 520,
    backgroundColor: colors.bar, borderWidth: StyleSheet.hairlineWidth, borderColor: veil(0.14),
    shadowColor: '#000', shadowOpacity: isLight() ? 0.14 : 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 16,
  },
  indicator: { position: 'absolute', top: 6, bottom: 6, left: 6, borderRadius: 20, backgroundColor: 'rgba(255,106,77,0.13)' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  avatarRing: { borderRadius: 9, borderWidth: 1.5, borderColor: 'transparent', padding: 1 },
  label: { color: colors.ink500, fontSize: 10.5, fontWeight: '600', letterSpacing: 0.2 },
  labelActive: { color: colors.white },
  // Replié : une fine colonne d'icônes sans fond, posée sur l'image. Déplié : les libellés apparaissent
  // par-dessus un dégradé sombre, sans panneau opaque.
  rail: { position: 'absolute', top: 0, bottom: 0, left: 0, paddingTop: 24, paddingBottom: 20 },
  railBrand: { flexDirection: 'row', alignItems: 'center', height: 32, paddingLeft: 15, gap: 12, marginBottom: 8 },
  railWordmark: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: -0.4, width: 120 },
  railScroll: { flex: 1 },
  railItems: { flexGrow: 1, justifyContent: 'center', gap: 2, paddingVertical: 8 },
  railItem: { flexDirection: 'row', alignItems: 'center', height: 32, marginHorizontal: 9, borderRadius: 16, paddingLeft: 8, gap: 12, overflow: 'hidden' },
  // Page en cours : pastille teintée, icône orangée.
  railActive: { backgroundColor: 'rgba(255,106,77,0.16)' },
  railFocused: { backgroundColor: '#fff', borderColor: 'transparent' },
  railIcon: { width: 22, alignItems: 'center' },
  railLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 15, fontWeight: '600', flexShrink: 0, width: 130 },
  railLabelActive: { color: '#fff', fontWeight: '700' },
  railGroup: { height: 26, justifyContent: 'flex-end', marginTop: 6, marginBottom: 2 },
  railDivider: { position: 'absolute', left: 18, width: 20, top: 13, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.22)' },
  railGroupTitle: { color: 'rgba(255,255,255,0.4)', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase', paddingLeft: 17, paddingBottom: 3, width: 170 },
  railFoot: { paddingTop: 4 },
});
