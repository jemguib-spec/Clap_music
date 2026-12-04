import { Dimensions, Platform } from 'react-native';

/**
 * Mise en page commune : le type d'appareil, les marges et l'échelle des textes.
 * Téléphone : marges de 16 ; tablette : 32 ; télé : 36 (vue de loin, ~5 % de l'écran sur les côtés).
 */
export const isTV = Platform.isTV;
const { width, height } = Dimensions.get('screen');
export const isTablet = !isTV && Math.min(width, height) >= 600;
export const form: 'phone' | 'tablet' | 'tv' = isTV ? 'tv' : isTablet ? 'tablet' : 'phone';

const by = <T,>(phone: T, tablet: T, tv: T): T => (isTV ? tv : isTablet ? tablet : phone);
export const PAD = by(16, 32, 36);

/** Échelle des textes : une taille par rôle, plus grande sur tablette et sur la télé. */
export const T = {
  // Télé : vue à 2,5–3 m, mais dense comme les grandes applis (en 1080p, un résumé fait ~28 px).
  display: by(32, 44, 34),
  h1: by(26, 32, 26),
  title: by(19, 21, 17),
  body: by(15, 16, 14),
  small: by(13, 14, 12.5),
  caption: by(11.5, 12, 11),
};
/** Arrondis : cartes, boutons, fenêtres. */
export const R = { card: by(18, 22, 20), poster: by(12, 14, 14), button: 999 };

/** Télé : largeur du menu latéral replié (les onglets sont décalés d'autant). */
export const TV_RAIL = 56;
