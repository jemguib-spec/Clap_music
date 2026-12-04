import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { onUiSoundsChange, setUiSounds, uiSoundsEnabled } from '../sounds';
import { APP_VERSION } from '../api';
import { Avatar } from '../components/Avatar';
import { PAD } from '../layout';
import { getQuality, setQuality, type Quality } from '../music/player';
import { Icon, type IconName } from '../icons';
import { useNav } from '../nav';
import { useTabBarScroll } from '../components/TabBar';
import { TV_RAIL } from '../layout';
import { colors } from '../theme';
import type { User } from '../types';
import { Focusable, isTV } from '../ui';
import { lang, tr, type Lang } from '../i18n';
import { setLangSetting } from '../storage';
import { reloadInterface } from '../appearance';

/** Langue de l'appli : automatique (celle du téléphone), français ou anglais. L'interface se recharge. */
function chooseLanguage() {
  const pick = (v: 'auto' | Lang) => { void setLangSetting(v).then(() => reloadInterface('home')); };
  Alert.alert(tr('Langue de l’appli'), undefined, [
    { text: tr('Automatique (langue du téléphone)'), onPress: () => pick('auto') },
    { text: 'Français', onPress: () => pick('fr') },
    { text: 'English', onPress: () => pick('en') },
  ], { cancelable: true });
}
const langLabel = () => (lang === 'en' ? 'English' : 'Français');

const QUALITIES: { value: Quality; label: string; detail: string }[] = [
  { value: 'original', label: tr('Fichier d’origine'), detail: tr('Meilleure qualité (FLAC, MP3… tels quels)') },
  { value: '256', label: tr('Haute (AAC 256 kb/s)'), detail: tr('Moins de données, presque la même qualité') },
  { value: '128', label: tr('Économie (AAC 128 kb/s)'), detail: tr('Pour les données mobiles') },
];
const qualityLabel = () => QUALITIES.find((q) => q.value === getQuality())?.label ?? '';
/** Qualité d'écoute : fichier d'origine, ou converti par le serveur (moins de données). */
function chooseQuality(done: () => void) {
  Alert.alert(tr('Qualité d’écoute'), tr('S’applique aux prochains morceaux lancés.'), [
    ...QUALITIES.map((q) => ({ text: q.label, onPress: () => { setQuality(q.value); done(); } })),
  ], { cancelable: true });
}

/** Profil : écoute (qualité), apparence, langue, sécurité du compte, serveur, déconnexion. */
export function AccountScreen({ user, server, serverVersion, topInset, bottomInset, unread = 0, onSwitchProfile, onChangeServer, onLogout }: {
  user: User; server: string; serverVersion?: string; topInset: number; bottomInset: number; unread?: number;
  onSwitchProfile: () => void; onChangeServer: () => void; onLogout: () => void;
}) {
  const onTabScroll = useTabBarScroll();
  const nav = useNav();
  const [, redraw] = useState(0);
  if (isTV) return <TVAccount {...{ user, server, serverVersion, unread, onSwitchProfile, onChangeServer, onLogout }} />;
  return (
    <ScrollView onScroll={onTabScroll} scrollEventThrottle={32} style={styles.fill} contentContainerStyle={{ paddingTop: topInset + 20, paddingBottom: bottomInset + 24, paddingHorizontal: PAD, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
      <View style={styles.head}>
        <Avatar user={user} size={72} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user.username}</Text>
          <Text style={styles.sub}>{server.replace(/^https?:\/\//, '')}</Text>
        </View>
      </View>
      <View style={styles.group}>
        <Item icon="audio" label={tr('Qualité d’écoute')} detail={qualityLabel()} onPress={() => chooseQuality(() => redraw((n) => n + 1))} first />
        <Item icon="globe" label={tr('Langue')} detail={langLabel()} onPress={chooseLanguage} />
        {!isTV && <Item icon="palette" label={tr('Apparence')} detail={tr('Thème clair, sombre ou automatique')} onPress={() => nav.push({ name: 'appearance' })} />}
        {(user.profileCount ?? 1) > 1 && <Item icon="users" label={tr('Changer de profil')} onPress={onSwitchProfile} />}
        <Item icon="globe" label={tr('Ouvrir Clap dans le navigateur')} detail={tr('Réglages et administration')} onPress={() => void Linking.openURL(server)} />
      </View>
      <View style={styles.group}>
        {!user.kid && <Item icon="shield" label={tr('Double authentification')} detail={tr('Un code de votre téléphone en plus du mot de passe')} onPress={() => nav.push({ name: 'twoFactor' })} />}
        <Item icon="lock" label={tr('Appareils connectés')} detail={tr('Voir et déconnecter les appareils du compte')} onPress={() => nav.push({ name: 'devices' })} />
        <Item icon="info" label={tr('Logiciels libres')} detail={tr('Licences des bibliothèques de l’appli')} onPress={() => nav.push({ name: 'licenses' })} />
        <Item icon="server" label={tr('Changer de serveur')} onPress={onChangeServer} />
        <Item icon="logout" label={tr('Se déconnecter')} onPress={onLogout} danger />
      </View>
      <Text style={styles.version}>Clap Musique {APP_VERSION}{serverVersion ? tr(' · serveur {0}', [serverVersion]) : ''}</Text>
    </ScrollView>
  );
}

/**
 * Télé : le profil à gauche, en grand ; à droite, une grille de grandes tuiles lisibles depuis le canapé.
 * Les actions de compte (profil, serveur, déconnexion) restent sous le profil, plus discrètes.
 */
function TVAccount({ user, server, serverVersion, unread = 0, onSwitchProfile, onChangeServer, onLogout }: {
  user: User; server: string; serverVersion?: string; unread?: number;
  onSwitchProfile: () => void; onChangeServer: () => void; onLogout: () => void;
}) {
  const nav = useNav();
  const { width, height } = useWindowDimensions();
  const tile = Math.floor((width - TV_RAIL - 56 * 2 - 16 * 3) / 4);
  const [sounds, setSounds] = useState(uiSoundsEnabled());
  useEffect(() => onUiSoundsChange(setSounds), []);
  const [, redraw] = useState(0);
  const tiles: { icon: IconName; label: string; detail: string; onPress: () => void; badge?: number; tint: string }[] = [
    { icon: 'audio', label: tr('Qualité d’écoute'), detail: qualityLabel(), onPress: () => chooseQuality(() => redraw((n) => n + 1)), tint: '#ff6a4d' },
    { icon: 'globe', label: tr('Clap sur le web'), detail: tr('Réglages et administration'), onPress: () => void Linking.openURL(server), tint: '#b893ff' },
    { icon: 'globe', label: tr('Langue'), detail: langLabel(), onPress: chooseLanguage, tint: '#6fb3ff' },
    { icon: 'lock', label: tr('Appareils connectés'), detail: tr('Voir et déconnecter'), onPress: () => nav.push({ name: 'devices' }), tint: '#9fb4ff' },
    { icon: 'info', label: tr('Logiciels libres'), detail: tr('Licences de l’appli'), onPress: () => nav.push({ name: 'licenses' }), tint: '#a8b3c7' },
    { icon: 'audio', label: tr('Sons de navigation'), detail: sounds ? tr('Activés') : tr('Désactivés'), onPress: () => setUiSounds(!sounds), tint: '#ff8ac2' },
  ];
  return (
    <ScrollView style={styles.fill} contentContainerStyle={[styles.tv, { minHeight: height }]}>
      <LinearGradient colors={['rgba(255,106,77,0.16)', 'rgba(255,106,77,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={styles.tvHead}>
        <Avatar user={user} size={72} />
        <View style={{ flex: 1 }}>
          <Text style={styles.tvName} numberOfLines={1}>{user.username}</Text>
          <Text style={styles.tvServer} numberOfLines={1}>{server.replace(/^https?:\/\//, '')}  ·  Clap Musique {APP_VERSION}{serverVersion ? tr('  ·  serveur {0}', [serverVersion]) : ''}</Text>
        </View>
        <View style={styles.tvActions}>
          {(user.profileCount ?? 1) > 1 && <TVAction icon="users" label={tr('Changer de profil')} onPress={onSwitchProfile} />}
          <TVAction icon="server" label={tr('Serveur')} onPress={onChangeServer} />
          <TVAction icon="logout" label={tr('Se déconnecter')} onPress={onLogout} danger />
        </View>
      </View>
      <View style={styles.tvGrid}>
        {tiles.map((t, i) => (
          <Focusable key={t.label} onPress={t.onPress} hasTVPreferredFocus={i === 0} style={[styles.tile, { width: tile, height: 128 }]} accessibilityLabel={t.label}>
            <View style={[styles.tileIcon, { backgroundColor: `${t.tint}26` }]}>
              <Icon name={t.icon} size={20} color={t.tint} strokeWidth={2.1} />
            </View>
            <Text style={styles.tileLabel} numberOfLines={1}>{t.label}</Text>
            <Text style={styles.tileDetail} numberOfLines={1}>{t.detail}</Text>
            {!!t.badge && <Text style={[styles.badge, styles.tileBadge]}>{t.badge > 9 ? '9+' : t.badge}</Text>}
          </Focusable>
        ))}
      </View>
    </ScrollView>
  );
}

function TVAction({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Focusable onPress={onPress} style={styles.tvAction} focusStyle={styles.tvActionOn} scale={1.03} accessibilityLabel={label}>
      {({ focused }) => (<>
        <Icon name={icon} size={20} color={focused ? colors.ink950 : danger ? colors.error : colors.ink300} />
        <Text style={[styles.tvActionLabel, danger && { color: colors.error }, focused && { color: colors.ink950 }]}>{label}</Text>
      </>)}
    </Focusable>
  );
}

function Item({ icon, label, detail, onPress, danger, first, badge }: { icon: IconName; label: string; detail?: string; onPress: () => void; danger?: boolean; first?: boolean; badge?: number }) {
  return (
    <Focusable onPress={onPress} style={styles.item} scale={1.02} hasTVPreferredFocus={isTV && first} accessibilityLabel={label}>
      <Icon name={icon} size={22} color={danger ? colors.error : colors.ink100} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.label, danger && { color: colors.error }]}>{label}</Text>
        {!!detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
      {!!badge && <Text style={styles.badge}>{badge > 9 ? '9+' : badge}</Text>}
      <Icon name="chevronRight" size={18} color={colors.ink500} />
    </Focusable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24 },
  name: { color: colors.white, fontSize: 24, fontWeight: '800' },
  sub: { color: colors.ink300, fontSize: 14, marginTop: 2 },
  group: { backgroundColor: colors.ink900, borderRadius: 18, marginBottom: 16, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.ink800 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 15, borderWidth: 2, borderColor: 'transparent', borderRadius: 16 },
  label: { color: colors.ink100, fontSize: 16, fontWeight: '600' },
  detail: { color: colors.ink500, fontSize: 13, marginTop: 2 },
  badge: { color: colors.onAccent, backgroundColor: colors.clap500, fontSize: 12, fontWeight: '800', minWidth: 22, textAlign: 'center', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 11, overflow: 'hidden' },
  version: { color: colors.ink500, fontSize: 12, marginTop: 8 },
  // Télé : la page passe sous le menu (le dégradé va jusqu'au bord), le contenu s'en écarte.
  tv: { paddingTop: 44, paddingBottom: 40, paddingLeft: TV_RAIL + 56, paddingRight: 56 },
  tvHead: { flexDirection: 'row', alignItems: 'center', gap: 24, marginBottom: 36 },
  tvName: { color: colors.white, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 },
  tvServer: { color: colors.ink300, fontSize: 12.5, marginTop: 4 },
  tvActions: { flexDirection: 'row', gap: 10 },
  tvAction: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 2, borderColor: 'transparent', backgroundColor: 'rgba(255,255,255,0.07)' },
  tvActionOn: { backgroundColor: colors.white, borderColor: colors.white },
  tvActionLabel: { color: colors.ink100, fontSize: 13.5, fontWeight: '700' },
  tvGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  tile: { padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 2, borderColor: 'transparent', justifyContent: 'flex-end' },
  tileIcon: { marginBottom: 'auto', width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { color: colors.white, fontSize: 16, fontWeight: '800' },
  tileDetail: { color: colors.ink300, fontSize: 12, marginTop: 3 },
  tileBadge: { position: 'absolute', top: 20, right: 20, fontSize: 14, minWidth: 28, borderRadius: 14, paddingVertical: 4 },
});
