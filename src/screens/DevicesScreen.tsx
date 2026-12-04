import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, api, list } from '../api';
import { FadeIn, Skeleton, toast } from '../anim';
import { ScreenHeader } from '../components/common';
import { PAD } from '../layout';
import { TVField } from '../components/TVInput';
import { ago } from '../format';
import { Icon, type IconName } from '../icons';
import { colors } from '../theme';
import { Button, ErrorView, IconButton, isTV, useApi } from '../ui';
import { isTablet } from '../layout';
import { tr } from '../i18n';

interface Device {
  id: number; device: string; ip?: string | null; createdAt?: number | null; lastSeen?: number | null;
  profile?: string; current?: boolean; app?: boolean; expiresAt?: number;
}

/** Icône selon le nom de l'appareil (« Clap · TV Sony », « Chrome sur Windows », « Safari sur iPhone »…). */
function iconFor(d: Device): IconName {
  const n = d.device.toLowerCase();
  if (/iphone|ipad|téléphone|phone|mobile/.test(n)) return 'phone';
  if (/\btv\b|télé|shield|bravia|chromecast|fire ?tv/.test(n)) return 'tv';
  if (/android/.test(n)) return 'phone';
  if (d.app && !n.startsWith('clap')) return 'key';
  return 'monitor';
}

/**
 * Appareils connectés au compte (comme Sécurité › Appareils sur le site) : navigateurs, applis Clap et jetons d'appli.
 * Chacun se déconnecte d'ici ; le serveur demande d'abord le mot de passe (ou le code du profil).
 */
export function DevicesScreen() {
  const insets = useSafeAreaInsets();
  const { data, error, reload } = useApi<Device[]>('/api/account/devices');
  const [gone, setGone] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<number | null>(null);
  // Confirmation d'identité demandée par le serveur (428) : mot de passe du compte ou code du profil.
  const [confirm, setConfirm] = useState<{ device: Device; kind: 'pin' | 'password' } | null>(null);
  const [secret, setSecret] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const devices = list(data).filter((d) => !gone.has(d.id));

  const revoke = async (d: Device) => {
    setBusy(d.id);
    try {
      await api(`/api/account/devices/${d.id}`, { method: 'DELETE' });
      setGone((g) => new Set(g).add(d.id));
      setConfirm(null);
      toast(tr('« {0} » est déconnecté', [d.device]), 'check');
    } catch (e) {
      if (e instanceof ApiError && e.status === 428) {
        setConfirm({ device: d, kind: e.data.confirm === 'pin' ? 'pin' : 'password' });
        setSecret('');
        setConfirmError('');
      } else toast((e as Error).message, 'close');
    } finally {
      setBusy(null);
    }
  };

  const sendConfirm = async (value = secret) => {
    if (!confirm || !value) return;
    setBusy(confirm.device.id);
    setConfirmError('');
    try {
      await api('/api/session/confirm', { method: 'POST', body: confirm.kind === 'pin' ? { pin: value } : { password: value } });
    } catch (e) {
      setConfirmError((e as Error).message);
      setBusy(null);
      return;
    }
    await revoke(confirm.device);
  };

  const others = devices.filter((d) => !d.current);
  const mine = devices.find((d) => d.current);

  return (
    <View style={styles.fill}>
      <ScreenHeader title={tr('Appareils connectés')} subtitle={tr('Navigateurs et applis ouverts sur votre compte')} />
      {error && !data ? <ErrorView message={error} onRetry={reload} /> : !data ? (
        <View style={{ paddingHorizontal: PAD, gap: 10 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} style={{ height: 72 }} />)}</View>
      ) : (
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
          {confirm && (
            <FadeIn style={styles.confirm}>
              <Text style={styles.confirmTitle}>{tr('Déconnecter « {0} »', [confirm.device.device])}</Text>
              <Text style={styles.confirmText}>
                {confirm.kind === 'pin' ? tr('Pour confirmer, entrez le code de ce profil.') : tr('Pour confirmer, entrez le mot de passe du compte.')}
              </Text>
              {isTV ? (
                <TVField label={confirm.kind === 'pin' ? tr('Code du profil') : tr('Mot de passe')} kind={confirm.kind === 'pin' ? 'number' : 'password'}
                  value={secret} onChangeText={setSecret} placeholder="••••" hasTVPreferredFocus onSubmit={(v) => void sendConfirm(v)} />
              ) : (
                <TextInput value={secret} onChangeText={setSecret} secureTextEntry autoFocus placeholder={confirm.kind === 'pin' ? tr('Code du profil') : tr('Mot de passe')}
                  placeholderTextColor={colors.ink500} keyboardType={confirm.kind === 'pin' ? 'number-pad' : 'default'} autoCapitalize="none" autoCorrect={false}
                  style={styles.input} onSubmitEditing={() => void sendConfirm()} />
              )}
              {!!confirmError && <Text style={styles.error}>{confirmError}</Text>}
              <View style={styles.row}>
                <Button label={tr('Déconnecter')} icon="logout" onPress={() => void sendConfirm()} disabled={!secret || busy !== null} compact />
                <Button label={tr('Annuler')} variant="secondary" onPress={() => setConfirm(null)} compact />
              </View>
            </FadeIn>
          )}
          {mine && <DeviceRow d={mine} />}
          {others.length > 0 && <Text style={styles.section}>{tr('Autres appareils')}</Text>}
          {others.map((d, i) => (
            <FadeIn key={d.id} delay={Math.min(i, 6) * 50}>
              <DeviceRow d={d} busy={busy === d.id} onRevoke={() => void revoke(d)} first={i === 0 && !confirm} />
            </FadeIn>
          ))}
          {!others.length && <Text style={styles.empty}>{tr('Aucun autre appareil n’est connecté à votre compte.')}</Text>}
          <View style={styles.help}>
            <Icon name="info" size={18} color={colors.ink300} />
            <Text style={styles.helpText}>
              {tr('Un appareil que vous ne reconnaissez pas ? Déconnectez-le, puis changez votre mot de passe sur le site (Réglages › Sécurité).')}
            </Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function DeviceRow({ d, busy, onRevoke, first }: { d: Device; busy?: boolean; onRevoke?: () => void; first?: boolean }) {
  const seen = d.current ? tr('Cet appareil') : d.lastSeen ? tr('Vu {0}', [ago(d.lastSeen)]) : d.createdAt ? tr('Connecté {0}', [ago(d.createdAt)]) : '';
  const detail = [seen, d.profile, d.app ? tr('Clé d’accès') : null].filter(Boolean).join(' · ');
  return (
    <View style={[styles.card, d.current && styles.cardMine]}>
      <View style={[styles.icon, d.current && { backgroundColor: colors.clap500 }]}>
        <Icon name={iconFor(d)} size={22} color={d.current ? colors.onAccent : colors.ink100} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={2}>{d.device}</Text>
        <Text style={styles.detail} numberOfLines={2}>{detail}</Text>
      </View>
      {/* Téléphone : un rond, pour laisser la place au nom de l'appareil. */}
      {onRevoke && (isTV || isTablet
        ? <Button label={busy ? '…' : tr('Déconnecter')} variant="secondary" compact onPress={onRevoke} disabled={busy} hasTVPreferredFocus={isTV && first} />
        : <IconButton icon="logout" label={tr('Déconnecter « {0} »', [d.device])} onPress={busy ? () => {} : onRevoke} size={42} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  body: { paddingHorizontal: PAD, gap: 10, maxWidth: 760, width: '100%' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, backgroundColor: colors.ink900 },
  cardMine: { borderWidth: 1, borderColor: colors.clap500 },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.ink800, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.white, fontSize: isTV ? 19 : 16, fontWeight: '700' },
  detail: { color: colors.ink300, fontSize: isTV ? 15 : 13, marginTop: 2 },
  section: { color: colors.ink300, fontSize: 13, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginTop: 14 },
  empty: { color: colors.ink500, fontSize: 14, marginTop: 4 },
  confirm: { backgroundColor: colors.ink900, borderRadius: 18, padding: 18, gap: 12, borderWidth: 1, borderColor: colors.ink700 },
  confirmTitle: { color: colors.white, fontSize: 17, fontWeight: '800' },
  confirmText: { color: colors.ink300, fontSize: 14 },
  input: { backgroundColor: colors.ink800, color: colors.white, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 17 },
  error: { color: colors.error, fontSize: 14 },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  help: { flexDirection: 'row', gap: 10, paddingHorizontal: 4, marginTop: 18 },
  helpText: { flex: 1, color: colors.ink300, fontSize: 13, lineHeight: 19 },
});
