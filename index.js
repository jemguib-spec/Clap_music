/**
 * @format
 * Le thème (clair / sombre) est choisi avant de charger l'appli : les styles des écrans le prennent tel quel.
 */

import React from 'react';
import {AppRegistry, Appearance, Platform, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {applyScheme, resolveScheme, THEME_KEY} from './src/theme';
import {applyLang, LANG_KEY} from './src/i18n';
import TrackPlayer from 'react-native-track-player';
import {name as appName} from './app.json';

let App = null;

function Boot() {
  const [ready, setReady] = React.useState(App !== null);
  React.useEffect(() => {
    if (App) return;
    AsyncStorage.multiGet([THEME_KEY, LANG_KEY])
      .catch(() => [])
      .then((pairs) => {
        const mode = pairs?.[0]?.[1] ?? null;
        // Langue choisie avant de charger les écrans : tous leurs textes la prennent.
        applyLang(pairs?.[1]?.[1] ?? null);
        // La télé reste en sombre (comme au cinéma).
        applyScheme(Platform.isTV ? 'dark' : resolveScheme(mode === 'light' || mode === 'dark' ? mode : 'auto', Appearance.getColorScheme()));
        App = require('./App').default;
        setReady(true);
      });
  }, []);
  if (!ready) {
    return React.createElement(View, {style: {flex: 1, backgroundColor: !Platform.isTV && Appearance.getColorScheme() === 'light' ? '#f5f5f8' : '#0b0c10'}});
  }
  return React.createElement(App);
}

AppRegistry.registerComponent(appName, () => Boot);
// Lecture en arrière-plan : boutons de l'écran verrouillé, du casque et de la notification, même appli fermée.
TrackPlayer.registerPlaybackService(() => require('./src/music/engine').playbackService);
