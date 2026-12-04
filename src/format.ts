/** Petites mises en forme, comme sur le site. */
import { lang, tr } from './i18n';

const LANGS: Record<string, string> = {
  fr: 'Français', en: 'Anglais', es: 'Espagnol', de: 'Allemand', it: 'Italien', pt: 'Portugais', ja: 'Japonais', ko: 'Coréen',
  zh: 'Chinois', ru: 'Russe', ar: 'Arabe', nl: 'Néerlandais', sv: 'Suédois', da: 'Danois', no: 'Norvégien', fi: 'Finnois',
  pl: 'Polonais', tr: 'Turc', hi: 'Hindi', he: 'Hébreu', el: 'Grec', cs: 'Tchèque', hu: 'Hongrois', ro: 'Roumain', th: 'Thaï',
  vi: 'Vietnamien', uk: 'Ukrainien', id: 'Indonésien', ca: 'Catalan',
};
const LANGS_EN: Record<string, string> = {
  fr: 'French', en: 'English', es: 'Spanish', de: 'German', it: 'Italian', pt: 'Portuguese', ja: 'Japanese', ko: 'Korean',
  zh: 'Chinese', ru: 'Russian', ar: 'Arabic', nl: 'Dutch', sv: 'Swedish', da: 'Danish', no: 'Norwegian', fi: 'Finnish',
  pl: 'Polish', tr: 'Turkish', hi: 'Hindi', he: 'Hebrew', el: 'Greek', cs: 'Czech', hu: 'Hungarian', ro: 'Romanian', th: 'Thai',
  vi: 'Vietnamese', uk: 'Ukrainian', id: 'Indonesian', ca: 'Catalan',
};
const ISO3: Record<string, string> = {
  fre: 'fr', fra: 'fr', eng: 'en', spa: 'es', ger: 'de', deu: 'de', ita: 'it', por: 'pt', jpn: 'ja', kor: 'ko', chi: 'zh', zho: 'zh',
  rus: 'ru', ara: 'ar', dut: 'nl', nld: 'nl', swe: 'sv', dan: 'da', nor: 'no', fin: 'fi', pol: 'pl', tur: 'tr', hin: 'hi', heb: 'he',
  gre: 'el', ell: 'el', cze: 'cs', ces: 'cs', hun: 'hu', rum: 'ro', ron: 'ro', tha: 'th', vie: 'vi', ukr: 'uk', ind: 'id', cat: 'ca',
};

/** « fre », « fr » → « Français ». */
export function langName(code?: string | null): string {
  if (!code || code === 'und') return tr('Langue inconnue');
  const c = ISO3[code.toLowerCase()] ?? code.toLowerCase();
  return (lang === 'en' ? LANGS_EN : LANGS)[c] ?? code;
}

/** 135 → « 2 h 15 ». */
export function formatRuntime(minutes?: number | null) {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? (lang === 'en' ? `${h}h ${String(m).padStart(2, '0')}` : `${h} h ${String(m).padStart(2, '0')}`) : `${m} min`;
}

/** 3725 → « 1:02:05 ». */
export function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(sec).padStart(2, '0')}`;
}

/** Temps restant : « 1 h 12 restantes », « 8 min restantes ». */
export function formatRemaining(position: number, duration: number) {
  const left = Math.max(0, Math.round((duration - position) / 60));
  if (left >= 60) return tr('{0} h {1} restantes', [Math.floor(left / 60), String(left % 60).padStart(2, '0')]);
  return tr('{0} min restantes', [Math.max(1, left)]);
}

export const resolutionLabel = (h?: number | null) => (!h ? '' : h >= 2000 ? '4K' : h >= 1000 ? '1080p' : h >= 700 ? '720p' : `${h}p`);

const CODEC: Record<string, string> = { aac: 'AAC', ac3: 'Dolby Digital', eac3: 'Dolby Digital+', truehd: 'Dolby TrueHD', dts: 'DTS', flac: 'FLAC', opus: 'Opus', mp3: 'MP3' };
export const channelsLabel = (n?: number) => (!n ? '' : n === 1 ? 'mono' : n === 2 ? tr('stéréo') : n === 6 ? '5.1' : n === 8 ? '7.1' : tr('{0} canaux', [n]));
export const codecLabel = (c?: string) => (c ? CODEC[c] ?? c.toUpperCase() : '');

export const episodeCode = (season: number, episode: number) => (lang === 'en' ? `S${season} · E${episode}` : `S${season} · É${episode}`);

// ---------- Dates du calendrier (« 2026-12-08 », toujours à midi pour éviter les décalages d'heure) ----------
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const at = (d: string) => new Date(`${d}T12:00:00`);
export const daysBetween = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / 86_400_000);

/** « mardi 8 décembre » (et l'année si ce n'est pas celle d'aujourd'hui). */
export function longDate(d: string, today?: string) {
  const t = at(d);
  if (Number.isNaN(t.getTime())) return d;
  const year = today && today.slice(0, 4) !== d.slice(0, 4) ? ` ${t.getFullYear()}` : '';
  if (lang === 'en') return `${DAYS_EN[t.getDay()]} ${t.getDate()} ${MONTHS_EN[t.getMonth()]}${year}`;
  return `${DAYS[t.getDay()]} ${t.getDate() === 1 ? '1er' : t.getDate()} ${MONTHS[t.getMonth()]}${year}`;
}
/** « aujourd’hui », « demain », « dans 12 jours », « il y a 3 jours ». */
export function countdown(today: string, d: string) {
  const n = daysBetween(today, d);
  if (n === 0) return tr('aujourd’hui');
  if (n === 1) return tr('demain');
  if (n === -1) return tr('hier');
  if (n < 0) return tr('il y a {0} jours', [-n]);
  if (n < 60) return tr('dans {0} jours', [n]);
  const m = Math.round(n / 30.4);
  if (m < 12) return tr('dans {0} mois', [m]);
  return n >= 547 ? tr('dans {0} ans', [Math.round(n / 365)]) : tr('dans 1 an');
}

/** « il y a 5 min », « il y a 3 h », « hier », « il y a 4 jours ». */
export function ago(ms: number, now = Date.now()) {
  const s = Math.max(0, (now - ms) / 1000);
  if (s < 60) return tr('à l’instant');
  if (s < 3600) return tr('il y a {0} min', [Math.floor(s / 60)]);
  if (s < 86400) return tr('il y a {0} h', [Math.floor(s / 3600)]);
  const d = Math.floor(s / 86400);
  return d === 1 ? tr('hier') : tr('il y a {0} jours', [d]);
}

/** Heure affichée : « 22 h 05 » en français, « 22:05 » en anglais. */
export const clock = (d: Date) => (lang === 'en' ? `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`);
