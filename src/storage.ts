import AsyncStorage from '@react-native-async-storage/async-storage';
import { LANG_KEY } from './i18n';

/** Réglages et données gardés sur l'appareil. */
const SERVER = 'clap:server';

export const getServer = () => AsyncStorage.getItem(SERVER);
export const setServer = (url: string) => AsyncStorage.setItem(SERVER, url);

/** Valeur JSON enregistrée, ou `fallback` si elle est absente ou illisible. */
export async function getJson<T>(key: string, fallback: T): Promise<T> {
  const s = await AsyncStorage.getItem(key);
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}
export const setJson = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value));

/** Mode nuit du lecteur (son retravaillé par le serveur), gardé sur l'appareil. */
const NIGHT = 'clap:nightMode';
export const getNightMode = async () => (await AsyncStorage.getItem(NIGHT)) === '1';
export const setNightMode = (on: boolean) => AsyncStorage.setItem(NIGHT, on ? '1' : '0');

/** Langue de l'appli : « auto » (celle du téléphone), « fr » ou « en ». Lue au démarrage par index.js. */
export const setLangSetting = (v: 'auto' | 'fr' | 'en') => AsyncStorage.setItem(LANG_KEY, v);

/**
 * Jeton d'appli (« clé d'accès ») du serveur, rendu une seule fois par le serveur à la connexion.
 * Gardé par adresse de serveur : changer de serveur ne mélange pas les comptes.
 */
const tokenKey = (server: string) => `clap:token:${server}`;
export const getToken = (server: string) => AsyncStorage.getItem(tokenKey(server));
export const setToken = (server: string, token: string | null) =>
  token ? AsyncStorage.setItem(tokenKey(server), token) : AsyncStorage.removeItem(tokenKey(server));
