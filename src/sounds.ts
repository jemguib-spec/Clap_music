import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { clapSystem } from './system';

/**
 * Sons d'interface discrets, sur la télé seulement : un petit « tic » quand la sélection bouge,
 * un son de validation, un son de retour. Désactivables (réglage gardé sur l'appareil).
 */
const KEY = 'clap:uiSounds';
const TV = Platform.isTV && clapSystem !== null;
let enabled = TV;
let lastMove = 0;
const listeners = new Set<(on: boolean) => void>();

if (TV) {
  void AsyncStorage.getItem(KEY).then((v) => { if (v === 'off') setEnabledLocal(false); });
  clapSystem?.preloadUiSounds();
}

function setEnabledLocal(on: boolean) {
  enabled = on;
  listeners.forEach((l) => l(on));
}

export const uiSoundsEnabled = () => enabled;
export function setUiSounds(on: boolean) {
  setEnabledLocal(on);
  void AsyncStorage.setItem(KEY, on ? 'on' : 'off');
  if (on) uiSound('select');
}
export function onUiSoundsChange(l: (on: boolean) => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function uiSound(kind: 'move' | 'select' | 'back') {
  if (!TV || !enabled) return;
  const now = Date.now();
  // Touche maintenue : la sélection défile vite, on ne fait pas une rafale de sons.
  if (kind === 'move') { if (now - lastMove < 70) return; lastMove = now; }
  clapSystem?.uiSound(kind, kind === 'move' ? 0.35 : 0.5);
}
