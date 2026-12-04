/**
 * Réponses de l'API Clap, telles que l'appli les lit.
 * Presque tout est optionnel : le serveur peut ajouter, renommer ou retirer un champ sans casser l'appli
 * (elle affiche ce qu'elle connaît et ignore le reste).
 */
export type MediaKind = 'movie' | 'episode';

export interface Progress { position: number; duration: number; watched: boolean }

export interface MovieSummary {
  id: number;
  title: string;
  year?: number | null;
  posterPath?: string | null;
  backdropPath?: string | null;
  logoPath?: string | null;
  rating?: number | null;
  runtime?: number | null;
  genres?: string[];
  video?: { height?: number | null; hdr?: boolean } | null;
  progress?: Progress | null;
  addedAt?: number | null;
  originalLanguage?: string | null;
  /** Mode cluster seulement : false quand le serveur qui a le fichier est éteint (titre grisé). */
  available?: boolean;
  /** Mode cluster : nom du serveur qui a le fichier. */
  server?: string;
}

export interface ShowSummary {
  id: number;
  title: string;
  year?: number | null;
  posterPath?: string | null;
  backdropPath?: string | null;
  logoPath?: string | null;
  rating?: number | null;
  genres?: string[];
  status?: string | null;
  episodeCount?: number;
  watchedCount?: number;
  /** Épisodes commencés ou vus par ce profil. */
  startedCount?: number;
  newEpisodes?: number;
  addedAt?: number | null;
  /** Mode cluster seulement : false quand le serveur qui a les fichiers est éteint. */
  available?: boolean;
  server?: string;
}

export type MediaItem = ({ kind: 'movie' } & MovieSummary) | ({ kind: 'show' } & ShowSummary);

export interface CastMember { id?: number; name: string; character?: string; profile_path?: string | null }

export interface ExtraInfo {
  certification?: string;
  releaseDate?: string;
  countries?: string[];
  studios?: string[];
  networks?: string[];
  creators?: string[];
  seasonCount?: number;
}

export interface MovieDetail extends MovieSummary {
  /** Bande-annonce YouTube (clé de la vidéo). */
  trailerKey?: string | null;
  originalTitle?: string | null;
  overview?: string | null;
  tagline?: string | null;
  director?: string | null;
  cast?: CastMember[];
  extra?: ExtraInfo;
  inWatchlist?: boolean;
  /** Note du profil : -1 Pas pour moi, 1 J'aime, 2 J'adore. */
  myRating?: -1 | 1 | 2 | null;
  similar?: MovieSummary[];
  versions?: { id: number; label: string }[];
}

export interface Episode {
  id: number;
  season: number;
  episode: number;
  title?: string | null;
  overview?: string | null;
  stillPath?: string | null;
  airDate?: string | null;
  runtime?: number | null;
  progress?: Progress | null;
  missing?: boolean;
  upcoming?: boolean;
}

export interface ShowDetail extends ShowSummary {
  trailerKey?: string | null;
  overview?: string | null;
  cast?: CastMember[];
  extra?: ExtraInfo;
  seasons?: { season: number; episodes: Episode[] }[];
  nextEpisodeId?: number | null;
  inWatchlist?: boolean;
  /** Note du profil : -1 Pas pour moi, 1 J'aime, 2 J'adore. */
  myRating?: -1 | 1 | 2 | null;
  similar?: ShowSummary[];
}

export interface EpisodeInfo {
  id: number;
  season: number;
  episode: number;
  title?: string | null;
  overview?: string | null;
  stillPath?: string | null;
  show: { id: number; title: string; backdropPath?: string | null };
  nextEpisodeId?: number | null;
  next?: { id: number; season: number; episode: number; title?: string | null; stillPath?: string | null } | null;
  progress?: Progress | null;
}

export interface ContinueItem {
  kind: MediaKind;
  id: number;
  showId?: number;
  title: string;
  subtitle?: string;
  imagePath?: string | null;
  position: number;
  duration: number;
  /** Épisode d'après celui qu'on vient de finir, pas encore commencé. */
  upNext?: boolean;
  season?: number;
  episode?: number;
  episodeTitle?: string | null;
  /** Dernière lecture (millisecondes depuis 1970). */
  at?: number;
}

export type SpotlightItem = MediaItem & { overview?: string; tagline?: string; trailerKey?: string | null };

export interface HomeData {
  featured?: (MovieSummary & { overview?: string }) | null;
  spotlight?: SpotlightItem[];
  continueWatching?: ContinueItem[];
  recentMovies?: MovieSummary[];
  recentShows?: ShowSummary[];
  watchlist?: MediaItem[];
  newEpisodes?: ShowSummary[];
  because?: { seed: { title: string }; items: MediaItem[] }[];
  genres?: { genre: string; items: MovieSummary[] }[];
  sections?: { slug: string; name: string; items: MediaItem[] }[];
  collections?: Saga[];
}

export interface Saga { id: number; name: string; posterPath?: string | null; backdropPath?: string | null; overview?: string | null; movies: MovieSummary[] }

export type SectionKind = 'movies' | 'series';
export interface Section { slug: string; name: string; kinds: SectionKind[]; icon?: string | null }

export interface SearchResult {
  movies?: MovieSummary[];
  shows?: ShowSummary[];
  people?: { id: number; name: string; profilePath?: string | null; role?: string }[];
}

export interface PersonDetail {
  id: number;
  name: string;
  biography?: string;
  profilePath?: string | null;
  knownFor?: string;
  movies?: MovieSummary[];
  shows?: ShowSummary[];
}

export interface User {
  id: number;
  username: string;
  isAdmin?: boolean;
  avatar?: { color?: string; icon?: string | null; art?: string | null; photo?: number };
  kid?: boolean;
  hasPin?: boolean;
  profileCount?: number;
  locked?: boolean;
  /** Profil rattaché à un foyer (pas le profil principal). */
  isProfile?: boolean;
  /** Âge maximal d'un profil enfant (« TP », « 6 », « 10 »…). */
  maxRating?: string | null;
  /** Identifiant de connexion du foyer (seulement sur le profil principal). */
  login?: string;
}
/** Ce que le profil regardait (absent pour un profil protégé par un code). */
export interface ProfileResume { kind: 'movie' | 'episode'; id: number; showId?: number; title: string; subtitle: string | null; minutesLeft: number }
export interface Profile extends User { active?: boolean; resume?: ProfileResume | null }

export interface AudioTrack { index: number; codec?: string; channels?: number; language?: string; title?: string; isDefault?: boolean }
export interface SubtitleTrack { id: string; codec?: string; language?: string; title?: string; forced?: boolean; isDefault?: boolean; isText?: boolean }
export interface Span { start: number; end: number }

export interface PlaybackInfo {
  duration?: number;
  directUrl?: string;
  mime?: string | null;
  directAudioTrack?: number | null;
  forceDirect?: boolean;
  video?: { codec?: string; width?: number; height?: number; hdr?: boolean } | null;
  audioTracks?: AudioTrack[];
  defaultAudioTrack?: number | null;
  subtitles?: SubtitleTrack[];
  defaultSubtitle?: string | null;
  hardwareEncoder?: boolean;
  qualities?: { value: string; label: string }[];
  /** Versions optimisées prêtes sur le serveur (« 1080p », « 720p ») : lues sans conversion. */
  optimized?: string[];
  markers?: { recap?: Span; intro?: Span; credits?: Span };
  /** Chapitres du fichier (envoyés quand il y en a plus d'un). */
  chapters?: { start: number; end?: number; title?: string }[];
  /** Sous-titres en ligne (OpenSubtitles) : désactivés, à la demande, ou cherchés d'office quand il en manque. */
  onlineSubtitles?: 'off' | 'manual' | 'auto';
  /** VO sans sous-titres dans la langue du profil. */
  missingSubtitles?: boolean;
}

/** Un sous-titre trouvé sur OpenSubtitles. */
export interface OnlineSubtitle { fileId: number; language: string; release?: string; downloads?: number; hearingImpaired?: boolean; exact?: boolean }

export interface TranscodeInfo { sessionId: string; url: string; start?: number; duration?: number }

// ---------- À venir : calendrier des sorties et demandes ----------
export type ReleaseKind = 'cinema' | 'digital' | 'physical';
export type CalendarEventKind = ReleaseKind | 'episode';
export interface PickedDate { date: string; country?: string; note?: string }
export interface CalendarTitle {
  key: string; type: 'movie' | 'show'; tmdbId: number; localId?: number | null; title: string; overview?: string | null;
  posterPath?: string | null; backdropPath?: string | null; genres?: string[]; reasons?: string[];
  saga?: { id: number; name: string } | null; followed?: boolean; request?: RequestStatus | null;
  dates?: { cinema?: PickedDate; digital?: PickedDate; physical?: PickedDate } | null;
}
export interface CalendarEvent {
  id: string; key: string; date: string; kind: CalendarEventKind;
  episodes?: { season: number; episode: number; title?: string | null; available?: boolean }[];
}
export interface CalendarData {
  today?: string; country?: string; warming?: boolean; canFollow?: boolean;
  countries?: Record<string, string>; titles?: Record<string, CalendarTitle>; events?: CalendarEvent[];
}

export type RequestStatus = 'pending' | 'approved' | 'declined' | 'available';
export interface MediaRequest {
  id: number; type: 'movie' | 'show'; tmdbId: number; title: string; year?: number | null; posterPath?: string | null; overview?: string | null;
  note?: string | null; status: RequestStatus; adminNote?: string | null; createdAt?: number; localId?: number | null; requestedBy?: string;
  /** Demande faite par son propre compte (serveur récent). */
  mine?: boolean;
}
export interface RequestSearchResult {
  tmdbId: number; title: string; year?: number; overview?: string; posterPath?: string | null; type: 'movie' | 'show';
  localId?: number | null; requestStatus?: RequestStatus | null;
}

export interface AppNotification {
  id: number; kind: string; title: string; body?: string | null; link?: string | null; imagePath?: string | null;
  mediaType?: 'movie' | 'show' | null; mediaId?: number | null; createdAt: number; unread?: boolean;
}

/** Double sous-titrage : la VO en 1re ligne, la traduction en 2e (réglages du profil, gardés sur le serveur). */
export interface DualPrefs {
  enabled: boolean;
  learn: string;
  native: string;
  placement: 'below' | 'above' | 'top';
  size: 's' | 'm' | 'l' | 'xl';
  color: 'yellow' | 'cyan' | 'grey' | 'white';
  reveal: boolean;
}

/** Accueil d'une catégorie (Films, Séries) : ce que la liste complète ne donne pas. */
export interface CategoryData {
  spotlight?: SpotlightItem[];
  continueWatching?: ContinueItem[];
  trending?: { kind: 'movie' | 'show'; id: number; n: number }[];
  because?: { seed?: { kind?: 'movie' | 'show'; id?: number; title: string }; items: MediaItem[] }[];
}

/** Vignettes de la barre de lecture : planches de `cols` × `rows` images, une toutes les `interval` secondes. */
export interface ThumbsInfo {
  ready: boolean;
  interval?: number;
  width?: number;
  height?: number;
  cols?: number;
  rows?: number;
  sheets?: string[];
}
