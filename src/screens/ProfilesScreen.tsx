import React, { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ApiError, api, list } from '../api';
import { EASE } from '../anim';
import { TVField } from '../components/TVInput';
import { Avatar, avatarHue } from '../components/Avatar';
import { Icon } from '../icons';
import { haptic } from '../system';
import { dark } from '../theme';
import type { Profile, ProfileResume, User } from '../types';
import { Button, ErrorView, Focusable, Loading, isTV, useApi } from '../ui';
import { tServer, tr } from '../i18n';
import { ClapMark, Wordmark } from '../brand';

const RATINGS: Record<string, string> = { TP: tr('Tous publics'), 6: tr('6 ans et +'), 10: tr('10 ans et +'), 12: tr('12 ans et +'), 16: tr('16 ans et +') };

/**
 * « Qui regarde ? » façon studio : une grille de grands avatars sur un fond sombre et calme. Toucher un avatar
 * ouvre l'accueil du profil ; sous un profil qui a quelque chose en cours, une petite pastille ▶ reprend
 * directement la lecture (raccourci facultatif). Le code se tape sur un pavé plein écran.
 */
export function ProfilesScreen({ onChosen, onCancel, locked }: {
  onChosen: (u: User, resume?: ProfileResume) => void; onCancel?: () => void; locked?: boolean;
}) {
  const { data, error, loading, reload } = useApi<Profile[]>('/api/profiles');
  // Profil en attente de son code (ou du mot de passe), et la reprise demandée avec lui.
  const [asking, setAsking] = useState<{ profile: Profile; password: boolean; resume?: ProfileResume } | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [focusedId, setFocusedId] = useState<number | null>(null);
  const { width } = useWindowDimensions();

  /** Renvoie le message d'erreur à afficher sur le pavé (code faux…), ou rien. */
  const choose = async (p: Profile, body: { pin?: string; password?: string } = {}, resume?: ProfileResume): Promise<string | null> => {
    setBusy(true);
    setMessage('');
    try {
      const r = await api<{ user?: User }>(`/api/profiles/${p.id}/switch`, { method: 'POST', body });
      haptic('confirm');
      onChosen(r.user ?? p, resume);
      return null;
    } catch (e) {
      const needPassword = e instanceof ApiError && !!e.data.needPassword;
      if (e instanceof ApiError && (e.status === 403 || needPassword)) {
        if (!asking || asking.password !== needPassword) { setAsking({ profile: p, password: needPassword, resume }); return null; }
        return (e as Error).message;
      }
      setMessage((e as Error).message);
      return (e as Error).message;
    } finally {
      setBusy(false);
    }
  };

  if (!data) return loading ? <Loading /> : <ErrorView message={error ?? tr('Profils indisponibles')} onRetry={reload} />;
  const profiles = list(data);
  const focused = profiles.find((p) => p.id === focusedId) ?? profiles.find((p) => p.active) ?? profiles[0];

  if (asking) {
    const { profile, password, resume } = asking;
    const back = () => { setAsking(null); setMessage(''); };
    return (
      <Stage hue={avatarHue(profile)}>
        {password
          ? <PasswordPrompt profile={profile} busy={busy} onBack={back} onSubmit={(v) => choose(profile, { password: v }, resume)} />
          : <PinPad profile={profile} onBack={back} onSubmit={(pin) => choose(profile, { pin }, resume)} />}
      </Stage>
    );
  }

  const phone = !isTV && width < 600;
  const size = isTV ? 136 : phone ? Math.min(124, (width - 48 - 24) / 2 - 12) : 120;
  const open = (p: Profile, resume?: ProfileResume) => (p.hasPin && (!p.active || locked) ? setAsking({ profile: p, password: false, resume }) : void choose(p, {}, resume));
  return (
    <Stage hue={avatarHue(focused)}>
      {!isTV && (
        <View style={styles.brand}>
          <ClapMark size={26} light={false} />
          <Wordmark light={false} style={styles.brandText} />
        </View>
      )}
      <ScrollView style={styles.fill} contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{tr('Qui regarde ?')}</Text>
        {locked && <Text style={styles.lockedText}>{tr('Clap a été verrouillé : choisissez votre profil et tapez son code.')}</Text>}
        <View style={[styles.grid, phone && styles.gridPhone]}>
          {profiles.map((p, i) => {
            return (
              <ProfileTile key={p.id} profile={p} size={size} width={phone ? '50%' : size + 40} disabled={busy}
                on={isTV && focusedId === p.id} dim={isTV && focusedId != null && focusedId !== p.id} preferred={isTV && (p.active || i === 0)}
                onFocus={() => setFocusedId(p.id)} onBlur={() => setFocusedId((f) => (f === p.id ? null : f))}
                onPress={() => open(p)} onResume={p.resume ? () => open(p, p.resume!) : undefined} />
            );
          })}
        </View>
        {!!message && <Text style={styles.error}>{message}</Text>}
        {onCancel && <Button label={tr('Annuler')} variant="ghost" onPress={onCancel} style={{ marginTop: 28, alignSelf: 'center' }} />}
      </ScrollView>
    </Stage>
  );
}

function ProfileTile({ profile: p, size, width, on, dim, preferred, disabled, onPress, onResume, onFocus, onBlur }: {
  profile: Profile; size: number; width: number | `${number}%`; on: boolean; dim: boolean; preferred: boolean; disabled: boolean;
  onPress: () => void; onResume?: () => void; onFocus: () => void; onBlur: () => void;
}) {
  // Profil sélectionné : il se soulève, avec un halo à sa couleur.
  const lift = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(lift, { toValue: on ? 1 : 0, duration: 240, easing: EASE, useNativeDriver: true }).start(); }, [on, lift]);
  const hue = avatarHue(p);
  const rating = p.kid && p.maxRating ? RATINGS[p.maxRating] : null;
  const r = p.resume;
  const resumeLabel = r ? (r.subtitle ? `${r.title} · ${tServer(r.subtitle)}` : r.title) : '';
  return (
    <View style={[styles.cell, { width }]}>
    <Focusable onPress={onPress} onFocus={onFocus} onBlur={onBlur} disabled={disabled} hasTVPreferredFocus={preferred} scale={isTV ? 1.08 : 1.05}
      style={styles.tile} focusStyle={styles.tileFocused} feedback="tick"
      accessibilityLabel={p.hasPin ? tr('{0}, protégé par un code', [p.username]) : p.username}>
      <Animated.View style={[styles.avatarWrap, { shadowColor: hue, opacity: dim ? 0.55 : 1, transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }, on && styles.avatarOn]}>
        <Avatar user={p} size={size} />
      </Animated.View>
      <View style={[styles.nameRow, dim && styles.dim]}>
        <Text style={[styles.name, on && styles.nameOn]} numberOfLines={1}>{p.username}</Text>
        {p.hasPin && <Icon name="lock" size={14} color={dark.ink300} />}
      </View>
      {p.kid && <Text style={styles.kid}>{tr('Enfant')}{rating ? ` · ${rating}` : ''}</Text>}
    </Focusable>
    {/* Raccourci facultatif : choisir ce profil et reprendre directement ce qu'il regardait. */}
    {onResume && (
      <Focusable onPress={onResume} disabled={disabled} scale={1.05} style={styles.chip} focusStyle={styles.chipOn} feedback="tick"
        accessibilityLabel={tr('Reprendre {0} en tant que {1}', [resumeLabel, p.username])}>
        {({ focused }) => (<>
          <View style={[styles.chipPlay, focused && { backgroundColor: dark.ink950 }]}><Icon name="play" size={9} color={focused ? '#fff' : dark.ink950} strokeWidth={3} /></View>
          <Text style={[styles.chipText, focused && { color: dark.ink950 }]} numberOfLines={1}>{resumeLabel}</Text>
        </>)}
      </Focusable>
    )}
    </View>
  );
}

/** Fond sombre et calme : une lumière douce en haut, à la couleur du profil sélectionné (elle change en fondu). */
function Stage({ hue, children }: { hue: string; children: React.ReactNode }) {
  const [layers, setLayers] = useState([{ hue, n: 0 }]);
  useEffect(() => { setLayers((l) => (l[l.length - 1].hue === hue ? l : [...l.slice(-1), { hue, n: l[l.length - 1].n + 1 }])); }, [hue]);
  return (
    <View style={[styles.fill, { backgroundColor: '#07080b' }]}>
      <LinearGradient colors={['#1a1d27', '#07080b']} locations={[0, 0.62]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {layers.map((l) => <Tint key={l.n} hue={l.hue} />)}
      {children}
    </View>
  );
}

function Tint({ hue }: { hue: string }) {
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(o, { toValue: 1, duration: 450, easing: EASE, useNativeDriver: true }).start(); }, [o]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: o }]}>
      <LinearGradient colors={[`${hue}2e`, `${hue}0a`, 'transparent']} locations={[0, 0.35, 0.7]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/** Avatar du profil, en grand, avec son halo. */
function BigAvatar({ profile }: { profile: Profile }) {
  return (
    <View style={[styles.avatarWrap, styles.avatarOn, { shadowColor: avatarHue(profile), borderRadius: 34, borderWidth: 3, borderColor: '#fff' }]}>
      <Avatar user={profile} size={isTV ? 128 : 104} />
    </View>
  );
}

/** Code à 4 chiffres : pavé numérique (doigt ou télécommande), envoyé tout seul au quatrième chiffre. */
function PinPad({ profile, onSubmit, onBack }: { profile: Profile; onSubmit: (pin: string) => Promise<string | null>; onBack: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const busy = useRef(false);
  const shake = useRef(new Animated.Value(0)).current;
  const press = (d: string) => { setError(''); setPin((p) => (p.length < 4 ? p + d : p)); };
  useEffect(() => {
    if (pin.length !== 4 || busy.current) return;
    busy.current = true;
    void onSubmit(pin).then((err) => {
      busy.current = false;
      if (!err) return;
      setError(err);
      setPin('');
      haptic('long');
      shake.setValue(0);
      Animated.timing(shake, { toValue: 1, duration: 420, useNativeDriver: true }).start();
    });
  }, [pin, onSubmit, shake]);
  const key = isTV ? 72 : 68;
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  return (
    <ScrollView style={styles.fill} contentContainerStyle={styles.center}>
      <BigAvatar profile={profile} />
      <Text style={styles.padTitle}>{profile.username}</Text>
      <Text style={styles.padSub}>{tr('Tapez votre code')}</Text>
      <Animated.View accessibilityLabel={tr('{0} chiffres sur 4', [pin.length])} style={[styles.dots, { transform: [{ translateX: shake.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -10, 10, -6, 6, 0] }) }] }]}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.dot, i < pin.length && styles.dotOn, !!error && styles.dotError]} />)}
      </Animated.View>
      <Text style={[styles.error, !error && { opacity: 0 }]}>{error || tr('Code incorrect')}</Text>
      <View style={[styles.pad, { width: key * 3 + 24 * 2 }]}>
        {digits.map((d, i) => (
          <Focusable key={d} onPress={() => press(d)} hasTVPreferredFocus={isTV && i === 4} feedback="tick" style={[styles.key, { width: key, height: key, borderRadius: key / 2 }]} focusStyle={styles.keyOn} accessibilityLabel={d}>
            {({ focused }) => <Text style={[styles.keyText, focused && { color: dark.ink950 }]}>{d}</Text>}
          </Focusable>
        ))}
        <Focusable onPress={onBack} style={[styles.key, styles.keyGhost, { width: key, height: key, borderRadius: key / 2 }]} focusStyle={styles.keyOn} accessibilityLabel={tr('Retour')}>
          {({ focused }) => <Text style={[styles.keySmall, focused && { color: dark.ink950 }]}>{tr('Retour')}</Text>}
        </Focusable>
        <Focusable onPress={() => press('0')} feedback="tick" style={[styles.key, { width: key, height: key, borderRadius: key / 2 }]} focusStyle={styles.keyOn} accessibilityLabel="0">
          {({ focused }) => <Text style={[styles.keyText, focused && { color: dark.ink950 }]}>0</Text>}
        </Focusable>
        <Focusable onPress={() => setPin((p) => p.slice(0, -1))} style={[styles.key, styles.keyGhost, { width: key, height: key, borderRadius: key / 2 }]} focusStyle={styles.keyOn} accessibilityLabel={tr('Effacer')}>
          {({ focused }) => <Icon name="backspace" size={24} color={focused ? dark.ink950 : dark.ink300} />}
        </Focusable>
      </View>
    </ScrollView>
  );
}

/** Mot de passe du compte, demandé pour quitter un profil enfant vers un profil adulte sans code. */
function PasswordPrompt({ profile, busy, onSubmit, onBack }: { profile: Profile; busy: boolean; onSubmit: (v: string) => Promise<string | null>; onBack: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async (v = password) => { if (!v) return; setError((await onSubmit(v)) ?? ''); };
  return (
    <ScrollView style={styles.fill} contentContainerStyle={styles.center} keyboardShouldPersistTaps="handled">
      <BigAvatar profile={profile} />
      <Text style={styles.padTitle}>{profile.username}</Text>
      <Text style={styles.padSub}>{tr('Ce profil n’a pas de code : tapez le mot de passe du compte.')}</Text>
      {isTV ? (
        <TVField label={tr('Mot de passe du compte')} kind="password" value={password} onChangeText={setPassword} hasTVPreferredFocus style={{ width: 420, marginTop: 20 }} onSubmit={(v) => void submit(v)} />
      ) : (
        <TextInput value={password} onChangeText={setPassword} secureTextEntry autoFocus style={styles.input} onSubmitEditing={() => void submit()}
          placeholder={tr('Mot de passe')} placeholderTextColor={dark.ink500} autoCapitalize="none" autoCorrect={false} />
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
        <Button label={tr('Retour')} variant="secondary" onPress={onBack} />
        <Button label={tr('Continuer')} onPress={() => void submit()} disabled={busy || !password} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  brand: { position: 'absolute', top: 14, left: 22, flexDirection: 'row', alignItems: 'center', gap: 8, zIndex: 2 },
  brandText: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 64 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { color: '#fff', fontSize: isTV ? 40 : 26, fontWeight: '800', letterSpacing: -0.6, textAlign: 'center' },
  lockedText: { color: dark.ink300, fontSize: 14, textAlign: 'center', marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: isTV ? 28 : 20, marginTop: isTV ? 44 : 32 },
  gridPhone: { gap: 0, rowGap: 22, maxWidth: 360, alignSelf: 'center', width: '100%' },
  cell: { alignItems: 'center' },
  tile: { alignItems: 'center', padding: 6, borderRadius: 22, borderWidth: 0 },
  tileFocused: { borderColor: 'transparent' },
  avatarWrap: { borderRadius: 32, shadowOpacity: 0, shadowRadius: 24, shadowOffset: { width: 0, height: 14 }, elevation: 0 },
  avatarOn: { shadowOpacity: 0.85, elevation: 18 },
  dim: { opacity: 0.55 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, maxWidth: '100%' },
  name: { color: dark.ink300, fontSize: isTV ? 20 : 16, fontWeight: '600', flexShrink: 1 },
  nameOn: { color: '#fff', fontWeight: '800' },
  kid: { color: '#ffb199', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 3 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '92%', marginTop: 4, paddingLeft: 5, paddingRight: 11, paddingVertical: 4,
    borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  chipOn: { backgroundColor: '#fff', borderColor: '#fff' },
  chipPlay: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingLeft: 1 },
  chipText: { color: dark.ink100, fontSize: isTV ? 13 : 11.5, fontWeight: '600', flexShrink: 1 },
  padTitle: { color: '#fff', fontSize: isTV ? 40 : 32, fontWeight: '900', marginTop: 18 },
  padSub: { color: dark.ink300, fontSize: 14, marginTop: 4, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 16, marginTop: 26 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)' },
  dotOn: { backgroundColor: '#fff', borderColor: '#fff', transform: [{ scale: 1.1 }] },
  dotError: { backgroundColor: '#f87171', borderColor: '#f87171' },
  pad: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 14, marginTop: 8 },
  key: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 0 },
  keyGhost: { backgroundColor: 'transparent' },
  keyOn: { backgroundColor: '#fff' },
  keyText: { color: '#fff', fontSize: 26, fontWeight: '300' },
  keySmall: { color: dark.ink300, fontSize: 14 },
  input: {
    marginTop: 20, width: 280, height: 54, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 18,
    paddingHorizontal: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)',
  },
  error: { color: '#fca5a5', fontSize: 14, marginTop: 12, textAlign: 'center', minHeight: 20 },
});
