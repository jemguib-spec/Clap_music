/** Musique : ce que renvoie l'API du serveur Clap (voir docs/API.md du serveur, partie « Musique »). */
export interface MusicTrack {
  id: number; title: string; artist: string; artistId: number | null; albumId: number; album: string; albumArtist: string; albumArtistId: number;
  cover: string | null; trackNo: number | null; discNo: number | null; duration: number; codec: string | null; bitrate: number | null;
  sampleRate: number | null; year: number | null; direct: boolean; streamUrl: string;
  /** Dans une playlist faite à la main : l'entrée (un même morceau peut y être deux fois). */
  entryId?: number;
}
export interface MusicAlbum { id: number; title: string; artist: string; artistId: number; year: number | null; genre: string | null; cover: string | null; trackCount: number; duration: number }
export interface MusicAlbumDetail extends MusicAlbum { tracks: MusicTrack[]; moreByArtist: MusicAlbum[] }
export interface MusicArtist { id: number; name: string; image: string | null; cover: string | null; albumCount?: number }
export interface MusicArtistDetail extends MusicArtist { albums: MusicAlbum[]; appearsOn: MusicAlbum[]; topTracks: MusicTrack[] }
export interface MusicHome {
  recentAlbums: MusicAlbum[]; recentlyPlayed: MusicAlbum[]; randomAlbums: MusicAlbum[];
  counts: { tracks: number; albums: number; artists: number };
}
export interface MusicSearch { artists: MusicArtist[]; albums: MusicAlbum[]; tracks: MusicTrack[] }
export interface MusicGenre { name: string; tracks: number; albums: number; covers: string[] }
export interface MusicGenreDetail { name: string; tracks: number; duration: number; albums: MusicAlbum[]; artists: MusicArtist[] }
export type SmartOrder = 'random' | 'added' | 'plays' | 'year';
export interface SmartRules { genres: string[]; yearFrom?: number | null; yearTo?: number | null; order: SmartOrder; limit: number }
export interface MusicPlaylist {
  id: number; name: string; description: string | null; kind: 'manual' | 'smart'; rules: SmartRules | null; shared: boolean; mine: boolean;
  trackCount: number; duration: number; covers: string[]; updatedAt: number;
}
export interface MusicPlaylistDetail extends MusicPlaylist { tracks: MusicTrack[] }
