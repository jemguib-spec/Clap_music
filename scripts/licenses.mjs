// Liste des logiciels libres embarqués dans l'appli (écran « Logiciels libres »), avec le texte de leur licence.
// À relancer après un changement de dépendances : npm run licenses (le test licenses.test.ts le rappelle).
// Les bibliothèques JavaScript sont celles qui finissent vraiment dans l'appli : l'appli est compilée pour Android
// et la carte des sources (sourcemap) dit quels paquets elle contient. Les bibliothèques Android natives
// (ajoutées par Gradle) sont listées à la main dans NATIVE.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clap-licenses-'));
execFileSync('npx', ['react-native', 'bundle', '--platform', 'android', '--dev', 'false', '--entry-file', 'index.js',
  '--bundle-output', path.join(tmp, 'b.js'), '--sourcemap-output', path.join(tmp, 'b.map'), '--assets-dest', path.join(tmp, 'assets')],
{ cwd: root, stdio: 'inherit' });
const map = JSON.parse(fs.readFileSync(path.join(tmp, 'b.map'), 'utf8'));

const dirs = new Set();
for (const src of map.sources) {
  const i = src.lastIndexOf('node_modules/');
  if (i < 0) continue;
  const parts = src.slice(i + 13).split('/');
  dirs.add(src.slice(0, i + 13) + (parts[0].startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0]));
}

const texts = {};
const addText = (text) => {
  text = text.replace(/\r\n/g, '\n').trim();
  const id = crypto.createHash('sha1').update(text).digest('hex').slice(0, 12);
  texts[id] = text;
  return id;
};
const APACHE = addText(fs.readFileSync('/usr/share/common-licenses/Apache-2.0', 'utf8'));
// Paquets de Meta publiés sans fichier de licence (@react-native/*, metro-runtime) : même licence MIT que React Native.
const META_MIT = addText(fs.readFileSync(path.join(root, 'node_modules/react-native/LICENSE'), 'utf8'));

const packages = [];
for (const dir of dirs) {
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const license = typeof pkg.license === 'string' ? pkg.license : pkg.license?.type ?? 'Voir le projet';
  const ids = fs.readdirSync(dir).filter((f) => /^(licen[cs]e|copying|notice)/i.test(f)).sort()
    .filter((f) => fs.statSync(path.join(dir, f)).isFile()).map((f) => addText(fs.readFileSync(path.join(dir, f), 'utf8')));
  if (!ids.length && /Apache-2\.0/.test(license)) ids.push(APACHE);
  if (!ids.length && license === 'MIT' && /^(@react-native\/|metro-)/.test(pkg.name)) ids.push(META_MIT);
  const repo = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
  const homepage = pkg.homepage ?? (repo ? repo.replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://').replace(/^github:/, 'https://github.com/') : undefined);
  if (!packages.some((p) => p.name === pkg.name && p.version === pkg.version)) packages.push({ name: pkg.name, version: pkg.version, license, homepage, texts: ids });
}
packages.sort((a, b) => a.name.localeCompare(b.name));

const rnVersion = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/react-native/package.json'), 'utf8')).version;
const rnLicense = META_MIT;
/** Bibliothèques Android ajoutées par Gradle (React Native, react-native-video, Google Cast…). */
const NATIVE = [
  { name: 'React Native pour Android, Hermes, Yoga, Fresco', version: rnVersion, license: 'MIT', homepage: 'https://reactnative.dev', texts: [rnLicense] },
  { name: 'fbjni, SoLoader', license: 'Apache-2.0', homepage: 'https://github.com/facebookincubator/fbjni', texts: [APACHE] },
  { name: 'AndroidX (Jetpack), dont TV Provider', license: 'Apache-2.0', homepage: 'https://developer.android.com/jetpack/androidx', texts: [APACHE] },
  { name: 'AndroidX Media3 (ExoPlayer)', license: 'Apache-2.0', homepage: 'https://github.com/androidx/media', texts: [APACHE] },
  { name: 'OkHttp, Okio', license: 'Apache-2.0', homepage: 'https://square.github.io/okhttp/', texts: [APACHE] },
  { name: 'Kotlin', license: 'Apache-2.0', homepage: 'https://kotlinlang.org', texts: [APACHE] },
  { name: 'Google Play services Cast', license: 'Conditions des services Google Play', homepage: 'https://developers.google.com/android/guides/overview', texts: [],
    note: 'Bibliothèque de Google, non libre, fournie selon les conditions du SDK Android. Elle sert à diffuser sur un Chromecast.' },
];

fs.writeFileSync(path.join(root, 'src', 'licenses.json'), `${JSON.stringify({ native: NATIVE, packages, texts })}\n`);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`src/licenses.json : ${packages.length} bibliothèques JavaScript, ${NATIVE.length} natives, ${Object.keys(texts).length} textes`);
