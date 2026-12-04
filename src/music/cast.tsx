import React from 'react';
import { Platform, StyleSheet, requireNativeComponent, type ViewProps } from 'react-native';
import { isTV } from '../layout';
import { colors } from '../theme';

/**
 * Diffusion depuis le téléphone :
 * - Android : Chromecast (Google Cast). Le Chromecast lit lui-même les morceaux, à partir d'adresses signées du serveur ;
 *   le téléphone devient la télécommande (castAndroid.tsx) ;
 * - iPhone : AirPlay. Le bouton ouvre le choix d'appareil du système, et le son en cours y passe tel quel.
 * Rien sur la télé.
 */
const android = Platform.OS === 'android' && !isTV;
const ios = Platform.OS === 'ios' && !isTV;
// Le module Google Cast n'est chargé que sur un téléphone Android (il n'existe pas sur iPhone).
const chromecast: typeof import('./castAndroid') | null = android ? require('./castAndroid') : null;

// iPhone : le sélecteur AirPlay du système (AVRoutePickerView), exposé par l'appli.
const AirPlayButton = ios ? requireNativeComponent<ViewProps & { tintColor?: string; activeTintColor?: string }>('ClapAirPlayButton') : null;

/** Bouton de diffusion du grand lecteur : Chromecast sur Android, AirPlay sur iPhone. */
export function CastControl() {
  if (chromecast) return <chromecast.AndroidCastButton />;
  if (AirPlayButton) return <AirPlayButton style={styles.button} tintColor={colors.white} activeTintColor={colors.clap400} />;
  return null;
}

/** Y a-t-il un bouton de diffusion sur cet appareil ? */
export const canCast = android || ios;

/** Pilote la diffusion Chromecast (à poser une fois, en haut de l'appli). */
export function CastBridge() {
  return chromecast ? <chromecast.ChromecastBridge /> : null;
}

const styles = StyleSheet.create({
  button: { width: 38, height: 38 },
});
