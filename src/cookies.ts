import CookieManager from '@react-native-cookies/cookies';

/** Nom du cookie de session du serveur Clap. Un jeton d'appli y est accepté comme le jeton d'un navigateur. */
const SESSION = 'clap_session';

/**
 * Range le jeton d'appli dans le cookie de session : les images, qui ne passent pas par nos requêtes,
 * l'envoient alors d'elles-mêmes. Le serveur reconnaît le même jeton par l'une ou l'autre voie.
 */
export async function setSessionCookie(url: string, token: string) {
  await CookieManager.set(url, {
    name: SESSION, value: token, path: '/', httpOnly: true, secure: true,
    expires: new Date(Date.now() + 365 * 86_400_000).toISOString(),
  });
}

/** Oublie la session de ce serveur (déconnexion). */
export async function clearSessionCookie(url: string) {
  await CookieManager.set(url, { name: SESSION, value: '', path: '/', expires: new Date(0).toISOString() });
}
