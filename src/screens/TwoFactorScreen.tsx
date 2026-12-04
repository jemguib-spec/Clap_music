import React, { useState } from 'react';
import { Linking, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, api } from '../api';
import { FadeIn, Skeleton, toast } from '../anim';
import { ScreenHeader } from '../components/common';
import { PAD } from '../layout';
import { QrCode } from '../components/QrCode';
import { Icon } from '../icons';
import { colors } from '../theme';
import { Button, ErrorView, useApi } from '../ui';
import { tr } from '../i18n';

interface TwoFactor { enabled: boolean; backupCodesLeft: number; backupCodes?: string[] }

/** Ce qui attend une saisie : mot de passe (ou code du profil) demandé par le serveur, ou code de l'appli d'authentification. */
type Ask =
  | { kind: 'confirm'; with: 'pin' | 'password'; retry: () => Promise<void> }
  | { kind: 'code'; action: 'regen' | 'disable' };

/**
 * Double authentification du compte (comme Réglages › Mon compte et sécurité sur le site) : en plus du mot de passe,
 * un code à 6 chiffres donné par une appli d'authentification. Sur le téléphone, la clé s'ouvre directement dans l'appli.
 */
export function TwoFactorScreen({ isAdmin }: { isAdmin: boolean }) {
  const insets = useSafeAreaInsets();
  const { data, error, reload, setData } = useApi<TwoFactor>('/api/account/2fa');
  const [setup, setSetup] = useState<{ secret: string; url: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [input, setInput] = useState('');
  const [code, setCode] = useState('');
  const [fault, setFault] = useState('');
  const [busy, setBusy] = useState(false);

  /** Le serveur peut d'abord demander le mot de passe (428) : on le demande, puis on refait l'action. */
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setFault('');
    try {
      await fn();
    } catch (e) {
      if (e instanceof ApiError && e.status === 428) {
        setInput('');
        setAsk({ kind: 'confirm', with: e.data.confirm === 'pin' ? 'pin' : 'password', retry: fn });
      } else setFault((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const start = () => run(async () => {
    setSetup(await api<{ secret: string; url: string }>('/api/account/2fa/setup', { method: 'POST' }));
    setCode('');
  });
  const enable = () => run(async () => {
    const r = await api<TwoFactor>('/api/account/2fa/enable', { method: 'POST', body: { code: code.replace(/\s/g, '') } });
    setSetup(null);
    setCodes(r.backupCodes ?? null);
    setData(r);
    toast(tr('Double authentification activée'), 'check');
  });

  const submit = async () => {
    const a = ask;
    const value = input.trim();
    if (!a || !value) return;
    if (a.kind === 'confirm') {
      await run(async () => {
        await api('/api/session/confirm', { method: 'POST', body: a.with === 'pin' ? { pin: value } : { password: value } });
        setAsk(null);
        await a.retry();
      });
      return;
    }
    await run(async () => {
      if (a.action === 'regen') {
        const r = await api<TwoFactor>('/api/account/2fa/backup-codes', { method: 'POST', body: { code: value } });
        setCodes(r.backupCodes ?? null);
        setData(r);
      } else {
        setData(await api<TwoFactor>('/api/account/2fa', { method: 'DELETE', body: { code: value } }));
        toast(tr('Double authentification désactivée'), 'close');
      }
      setAsk(null);
    });
  };

  const shareCodes = (list: string[]) => {
    void Share.share({ message: tr('Codes de secours Clap (chacun ne sert qu’une fois)\n\n{0}\n', [list.join('\n')]) }).catch(() => {});
  };

  const askCode = (action: 'regen' | 'disable') => { setInput(''); setFault(''); setAsk({ kind: 'code', action }); };

  return (
    <View style={styles.fill}>
      <ScreenHeader title={tr('Double authentification')} />
      {error && !data ? <ErrorView message={error} onRetry={reload} /> : !data ? (
        <View style={{ paddingHorizontal: PAD, gap: 10 }}><Skeleton style={{ height: 120 }} /></View>
      ) : (
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
          <Text style={styles.lede}>
            {tr('En plus du mot de passe, un code à 6 chiffres donné par une appli sur votre téléphone (Google Authenticator, Microsoft Authenticator, 2FAS, Aegis, Bitwarden…). Un mot de passe volé ne suffit plus.')}
          </Text>

          {ask && (
            <FadeIn style={styles.card}>
              <Text style={styles.cardTitle}>
                {ask.kind === 'confirm' ? tr('Confirmer votre identité')
                  : ask.action === 'regen' ? tr('Créer de nouveaux codes de secours ?') : tr('Désactiver la double authentification ?')}
              </Text>
              <Text style={styles.text}>
                {ask.kind === 'confirm'
                  ? ask.with === 'pin' ? tr('Pour confirmer, entrez le code de ce profil.') : tr('Pour confirmer, entrez le mot de passe du compte.')
                  : tr('{0}\n\nTapez un code de votre appli de double authentification (ou un code de secours).', [
                    ask.action === 'regen' ? tr('10 nouveaux codes remplaceront les anciens, qui ne marcheront plus.') : tr('Le mot de passe suffira de nouveau pour se connecter.'),
                  ])}
              </Text>
              <TextInput value={input} onChangeText={setInput} autoFocus secureTextEntry={ask.kind === 'confirm'}
                placeholder={ask.kind === 'code' ? '123 456' : ask.with === 'pin' ? tr('Code du profil') : tr('Mot de passe')}
                placeholderTextColor={colors.ink500} keyboardType={ask.kind === 'confirm' && ask.with === 'password' ? 'default' : 'number-pad'}
                autoCapitalize="none" autoCorrect={false} textContentType={ask.kind === 'code' ? 'oneTimeCode' : 'password'}
                style={styles.input} onSubmitEditing={() => void submit()} />
              <View style={styles.row}>
                <Button label={ask.kind === 'confirm' ? tr('Confirmer') : ask.action === 'regen' ? tr('Créer les codes') : tr('Désactiver')}
                  onPress={() => void submit()} disabled={!input.trim() || busy} compact />
                <Button label={tr('Annuler')} variant="secondary" onPress={() => setAsk(null)} compact />
              </View>
            </FadeIn>
          )}

          {codes ? (
            <FadeIn style={styles.card}>
              <Text style={styles.text}>
                {tr('Gardez ces codes de secours en lieu sûr (gestionnaire de mots de passe, papier). Chacun permet une connexion si vous n’avez plus votre téléphone. Ils ne seront plus affichés.')}
              </Text>
              <View style={styles.codes}>
                {codes.map((c) => <Text key={c} selectable style={styles.code}>{c}</Text>)}
              </View>
              <View style={styles.row}>
                <Button label={tr('Partager')} icon="share" variant="secondary" onPress={() => shareCodes(codes)} compact />
                <Button label={tr('C’est noté')} icon="check" onPress={() => setCodes(null)} compact />
              </View>
            </FadeIn>
          ) : setup ? (
            <FadeIn style={styles.card}>
              <Text style={styles.text}><Text style={styles.step}>1. </Text>{tr('Ajoutez Clap à votre appli d’authentification :')}</Text>
              <Button label={tr('Ouvrir dans l’appli')} icon="key" onPress={() => void Linking.openURL(setup.url).catch(() => toast(tr('Aucune appli d’authentification trouvée'), 'close'))} />
              <Text style={styles.text}>{tr('Sur un autre appareil, scannez ce QR code, ou tapez cette clé :')}</Text>
              <View style={styles.qr}><QrCode text={setup.url} size={180} /></View>
              <Text selectable style={styles.secret}>{setup.secret.match(/.{1,4}/g)?.join(' ')}</Text>
              <Text style={styles.text}><Text style={styles.step}>2. </Text>{tr('Tapez le code à 6 chiffres affiché :')}</Text>
              <TextInput value={code} onChangeText={setCode} placeholder="123 456" placeholderTextColor={colors.ink500} keyboardType="number-pad"
                textContentType="oneTimeCode" maxLength={7} style={[styles.input, styles.codeInput]} onSubmitEditing={() => void enable()} />
              <View style={styles.row}>
                <Button label={tr('Activer')} icon="shield" onPress={() => void enable()} disabled={code.replace(/\s/g, '').length < 6 || busy} compact />
                <Button label={tr('Annuler')} variant="secondary" onPress={() => setSetup(null)} compact />
              </View>
            </FadeIn>
          ) : data.enabled ? (
            <View style={styles.card}>
              <View style={styles.status}>
                <Icon name="shield" size={20} color={colors.success} />
                <Text style={[styles.statusText, { color: colors.success }]}>{tr('Activée')}</Text>
              </View>
              <Text style={[styles.text, data.backupCodesLeft <= 2 && { color: colors.warning }]}>
                {tr(data.backupCodesLeft > 1 ? '{0} codes de secours restants' : '{0} code de secours restant', [data.backupCodesLeft])}
              </Text>
              <View style={styles.row}>
                <Button label={tr('Nouveaux codes de secours')} icon="key" variant="secondary" onPress={() => askCode('regen')} disabled={busy} compact />
                <Button label={tr('Désactiver')} variant="ghost" onPress={() => askCode('disable')} disabled={busy} compact />
              </View>
            </View>
          ) : (
            <View style={styles.card}>
              <Text style={[styles.text, isAdmin && { color: colors.warning }]}>
                {isAdmin ? tr('Pas activée : conseillée pour un compte administrateur.') : tr('Pas activée.')}
              </Text>
              <Button label={tr('Activer')} icon="shield" onPress={() => void start()} disabled={busy} />
            </View>
          )}
          {!!fault && <Text style={styles.error}>{fault}</Text>}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  body: { paddingHorizontal: PAD, gap: 14, width: '100%', maxWidth: 720, alignSelf: 'center' },
  lede: { color: colors.ink300, fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: colors.ink900, borderRadius: 18, padding: 18, gap: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.ink800 },
  cardTitle: { color: colors.white, fontSize: 17, fontWeight: '800' },
  text: { color: colors.ink100, fontSize: 14, lineHeight: 20 },
  step: { color: colors.white, fontWeight: '800' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  input: { backgroundColor: colors.ink800, color: colors.white, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 17 },
  codeInput: { textAlign: 'center', letterSpacing: 4, fontVariant: ['tabular-nums'], maxWidth: 200 },
  qr: { alignSelf: 'center', padding: 8, borderRadius: 16, backgroundColor: '#fff' },
  secret: { color: colors.white, fontSize: 15, fontFamily: 'monospace', textAlign: 'center', letterSpacing: 1 },
  codes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  code: { color: colors.white, fontFamily: 'monospace', fontSize: 15, backgroundColor: colors.ink800, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, overflow: 'hidden' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusText: { fontSize: 16, fontWeight: '800' },
  error: { color: colors.error, fontSize: 14 },
});
