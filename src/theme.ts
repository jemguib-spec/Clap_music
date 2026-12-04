/**
 * Couleurs de l'appli, en sombre (celles du site Clap) ou en clair.
 * Le thème est choisi au démarrage (index.js), avant le chargement des écrans : tous les styles
 * le prennent tel quel. Changer de thème recharge l'interface (quelques dixièmes de seconde).
 */
export type ThemeMode = 'auto' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

const DARK_PALETTE = {
  ink950: '#0b0c10',
  ink900: '#121319',
  ink800: '#1b1d26',
  ink700: '#272a36',
  ink500: '#5b6074',
  ink300: '#a3a8ba',
  ink100: '#e9eaf0',
  clap400: '#ff8a6b',
  clap500: '#ff6a4d',
  clap600: '#e8366b',
  error: '#ff8a8a',
  /** Texte principal (blanc en sombre, presque noir en clair). */
  white: '#ffffff',
  /** Texte sur la couleur d'accent ou sur une image assombrie : toujours blanc. */
  onAccent: '#ffffff',
  /** Barre d'onglets flottante. */
  bar: 'rgba(18,19,25,0.9)',
  /** Fond des pastilles « non lu ». */
  unread: '#1d1a22',
  success: '#86efac', warning: '#fcd34d', danger: '#fca5a5', info: '#7dd3fc',
};
export type Palette = typeof DARK_PALETTE;

const LIGHT_PALETTE: Palette = {
  ink950: '#f5f5f8',
  ink900: '#ffffff',
  ink800: '#eaebf0',
  ink700: '#d9dbe3',
  ink500: '#81869a',
  ink300: '#585d70',
  ink100: '#23252f',
  clap400: '#e2502f',
  clap500: '#ff6a4d',
  clap600: '#e8366b',
  error: '#d93636',
  white: '#0b0c10',
  onAccent: '#ffffff',
  bar: 'rgba(255,255,255,0.92)',
  unread: '#fff1ec',
  success: '#15803d', warning: '#b45309', danger: '#b91c1c', info: '#0369a1',
};

/** Toujours sombres : le lecteur vidéo, et ce qui s'affiche par-dessus une image. */
export const dark: Palette = { ...DARK_PALETTE };

export const colors: Palette = { ...DARK_PALETTE };
export let scheme: Scheme = 'dark';
export const isLight = () => scheme === 'light';

export function applyScheme(s: Scheme) {
  scheme = s;
  Object.assign(colors, s === 'light' ? LIGHT_PALETTE : DARK_PALETTE);
}

/** Le fond de l'écran avec une transparence (dégradés au-dessus des images). */
export const shade = (a: number) => (scheme === 'light' ? `rgba(245,245,248,${a})` : `rgba(11,12,16,${a})`);
/** Voile de la couleur du texte (fonds discrets des boutons, bordures). */
export const veil = (a: number) => (scheme === 'light' ? `rgba(11,12,16,${a * 0.75})` : `rgba(255,255,255,${a})`);

export const THEME_KEY = 'clap:theme';
export const resolveScheme = (mode: ThemeMode, system: string | null | undefined): Scheme =>
  mode === 'auto' ? (system === 'light' ? 'light' : 'dark') : mode;

/**
 * Dégradé posé sur une grande image (accueil, fiche) : le texte au-dessus reste blanc (logos des titres),
 * et le bas se fond dans le fond de l'écran.
 */
export function imageScrim(): { colors: string[]; locations: number[]; side: string[] } {
  if (scheme === 'light') {
    return {
      colors: ['rgba(245,245,248,0.6)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.62)', colors.ink950],
      locations: [0, 0.22, 0.6, 0.9, 1],
      side: ['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)'],
    };
  }
  return { colors: [shade(0.55), shade(0), shade(0.4), colors.ink950], locations: [0, 0.25, 0.6, 1], side: [shade(0.85), shade(0)] };
}
