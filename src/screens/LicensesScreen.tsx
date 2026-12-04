import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenHeader } from '../components/common';
import { PAD } from '../layout';
import { Icon } from '../icons';
import { colors } from '../theme';
import { Button, Focusable, isTV } from '../ui';
import { getApiServer } from '../api';
import { tr } from '../i18n';
import data from '../licenses.json';

interface Lib { name: string; version?: string; license: string; homepage?: string; texts: string[]; note?: string }
const LICENSES = data as { native: Lib[]; packages: Lib[]; texts: Record<string, string> };

/**
 * « Logiciels libres » : les bibliothèques embarquées dans l'appli et le texte de leur licence.
 * La liste vient de src/licenses.json, produit par « npm run licenses ».
 */
export function LicensesScreen() {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<string | null>(null);
  const server = getApiServer();
  const row = (lib: Lib, first: boolean) => {
    const key = `${lib.name}@${lib.version ?? ''}`;
    const isOpen = open === key;
    return (
      <View key={key}>
        <Focusable onPress={() => setOpen(isOpen ? null : key)} style={styles.row} scale={1.01} hasTVPreferredFocus={isTV && first}
          accessibilityLabel={`${lib.name}, ${lib.license}`} accessibilityState={{ expanded: isOpen }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={isOpen ? undefined : 1}>{lib.name}{lib.version ? <Text style={styles.version}>{`  ${lib.version}`}</Text> : null}</Text>
            <Text style={styles.license}>{lib.license}</Text>
          </View>
          <View style={isOpen && { transform: [{ rotate: '180deg' }] }}><Icon name="chevronDown" size={18} color={colors.ink500} /></View>
        </Focusable>
        {isOpen && (
          <View style={styles.detail}>
            {!!lib.note && <Text style={styles.note}>{tr(lib.note)}</Text>}
            {!!lib.homepage && <Text style={styles.link}>{lib.homepage}</Text>}
            {lib.texts.map((id) => <Text key={id} style={styles.text} selectable>{LICENSES.texts[id]}</Text>)}
          </View>
        )}
      </View>
    );
  };
  return (
    <View style={styles.fill}>
      <ScreenHeader title={tr('Logiciels libres')} subtitle={tr('Les bibliothèques utilisées par cette appli, et leur licence')} />
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]}>
        <Text style={styles.intro}>
          {tr('Clap est construit avec des logiciels libres. Leurs licences s’appliquent à ces logiciels, et la licence d’utilisation de Clap ne restreint aucun des droits qu’elles donnent.')}
        </Text>
        {!isTV && !!server && (
          <Button label={tr('Licence d’utilisation de Clap')} icon="globe" variant="secondary" compact style={{ alignSelf: 'flex-start', marginBottom: 20 }}
            onPress={() => void Linking.openURL(`${server.replace(/\/$/, '')}/licence`)} />
        )}
        <Text style={styles.section}>{tr('Bibliothèques Android')}</Text>
        <View style={styles.group}>{LICENSES.native.map((l, i) => row(l, i === 0))}</View>
        <Text style={styles.section}>{tr('Bibliothèques JavaScript ({0})', [LICENSES.packages.length])}</Text>
        <View style={styles.group}>{LICENSES.packages.map((l) => row(l, false))}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink950 },
  body: { paddingHorizontal: isTV ? 56 : PAD, paddingTop: 8 },
  intro: { color: colors.ink300, fontSize: 14, lineHeight: 20, marginBottom: 16 },
  section: { color: colors.ink300, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8, marginTop: 4 },
  group: { backgroundColor: colors.ink900, borderRadius: 18, marginBottom: 20, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.ink800 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 2, borderColor: 'transparent', borderRadius: 16 },
  name: { color: colors.ink100, fontSize: 15, fontWeight: '600' },
  version: { color: colors.ink500, fontSize: 12, fontWeight: '400' },
  license: { color: colors.ink500, fontSize: 12.5, marginTop: 2 },
  detail: { paddingHorizontal: 16, paddingBottom: 14, gap: 8 },
  note: { color: colors.ink300, fontSize: 13, lineHeight: 18 },
  link: { color: colors.clap400, fontSize: 13 },
  text: { color: colors.ink300, fontSize: 11, lineHeight: 16, fontFamily: 'monospace', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 10, padding: 10 },
});
