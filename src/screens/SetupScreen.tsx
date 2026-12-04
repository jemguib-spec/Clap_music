import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { TVField } from '../components/TVInput';
import { findServer } from '../server';
import { colors } from '../theme';
import { Button } from '../ui';
import { tr } from '../i18n';
import { ClapMark } from '../brand';

/** « Votre serveur Clap » : mise en page tactile, ou en deux colonnes à grands éléments sur la télé. */
export function SetupScreen({ initial, tv, onDone }: { initial: string | null; tv: boolean; onDone: (url: string) => void }) {
  if (tv) return <TVSetup initial={initial} onDone={onDone} />;
  return <TouchSetup initial={initial} onDone={onDone} />;
}

/** Télé : l'adresse se saisit avec le clavier à l'écran, à la télécommande. */
function TVSetup({ initial, onDone }: { initial: string | null; onDone: (url: string) => void }) {
  const [address, setAddress] = useState(initial ?? '');
  const { busy, error, connect } = useConnect(onDone);

  return (
    <View style={[styles.fill, styles.tvWrap]}>
      <View style={styles.col}>
        <ClapMark size={120} style={styles.logoTv} />
        <Text style={[styles.title, styles.titleTv]}>{tr('Bienvenue sur Clap')}</Text>
        <Text style={[styles.text, styles.textTv]}>{INTRO()}</Text>
      </View>
      <View style={styles.col}>
        <TVField label={tr('Adresse du serveur')} value={address} onChangeText={setAddress} kind="url" placeholder="clap.mondomaine.fr" hasTVPreferredFocus />
        {!!error && <Text style={[styles.error, { fontSize: 18 }]}>{error}</Text>}
        <View style={styles.actions}>
          <Button label={busy ? tr('Connexion…') : tr('Se connecter')} onPress={() => void connect(address)} disabled={busy} />
          {busy && <ActivityIndicator color={colors.clap500} style={{ marginLeft: 16 }} />}
        </View>
      </View>
    </View>
  );
}

const INTRO = () => tr('Tapez l’adresse HTTPS de votre serveur, celle que vous ouvrez dans le navigateur.');

/** Vérifie l'adresse puis passe la main ; garde l'état « en cours » et le message d'erreur. */
function useConnect(onDone: (url: string) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const connect = async (input: string) => {
    if (busy) return;
    if (!input.trim()) { setError(tr('Tapez l’adresse de votre serveur Clap.')); return; }
    setBusy(true);
    setError('');
    try {
      onDone(await findServer(input));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, connect };
}

function TouchSetup({ initial, onDone }: { initial: string | null; onDone: (url: string) => void }) {
  const [address, setAddress] = useState(initial ?? '');
  const [focused, setFocused] = useState(false);
  const { busy, error, connect } = useConnect(onDone);
  const { width } = useWindowDimensions();
  const wide = width >= 720;
  const submit = () => void connect(address);

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.scroll, wide && styles.scrollWide]} keyboardShouldPersistTaps="handled">
        <View style={wide ? styles.col : styles.centered}>
          <ClapMark size={80} style={styles.logo} />
          <Text style={[styles.title, !wide && styles.textCenter]}>{tr('Votre serveur Clap')}</Text>
          <Text style={[styles.text, !wide && styles.textCenter]}>{INTRO()}</Text>
        </View>
        <View style={wide ? styles.col : styles.form}>
          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="clap.mondomaine.fr"
            placeholderTextColor={colors.ink500}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            onSubmitEditing={submit}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            editable={!busy}
            style={[styles.input, focused && styles.inputFocused]}
          />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <View style={styles.actions}>
            <Button label={tr('Se connecter')} onPress={submit} disabled={busy} style={!wide && { flex: 1 }} />
            {busy && <ActivityIndicator color={colors.clap500} style={{ marginLeft: 16 }} />}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  scrollWide: { flexDirection: 'row', alignItems: 'center', gap: 48, paddingHorizontal: 64 },
  col: { flex: 1 },
  centered: { alignItems: 'center' },
  form: { marginTop: 28 },
  logo: {},
  logoTv: {},
  title: { color: colors.ink100, fontSize: 26, fontWeight: '700', marginTop: 16 },
  titleTv: { fontSize: 40 },
  text: { color: colors.ink300, fontSize: 15, marginTop: 8, lineHeight: 21 },
  textTv: { fontSize: 20, lineHeight: 28 },
  textCenter: { textAlign: 'center' },
  input: {
    backgroundColor: colors.ink800, color: colors.ink100, fontSize: 18, minHeight: 56, borderRadius: 14,
    paddingHorizontal: 18, borderWidth: 1, borderColor: colors.ink700,
  },
  inputFocused: { borderColor: colors.clap500, borderWidth: 2 },
  error: { color: colors.error, fontSize: 14, marginTop: 12 },
  actions: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
  tvWrap: { flexDirection: 'row', gap: 64, paddingHorizontal: 80, paddingVertical: 56, alignItems: 'center' },
});
