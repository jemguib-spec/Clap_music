/**
 * Adresse du serveur Clap : uniquement en HTTPS, sur le port standard (443), avec un certificat valide.
 */
import { tr } from './i18n';

const SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;
const HTTPS_PORT = 443;

interface Parsed { scheme: string; host: string; port: number | null }

/** Découpe une adresse (sans dépendre de l'objet URL, incomplet sur React Native). */
export function parse(input: string): Parsed | null {
  const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/(\[[0-9a-fA-F:.]+\]|[^/:?#]+)(?::(\d{1,5}))?(?:[/?#].*)?$/.exec(input);
  if (!m) return null;
  const port = m[3] ? Number(m[3]) : null;
  if (port !== null && (port < 1 || port > 65535)) return null;
  return { scheme: m[1].toLowerCase(), host: m[2].toLowerCase(), port };
}

/**
 * Origine HTTPS pour ce que la personne a tapé, ou un message qui dit pourquoi elle est refusée.
 * « clap.mondomaine.fr » ou « https://clap.mondomaine.fr:443/films » → « https://clap.mondomaine.fr ».
 */
export function serverOrigin(input: string): { origin: string } | { error: string } {
  const s = input.trim();
  const p = s && !/\s/.test(s) ? parse(SCHEME.test(s) ? s : `https://${s}`) : null;
  if (!p) return { error: tr('Adresse invalide. Exemple : clap.mondomaine.fr') };
  if (p.scheme === 'http') return { error: tr('Le HTTP n’est pas autorisé : Clap se connecte uniquement en HTTPS.') };
  if (p.scheme !== 'https') return { error: tr('Adresse invalide. Exemple : clap.mondomaine.fr') };
  if (p.port !== null && p.port !== HTTPS_PORT) return { error: tr('Seul le port HTTPS standard (443) est autorisé.') };
  return { origin: `https://${p.host}` };
}

/** Vrai si une adresse enregistrée respecte encore les règles (HTTPS, port 443). */
export const isAllowedServer = (s: string) => 'origin' in serverOrigin(s);

/** Vérifie que l'adresse mène à Clap (/api/status, public) et renvoie son origine, redirections suivies. */
export async function findServer(input: string): Promise<string> {
  const checked = serverOrigin(input);
  if ('error' in checked) throw new Error(checked.error);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  let res: Response;
  try {
    res = await fetch(`${checked.origin}/api/status`, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
  } catch (err) {
    throw new Error((err as Error).name === 'AbortError'
      ? tr('Pas de réponse : le serveur est-il allumé ?')
      : tr('Serveur injoignable : vérifiez l’adresse et que son certificat HTTPS est valide.'));
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new Error(tr('Le serveur a répondu avec l’erreur {0}', [res.status]));
  const json = (await res.json().catch(() => null)) as { setupRequired?: unknown } | null;
  if (!json || !('setupRequired' in json)) throw new Error(tr('Cette adresse répond, mais ce n’est pas un serveur Clap'));
  const final = serverOrigin(res.url || checked.origin);
  if ('error' in final) throw new Error(final.error);
  return final.origin;
}
