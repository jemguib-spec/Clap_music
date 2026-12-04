// Petit serveur de l'aperçu : la page, le code, et /api/image/<taille>/<fichier> → public/img/<fichier>.
// L'appli n'accepte qu'un serveur en HTTPS sur le port 443 : TLS_CERT et TLS_KEY (certificat de test) l'y font répondre.
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), 'public');
const tls = process.env.TLS_CERT && process.env.TLS_KEY
  ? { cert: fs.readFileSync(process.env.TLS_CERT), key: fs.readFileSync(process.env.TLS_KEY) } : null;
const port = Number(process.env.PORT ?? (tls ? 443 : 4321));
const handle = (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const m = p.match(/^\/api\/image\/[^/]+\/(.+)$/);
  if (m) p = `/img/${m[1]}`;
  if (p === '/') p = '/index.html';
  const f = path.join(root, path.normalize(p));
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  const type = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png' }[path.extname(f)] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type }); fs.createReadStream(f).pipe(res);
};
(tls ? https.createServer(tls, handle) : http.createServer(handle))
  .listen(port, () => console.log(`aperçu sur ${tls ? 'https' : 'http'}://localhost:${port}`));
