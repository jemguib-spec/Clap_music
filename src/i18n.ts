/**
 * Langue de l'interface (comme sur le site) : le français est la langue source, chaque texte affiché passe par tr('…')
 * et la traduction anglaise est cherchée avec la phrase française comme clé (locales/en.ts).
 * Un texte sans traduction reste en français plutôt que de laisser un trou.
 * La langue est choisie au démarrage (index.js), avant de charger les écrans : changer de langue recharge l'interface.
 */
import en from './locales/en';

export type Lang = 'fr' | 'en';
export const LANG_KEY = 'clap:lang';
export const LANGS: { value: Lang; label: string }[] = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
];

/** Langue de l'appareil : français s'il est en français, anglais sinon. */
export function deviceLang(): Lang {
  try {
    const loc = Intl.DateTimeFormat().resolvedOptions().locale ?? 'fr';
    return loc.toLowerCase().startsWith('fr') ? 'fr' : 'en';
  } catch {
    return 'fr';
  }
}

export let lang: Lang = deviceLang();
/** Réglage enregistré (« auto » = langue de l'appareil). Appelé une fois au démarrage. */
export function applyLang(saved: string | null) {
  lang = saved === 'fr' || saved === 'en' ? saved : deviceLang();
}
export const locale = () => (lang === 'en' ? 'en-GB' : 'fr-FR');

/** Traduit une phrase (clé = texte français). `{0}`, `{1}`… sont remplacés par `vars`. */
export function tr(fr: string, vars?: (string | number | null | undefined)[]): string {
  let s = lang === 'fr' ? fr : (en[fr] ?? fr);
  if (vars) s = s.replace(/\{(\d+)\}/g, (_: string, k: string) => { const v = vars[Number(k)]; return v === undefined || v === null ? '' : String(v); });
  return s;
}

/** Messages qui arrivent du serveur (erreurs) : traduits quand ils sont connus. */
export const tServer = (message: string) => (lang === 'fr' || !message ? message : en[message] ?? message);

