import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ApiError, api, saveApiToken } from '../api';
import { TVField } from '../components/TVInput';
import { QrCode } from '../components/QrCode';
import { colors } from '../theme';
import type { User } from '../types';
import { Button, isTV } from '../ui';
import { tr } from '../i18n';
import { ClapMark } from '../brand';

/** Nom de l'appareil dans « Appareils connectés » du serveur : « Clap · TV Sony BRAVIA 4K », « Clap · iPhone ». */
function deviceName() {
  const c = (Platform.constants ?? {}) as { Brand?: string; Model?: string; Manufacturer?: string };
  const kind = isTV ? tr('TV') : Platform.OS === 'ios' ? (Platform.isPad ? 'iPad' : 'iPhone') : tr('téléphone');
  const brand = c.Brand ?? c.Manufacturer ?? '';
  const model = c.Model ?? '';
  const what = [brand && !model.toLowerCase().startsWith(brand.toLowerCase()) ? brand[0].toUpperCase() + brand.slice(1) : '', model].filter(Boolean).join(' ');
  return `Clap · ${kind}${what ? ` ${what}` : ''}`.slice(0, 80);
}

type PairReply = { status?: string; token?: string; user?: User };

type Pairing = { ticket: string; code: string; path: string };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Télé : se connecter sans la télécommande. La télé affiche un QR code et un code ; on le scanne avec un téléphone
 * déjà connecté à Clap, on autorise, et la télé reçoit son jeton toute seule (elle demande régulièrement au serveur).
 * Un code expiré ou refusé est remplacé par un nouveau ; tout s'arrête quand on quitte l'écran.
 */
function TVPair({ server, onDone }: { server: string; onDone: (r: PairReply) => Promise<void> }) {
  const [pair, setPair] = useState<Pairing | null>(null);
  const [note, setNote] = useState('');
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    let active = true;
    /** Attend la réponse du téléphone pour ce code : vrai si la télé est connectée. */
    const follow = async (p: Pairing): Promise<boolean> => {
      while (active) {
        await wait(2000);
        if (!active) return false;
        try {
          const r = await api<PairReply>('/api/v1/auth/pair/poll', { method: 'POST', body: { ticket: p.ticket }, timeout: 8000 });
          if (r.status === 'approved' && r.token) { await doneRef.current(r); return true; }
        } catch (e) {
          if (e instanceof ApiError && (e.status === 410 || e.status === 403)) {
            setNote(e.status === 403 ? tr('Connexion refusée sur le téléphone. Nouveau code :') : '');
            return false;
          }
        }
      }
      return false;
    };
    void (async () => {
      while (active) {
        let p: Pairing;
        try {
          p = await api<Pairing>('/api/v1/auth/pair', { method: 'POST', body: { name: deviceName() } });
        } catch (e) {
          setNote((e as Error).message);
          await wait(10_000);
          continue;
        }
        if (!active) return;
        setPair(p);
        if (await follow(p)) return;
      }
    })();
    return () => { active = false; };
  }, []);

  const link = pair ? `${server}${pair.path}` : '';
  return (
    <View style={styles.pair}>
      <Text style={styles.pairTitle}>{tr('Avec votre téléphone')}</Text>
      <Text style={styles.pairText}>{tr('Scannez ce code avec un téléphone déjà connecté à Clap, puis touchez « Autoriser ». Rien à taper ici.')}</Text>
      <View style={styles.qr}>
        {pair ? <QrCode text={link} size={210} /> : <View style={{ width: 210, height: 210 }} />}
      </View>
      {!!note && <Text style={styles.pairText}>{note}</Text>}
      <Text style={styles.pairText}>{tr('Ou ouvrez {0}/appairer et tapez :', [server.replace(/^https:\/\//, '')])}</Text>
      <Text style={styles.pairCode}>{pair?.code ?? '····-····'}</Text>
    </View>
  );
}

export function LoginScreen({ server, onLoggedIn, onChangeServer }: { server: string; onLoggedIn: (u: User) => void; onChangeServer: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [ticket, setTicket] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextInput>(null);

  type LoginReply = { user?: User; twoFactor?: boolean; ticket?: string; token?: string };
  const finish = async (r: LoginReply) => {
    if (r.twoFactor && r.ticket) { setTicket(r.ticket); return; }
    if (r.token) await saveApiToken(r.token);
    if (r.user) onLoggedIn(r.user);
  };

  const submit = async (over: { password?: string; code?: string } = {}) => {
    if (busy) return;
    const pw = over.password ?? password;
    const otp = over.code ?? code;
    setBusy(true);
    setError('');
    try {
      if (ticket) {
        const body = { ticket, code: otp.replace(/\s/g, '') };
        await finish(await api<LoginReply>('/api/v1/auth/token/2fa', { method: 'POST', body }));
      } else {
        const body = { username: username.trim(), password: pw, name: deviceName() };
        await finish(await api<LoginReply>('/api/v1/auth/token', { method: 'POST', body }));
      }
    } catch (e) {
      if (e instanceof ApiError && e.data.restart) { setTicket(null); setCode(''); }
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const host = server.replace(/^https?:\/\//, '');
  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={isTV && !ticket ? styles.tvSplit : undefined}>
        {isTV && !ticket && <TVPair server={server} onDone={finish} />}
        <View style={[styles.card, isTV && !ticket && { width: 480 }]}>
          <ClapMark size={72} style={styles.logo} />
          <Text style={styles.title}>{ticket ? tr('Code de vérification') : tr('Connexion')}</Text>
          <Text style={styles.sub}>{ticket ? tr('Entrez le code à 6 chiffres de votre application d’authentification (ou un code de secours).') : host}</Text>
          {isTV ? (ticket ? (
            <TVField label={tr('Code de vérification')} kind="number" value={code} onChangeText={setCode} placeholder="123 456" hasTVPreferredFocus onSubmit={(v) => void submit({ code: v })} />
          ) : (
            <View style={{ gap: 14 }}>
              <TVField label={tr('Nom d’utilisateur')} value={username} onChangeText={setUsername} placeholder={tr('Votre identifiant')} hasTVPreferredFocus />
              <TVField label={tr('Mot de passe')} kind="password" value={password} onChangeText={setPassword} placeholder="••••••••"
                onSubmit={(v) => { if (username.trim()) void submit({ password: v }); }} />
            </View>
          )) : ticket ? (
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="123 456"
              placeholderTextColor={colors.ink500}
              style={[styles.input, styles.code]}
              keyboardType="number-pad"
              autoFocus
              onSubmitEditing={() => void submit()}
              textContentType="oneTimeCode"
            />
          ) : (
            <>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder={tr('Nom d’utilisateur')}
                placeholderTextColor={colors.ink500}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="username"
                autoComplete="username"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                hasTVPreferredFocus={isTV}
              />
              <TextInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                placeholder={tr('Mot de passe')}
                placeholderTextColor={colors.ink500}
                style={styles.input}
                secureTextEntry
                textContentType="password"
                autoComplete="password"
                returnKeyType="go"
                onSubmitEditing={() => void submit()}
              />
            </>
          )}
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button label={busy ? tr('Connexion…') : ticket ? tr('Valider') : tr('Se connecter')} onPress={() => void submit()} disabled={busy || (ticket ? !code.trim() : !username.trim() || !password)} style={{ marginTop: 18 }} />
          <Button label={ticket ? tr('Retour') : tr('Changer de serveur')} variant="ghost" onPress={ticket ? () => { setTicket(null); setCode(''); setError(''); } : onChangeServer} style={{ marginTop: 6 }} />
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: isTV ? 560 : 420, alignSelf: 'center' },
  logo: { alignSelf: 'center', marginBottom: 18 },
  title: { color: colors.white, fontSize: 28, fontWeight: '800', textAlign: 'center' },
  sub: { color: colors.ink300, fontSize: 15, textAlign: 'center', marginTop: 6, marginBottom: 22, lineHeight: 21 },
  input: {
    height: 54, borderRadius: 14, backgroundColor: colors.ink800, color: colors.white, fontSize: 17,
    paddingHorizontal: 16, marginTop: 12, borderWidth: 2, borderColor: colors.ink700,
  },
  tvSplit: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 56 },
  pair: { width: 340, alignItems: 'center' },
  pairTitle: { color: colors.white, fontSize: 22, fontWeight: '800' },
  pairText: { color: colors.ink300, fontSize: 14, textAlign: 'center', lineHeight: 20, marginTop: 8 },
  qr: { marginTop: 16, marginBottom: 8, borderRadius: 16, overflow: 'hidden', padding: 6, backgroundColor: '#fff' },
  pairCode: { color: colors.white, fontSize: 30, fontWeight: '800', letterSpacing: 6, marginTop: 6, fontVariant: ['tabular-nums'] },
  code: { textAlign: 'center', fontSize: 26, letterSpacing: 6, fontWeight: '700' },
  error: { color: colors.error, fontSize: 14, marginTop: 14, textAlign: 'center' },
});
