import RNFS from 'react-native-fs';

/**
 * Réponses gardées sur l'appareil, par serveur et par profil : au démarrage, l'accueil s'affiche avec ce qu'on avait
 * la dernière fois, pendant que le serveur dit s'il y a du neuf. Seules les réponses de l'accueil sont gardées
 * (la vidéothèque, d'où viennent ses rangées), dans le dossier cache que le système peut vider s'il manque de place.
 */
const KEPT = new Set(['/api/home', '/api/movies', '/api/shows', '/api/category?type=movies', '/api/category?type=series', '/api/sections']);
const root = `${RNFS.CachesDirectoryPath}/api`;
let dir: string | null = null;

export interface Kept { path: string; etag: string | null; data: unknown }

/** Empreinte courte de l'adresse du serveur, pour nommer son dossier. */
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 4294967296;
  return h.toString(36);
}

const file = (d: string, path: string) => `${d}/${encodeURIComponent(path)}.json`;

/** Relit ce qui est gardé pour ce serveur et ce profil (rien si c'est la première fois). */
export async function restoreKept(server: string, profile: number): Promise<Kept[]> {
  const d = `${root}/${hash(server)}-${profile}`;
  dir = d;
  const read = async (path: string): Promise<Kept | null> => {
    try {
      const { etag, data } = JSON.parse(await RNFS.readFile(file(d, path), 'utf8')) as { etag: string | null; data: unknown };
      return { path, etag, data };
    } catch {
      return null;
    }
  };
  return (await Promise.all([...KEPT].map(read))).filter((k): k is Kept => !!k);
}

/** Garde une réponse qui vient de changer (en arrière-plan, sans retarder l'écran). */
export function keep(path: string, etag: string | null, data: unknown) {
  const d = dir;
  if (!d || !KEPT.has(path)) return;
  void RNFS.mkdir(d)
    .then(() => RNFS.writeFile(file(d, path), JSON.stringify({ etag, data }), 'utf8'))
    .catch(() => {});
}

/** Déconnexion : plus rien ne reste sur l'appareil. */
export function dropKept() {
  dir = null;
  void RNFS.unlink(root).catch(() => {});
}
