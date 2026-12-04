import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, Text, View, findNodeHandle, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from '../icons';
import { dark as colors } from '../theme';
import { useRemote } from '../system';
import { Focusable, watchFocus } from '../ui';
import { tr } from '../i18n';

/**
 * Télé : un champ qu'on remplit à la télécommande, sans clavier branché.
 * OK ouvre un clavier à l'écran (lettres, chiffres, raccourcis d'adresse). Le clavier de la télé
 * (ou celui du téléphone via l'appli télécommande) marche aussi : le texte du haut est un vrai champ.
 */
// ---------- Calques de la télé ----------
// Sur Android TV, un <Modal> s'ouvre dans une autre fenêtre : la télécommande y bouge bien,
// mais l'appli n'est plus prévenue de l'élément sélectionné (on ne voit plus où l'on est).
// Les fenêtres de la télé sont donc des calques dans l'écran principal, affichés par TVOverlayHost.
// Attention : seul l'hôte suit le contenu des calques ; l'appli n'est prévenue que quand un calque
// s'ouvre ou se ferme (sinon chaque mise à jour la redessinerait, en boucle).
type Layer = { id: number; node: React.ReactNode };
let layers: Layer[] = [];
const hostSubs = new Set<() => void>();
const openSubs = new Set<() => void>();
let openCount = 0;
const changed = () => {
  hostSubs.forEach((f) => f());
  if (layers.length !== openCount) {
    openCount = layers.length;
    openSubs.forEach((f) => f());
  }
};
let nextId = 1;

/** Affiche `children` par-dessus tout l'écran (télé), tant qu'il est monté et `visible`. */
export function TVOverlay({ visible = true, onBack, children }: { visible?: boolean; onBack?: () => void; children: React.ReactNode }) {
  const id = useRef(0);
  if (!id.current) id.current = nextId++;
  const back = useRef(onBack);
  back.current = onBack;
  useEffect(() => {
    if (!visible || !back.current) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back.current?.(); return true; });
    return () => sub.remove();
  }, [visible]);
  useEffect(() => {
    const me = id.current;
    if (!visible) {
      if (layers.some((l) => l.id === me)) { layers = layers.filter((l) => l.id !== me); changed(); }
      return;
    }
    const at = layers.findIndex((l) => l.id === me);
    if (at >= 0 && layers[at].node === children) return;
    layers = at >= 0 ? layers.map((l) => (l.id === me ? { id: me, node: children } : l)) : [...layers, { id: me, node: children }];
    changed();
  });
  useEffect(() => () => { layers = layers.filter((l) => l.id !== id.current); changed(); }, []);
  return null;
}

function useSub(set: Set<() => void>) {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    set.add(f);
    return () => { set.delete(f); };
  }, [set]);
}

/** Vrai quand une fenêtre de la télé est ouverte : l'écran dessous est masqué, la télécommande reste dedans. */
export function useTVOverlayOpen() {
  useSub(openSubs);
  return openCount > 0;
}

// ---------- Clavier de la télé ----------
// Un panneau en bas de l'écran (l'écran reste visible au-dessus). Il est dessiné par l'hôte,
// qui en garde l'état : rien ne passe par le champ qui l'a ouvert, à part l'ouverture et le résultat.
type KeyboardRequest = { id: number; label: string; initial: string; kind: TVFieldKind; done: (v: string | null) => void };
let keyboard: KeyboardRequest | null = null;
const keyboardSubs = new Set<() => void>();
function openKeyboard(req: Omit<KeyboardRequest, 'id'>) {
  keyboard = { ...req, id: nextId++ };
  keyboardSubs.forEach((f) => f());
}
function closeKeyboard(v: string | null) {
  const req = keyboard;
  keyboard = null;
  keyboardSubs.forEach((f) => f());
  req?.done(v);
}

/** À placer une fois, à la racine de l'appli. Seul le dernier calque ouvert est affiché, puis le clavier. */
export function TVOverlayHost() {
  useSub(hostSubs);
  useSub(keyboardSubs);
  return (
    <>
      {layers.map((l, i) => (
        <View key={l.id} style={[StyleSheet.absoluteFill, (i < layers.length - 1 || !!keyboard) && styles.hidden]}>{l.node}</View>
      ))}
      {keyboard && <TVKeyboard key={keyboard.id} {...keyboard} />}
    </>
  );
}

export type TVFieldKind = 'text' | 'url' | 'number' | 'password';

export function TVField({ label, value, onChangeText, placeholder, kind = 'text', onSubmit, hasTVPreferredFocus, style }: {
  label: string; value: string; onChangeText: (v: string) => void; placeholder?: string; kind?: TVFieldKind;
  onSubmit?: (value: string) => void; hasTVPreferredFocus?: boolean; style?: StyleProp<ViewStyle>;
}) {
  // Au retour du clavier, la sélection revient sur ce champ (sinon elle se perdrait).
  const [refocus, setRefocus] = useState(false);
  useEffect(() => {
    if (!refocus) return;
    const t = setTimeout(() => setRefocus(false), 300);
    return () => clearTimeout(t);
  }, [refocus]);
  const shown = kind === 'password' || (kind === 'number' && label.toLowerCase().includes('code')) ? '•'.repeat(value.length) : value;
  return (
    <>
      <Focusable
        onPress={() => openKeyboard({
          label, initial: value, kind,
          done: (v) => {
            setRefocus(true);
            if (v === null) return;
            onChangeText(v);
            if (onSubmit && v) setTimeout(() => onSubmit(v), 0);
          },
        })}
        hasTVPreferredFocus={hasTVPreferredFocus || refocus}
        accessibilityLabel={label}
        scale={1.03}
        style={[styles.field, style]}
        focusStyle={styles.fieldFocused}
      >
        {({ focused }) => (
          <>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>{label}</Text>
              <Text style={[styles.fieldValue, !value && styles.placeholder]} numberOfLines={1}>{value ? shown : placeholder ?? ''}</Text>
            </View>
            <Icon name="edit" size={22} color={focused ? colors.white : colors.ink500} />
          </>
        )}
      </Focusable>
    </>
  );
}

const LETTERS = ['azertyuiop', 'qsdfghjklm', 'wxcvbn.-_@'];
// Accents et apostrophe aussi : un identifiant de foyer (« Hélène & Jo l'Ami ») doit pouvoir se taper.
const SYMBOLS = ['1234567890', '.:/-_@!?#&', '%+=*(),;~$', "éèêàâçùôî'"];
const URL_SHORTCUTS = ['192.168.1.', '192.168.0.', '10.0.0.', ':8080', '.local', 'https://', '.fr', '.com'];

/**
 * Clavier à l'écran, en panneau sur le bas de l'écran. Il ne compte pas sur la sélection native d'Android
 * (qui peut filer vers un champ caché derrière le panneau) : une seule vue garde le focus, sans pouvoir
 * en sortir, et l'appli suit elle-même la touche choisie (ligne, colonne) avec les flèches de la télécommande.
 * OK tape la touche, Retour ferme sans rien changer.
 */
function TVKeyboard({ label, initial, kind }: KeyboardRequest) {
  const [text, setText] = useState(initial);
  const [mode, setMode] = useState<KeyMode>(kind === 'url' || kind === 'number' ? '123' : 'abc');
  const [pos, setPos] = useState({ r: kind === 'url' ? 1 : 0, c: 0 });
  const secret = kind === 'password';
  const textRef = useRef(text);
  textRef.current = text;
  const grid = buildGrid({
    kind, mode, setMode,
    onType: (s) => setText((t) => t + s),
    onBack: () => setText((t) => t.slice(0, -1)),
    onClear: () => setText(''),
    onOk: () => closeKeyboard(textRef.current),
  });
  const gridRef = useRef(grid);
  gridRef.current = grid;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { closeKeyboard(null); return true; });
    return () => sub.remove();
  }, []);

  const move = (key: string) => {
    const g = gridRef.current;
    setPos((p) => {
      const r = Math.min(p.r, g.length - 1);
      const c = Math.min(p.c, g[r].length - 1);
      // Changer de rangée en gardant à peu près la même place à l'horizontale.
      const across = (to: number) => {
        const from = g[r].length;
        const n = g[to].length;
        return from <= 1 ? 0 : Math.min(n - 1, Math.round((c / (from - 1)) * (n - 1)));
      };
      if (key === 'up') return r > 0 ? { r: r - 1, c: across(r - 1) } : p;
      if (key === 'down') return r < g.length - 1 ? { r: r + 1, c: across(r + 1) } : p;
      if (key === 'left') return { r, c: c > 0 ? c - 1 : g[r].length - 1 };
      if (key === 'right') return { r, c: c < g[r].length - 1 ? c + 1 : 0 };
      return p;
    });
  };
  const pressRef = useRef(() => {});
  pressRef.current = () => {
    const g = gridRef.current;
    const r = Math.min(pos.r, g.length - 1);
    g[r][Math.min(pos.c, g[r].length - 1)]?.onPress();
  };
  useRemote((key) => {
    if (key === 'select') pressRef.current();
    else move(key);
  });
  // Aperçu dans le navigateur : les flèches et Entrée du clavier jouent le rôle de la télécommande.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const keys: Record<string, string> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    const doc = (globalThis as { document?: { addEventListener: (t: string, f: (e: { key: string; preventDefault: () => void; stopPropagation: () => void }) => void, c: boolean) => void; removeEventListener: (t: string, f: (e: { key: string; preventDefault: () => void; stopPropagation: () => void }) => void, c: boolean) => void } }).document;
    if (!doc) return;
    const on = (e: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
      if (keys[e.key]) { e.preventDefault(); e.stopPropagation(); move(keys[e.key]); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); pressRef.current(); }
      else if (e.key === 'Escape') closeKeyboard(null);
    };
    doc.addEventListener('keydown', on, true);
    return () => doc.removeEventListener('keydown', on, true);
  }, []);

  const r0 = Math.min(pos.r, grid.length - 1);
  const c0 = Math.min(pos.c, grid[r0].length - 1);
  return (
    <View style={styles.panelWrap} pointerEvents="box-none">
      <FocusHolder />
      <View style={styles.panel}>
        <View style={styles.panelHead}>
          <Text style={styles.title}>{label}</Text>
          <Text style={styles.hint}>{tr('Retour pour annuler')}</Text>
        </View>
        <View style={styles.display}>
          <Text style={[styles.displayText, !text && styles.placeholder]} numberOfLines={1}>{text ? (secret ? '•'.repeat(text.length) : text) : '…'}</Text>
        </View>
        <View style={kind === 'number' ? styles.pad : undefined}>
          {grid.map((row, i) => (
            <View key={i} style={styles.row}>
              {row.map((k, j) => {
                const on = i === r0 && j === c0;
                return (
                  <View key={`${i}-${k.label}`} style={[styles.key, k.small && styles.keySmall, k.wide && styles.keyWide, k.grow ? { flex: k.grow } : null, k.accent && styles.keyAccent, on && styles.keyOn]}>
                    {k.icon ? <Icon name={k.icon} size={18} color={on ? colors.ink950 : colors.white} /> : (
                      <Text style={[styles.keyText, k.small && styles.keyTextSmall, k.label.length > 3 && styles.keyTextSmall, on && { color: colors.ink950 }]}>{k.label}</Text>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * Garde la sélection de la télécommande sur le clavier : une vue invisible prend le focus et ne le lâche
 * dans aucune direction. Si quelque chose le lui prend quand même, elle le reprend.
 */
/** Télé : garde le focus quand rien d'autre à l'écran ne peut le prendre (sinon la télécommande ne répond plus). */
export function FocusHolder() {
  const ref = useRef<View>(null);
  const [self, setSelf] = useState<number | null>(null);
  const [grab, setGrab] = useState(true);
  useEffect(() => {
    const tag = findNodeHandle(ref.current);
    setSelf(tag);
    if (tag == null) return;
    return watchFocus(tag, (on) => { if (!on) setGrab(false); });
  }, []);
  useEffect(() => {
    if (grab) return;
    const t = setTimeout(() => setGrab(true), 50);
    return () => clearTimeout(t);
  }, [grab]);
  return (
    <View
      ref={ref}
      focusable
      hasTVPreferredFocus={grab}
      // Props natives d'Android (absentes des types) : chaque flèche ramène sur cette même vue.
      {...({ nextFocusUp: self ?? undefined, nextFocusDown: self ?? undefined, nextFocusLeft: self ?? undefined, nextFocusRight: self ?? undefined } as object)}
      collapsable={false}
      style={styles.holder}
    />
  );
}

type KeyMode = 'abc' | 'ABC' | '123';
type Spec = { label: string; onPress: () => void; icon?: 'backspace'; grow?: number; accent?: boolean; small?: boolean; wide?: boolean };

/** Les rangées de touches selon le type de champ et le mode (lettres, majuscules, chiffres et signes). */
function buildGrid({ kind, mode, setMode, onType, onBack, onOk, onClear, compact }: {
  kind: TVFieldKind; mode: KeyMode; setMode: (m: KeyMode) => void; onType: (s: string) => void; onBack: () => void;
  onOk?: () => void; onClear?: () => void; compact?: boolean;
}): Spec[][] {
  const grid: Spec[][] = [];
  if (kind === 'number') {
    for (const r of ['123', '456', '789']) grid.push(r.split('').map((c) => ({ label: c, onPress: () => onType(c), wide: true })));
    grid.push([
      { label: tr('Effacer'), icon: 'backspace', onPress: onBack, wide: true },
      { label: '0', onPress: () => onType('0'), wide: true },
      ...(onOk ? [{ label: 'OK', onPress: onOk, wide: true, accent: true }] : []),
    ]);
    return grid;
  }
  if (kind === 'url') grid.push(URL_SHORTCUTS.map((u) => ({ label: u, onPress: () => onType(u), small: true })));
  const rows = mode === '123' ? SYMBOLS : LETTERS.map((r) => (mode === 'ABC' ? r.toUpperCase() : r));
  for (const r of rows) grid.push(r.split('').map((c) => ({ label: c, onPress: () => onType(c) })));
  grid.push([
    { label: mode === '123' ? 'abc' : '123', onPress: () => setMode(mode === '123' ? 'abc' : '123'), grow: 1.4 },
    ...(mode !== '123' && !compact ? [{ label: mode === 'ABC' ? 'abc' : 'ABC', onPress: () => setMode(mode === 'ABC' ? 'abc' : 'ABC'), grow: 1.4 }] : []),
    { label: tr('Espace'), onPress: () => onType(' '), grow: 3 },
    { label: tr('Effacer'), icon: 'backspace' as const, onPress: onBack, grow: 1.6 },
    ...(onClear ? [{ label: tr('Tout effacer'), onPress: onClear, grow: 2 }] : []),
    ...(onOk ? [{ label: 'OK', onPress: onOk, grow: 1.6, accent: true }] : []),
  ]);
  return grid;
}

/** Les touches du clavier à l'écran (aussi utilisées seules, par exemple pour la recherche sur la télé). */
export function TVKeys({ kind = 'text', onType, onBack, onOk, onClear, first, compact, trap }: {
  kind?: TVFieldKind; onType: (s: string) => void; onBack: () => void; onOk?: () => void; onClear?: () => void; first?: boolean; compact?: boolean;
  /** Garder la télécommande dans le clavier (les flèches ne sortent pas par les bords). */
  trap?: boolean;
}) {
  const [mode, setMode] = useState<KeyMode>(kind === 'url' || kind === 'number' ? '123' : 'abc');
  const grid = buildGrid({ kind, mode, setMode, onType, onBack, onOk, onClear, compact });
  const firstRow = kind === 'url' ? 1 : 0;
  return (
    <View style={kind === 'number' ? styles.pad : undefined}>
      {grid.map((row, i) => (
        <View key={i} style={[styles.row, compact && styles.rowCompact]}>
          {row.map((k, j) => (
            <Key
              key={`${i}-${k.label}`}
              {...k}
              compact={compact}
              first={first && i === firstRow && j === 0}
              trap={trap ? [
                ...(i === 0 ? ['up' as const] : []),
                ...(i === grid.length - 1 ? ['down' as const] : []),
                ...(j === 0 ? ['left' as const] : []),
                ...(j === row.length - 1 ? ['right' as const] : []),
              ] : undefined}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function Key({ label, icon, onPress, first, small, wide, grow, accent, compact, trap }: {
  label: string; icon?: 'backspace'; onPress: () => void; first?: boolean; small?: boolean; wide?: boolean; grow?: number; accent?: boolean; compact?: boolean;
  trap?: ('up' | 'down' | 'left' | 'right')[];
}) {
  return (
    <Focusable
      onPress={onPress}
      trap={trap}
      feedback="none"
      hasTVPreferredFocus={first}
      accessibilityLabel={label}
      scale={1.1}
      style={[styles.key, small && styles.keySmall, compact && styles.keyCompact, wide && styles.keyWide, grow ? { flex: grow } : null, accent && styles.keyAccent]}
      focusStyle={styles.keyFocused}
    >
      {({ focused }) => (icon ? <Icon name={icon} size={24} color={focused ? colors.ink950 : colors.white} /> : (
        <Text style={[styles.keyText, (small || (compact && label.length > 1)) && styles.keyTextSmall, focused && { color: colors.ink950 }]}>{label}</Text>
      ))}
    </Focusable>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 12, backgroundColor: colors.ink800, borderWidth: 2, borderColor: colors.ink700,
  },
  fieldFocused: { borderColor: colors.clap500, backgroundColor: colors.ink700 },
  fieldLabel: { color: colors.ink300, fontSize: 11, fontWeight: '700', marginBottom: 1 },
  fieldValue: { color: colors.white, fontSize: 16, fontWeight: '600' },
  placeholder: { color: colors.ink500, fontWeight: '500' },
  hidden: { display: 'none' },
  // Clavier compact, posé en bas à droite : la page reste lisible à gauche (le QR code de la connexion).
  panelWrap: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', alignItems: 'flex-end', padding: 32 },
  panel: {
    width: 500, maxWidth: '60%', paddingHorizontal: 22, paddingTop: 16, paddingBottom: 14, backgroundColor: 'rgba(14,15,20,0.97)',
    borderRadius: 24, borderWidth: 1, borderColor: colors.ink700,
  },
  panelHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 },
  title: { color: colors.white, fontSize: 17, fontWeight: '800' },
  hint: { color: colors.ink500, fontSize: 12, fontWeight: '600' },
  display: {
    height: 42, borderRadius: 10, backgroundColor: colors.ink800, color: colors.white, fontSize: 19, fontWeight: '600',
    paddingHorizontal: 14, marginBottom: 10, borderWidth: 2, borderColor: colors.ink700, justifyContent: 'center',
  },
  displayText: { color: colors.white, fontSize: 19, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  pad: { alignSelf: 'center', width: 300 },
  key: { flex: 1, height: 36, borderRadius: 9, backgroundColor: colors.ink800, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  keySmall: { height: 36, paddingHorizontal: 4 },
  keyCompact: { height: 46, borderRadius: 10 },
  rowCompact: { gap: 6, marginBottom: 6 },
  keyWide: { height: 50 },
  keyAccent: { backgroundColor: colors.clap600 },
  keyFocused: { backgroundColor: colors.white, borderColor: colors.white },
  keyOn: { backgroundColor: colors.white, borderColor: colors.clap400, transform: [{ scale: 1.08 }] },
  holder: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  keyText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  keyTextSmall: { fontSize: 12 },
});
