import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, DevSettings } from 'react-native';
import { resolveScheme, scheme, THEME_KEY, type ThemeMode } from './theme';
import { clapSystem } from './system';

const RESUME_KEY = 'clap:resume';

export async function getThemeMode(): Promise<ThemeMode> {
  const m = await AsyncStorage.getItem(THEME_KEY);
  return m === 'light' || m === 'dark' ? m : 'auto';
}

/** Thème que donnerait ce réglage maintenant (« auto » suit le système). */
export const schemeFor = (mode: ThemeMode) => resolveScheme(mode, Appearance.getColorScheme());

/**
 * Recharge l'interface pour appliquer un autre thème. La session et le serveur sont gardés ;
 * `resume` rouvre un écran après le rechargement (et évite de redemander le profil).
 */
export async function reloadInterface(resume: 'appearance' | 'home' = 'home') {
  await AsyncStorage.setItem(RESUME_KEY, resume);
  if (clapSystem) clapSystem.reload();
  else DevSettings.reload();
}

/** Écran à rouvrir après un rechargement de l'interface (lu une seule fois). */
export async function takeResume(): Promise<'appearance' | 'home' | null> {
  const r = await AsyncStorage.getItem(RESUME_KEY);
  if (r) await AsyncStorage.removeItem(RESUME_KEY);
  return r === 'appearance' || r === 'home' ? r : null;
}

/** Enregistre le réglage ; renvoie true si l'interface doit être rechargée pour l'appliquer. */
export async function setThemeMode(mode: ThemeMode): Promise<boolean> {
  await AsyncStorage.setItem(THEME_KEY, mode);
  return schemeFor(mode) !== scheme;
}
