// Captures de l'aperçu : node shots.mjs [dossier] [filtre]. Le serveur de l'aperçu doit tourner (node serve.mjs).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? 'shots';
const onlyList = process.argv.slice(3);
const base = process.env.BASE ?? 'https://localhost/';
const DEVICES = {
  phone: { width: 390, height: 844, deviceScaleFactor: 1 },
  tablet: { width: 1180, height: 820, deviceScaleFactor: 1 },
  tv: { width: 1280, height: 720, deviceScaleFactor: 1 },
};
const SHOTS = [
  ['ecouter', 'phone', ''], ['ecouter-lecture', 'phone', 'playing=1'], ['ecouter-clair', 'phone', 'playing=1&theme=light'],
  ['bibliotheque', 'phone', 'tab=library'], ['recherche', 'phone', 'tab=search'], ['profil', 'phone', 'tab=account'],
  ['album', 'phone', 'open=album:1&playing=1'], ['artiste', 'phone', 'open=artist:1'], ['playlist', 'phone', 'open=playlist:1'],
  ['playlist-auto', 'phone', 'open=playlist:2'], ['style', 'phone', 'open=style:Jazz'], ['playlist-auto-creation', 'phone', 'open=smartPlaylist:Jazz'],
  ['lecteur', 'phone', 'open=nowPlaying&playing=1'], ['file', 'phone', 'open=queue&playing=1'], ['connexion', 'phone', 'login=1'],
  ['desactivee', 'phone', 'off=1'], ['tablette', 'tablet', 'playing=1'],
  ['tv-ecouter', 'tv', 'tv=1&playing=1'], ['tv-album', 'tv', 'tv=1&open=album:1'], ['tv-lecteur', 'tv', 'tv=1&open=nowPlaying&playing=1'],
  ['tv-bibliotheque', 'tv', 'tv=1&tab=library'], ['tv-connexion', 'tv', 'tv=1&login=1'],
];
const browser = await chromium.launch();
for (const [name, dev, qs, tall] of SHOTS) {
  if (onlyList.length && !onlyList.includes(name)) continue;
  const vp = DEVICES[dev];
  const page = await browser.newPage({ viewport: { width: vp.width, height: tall ?? vp.height }, deviceScaleFactor: vp.deviceScaleFactor, ignoreHTTPSErrors: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}?${qs}`);
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${out}/${name}.png` });
  if (errors.length) console.log(name, 'ERREURS:', errors.slice(0, 3).join(' | '));
  await page.close();
}
await browser.close();
console.log('ok');
