import * as esbuild from 'esbuild';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const stub = path.join(here, 'stubs/empty.js');
await esbuild.build({
  entryPoints: [path.join(here, 'main.tsx')],
  bundle: true,
  outfile: path.join(here, 'public/app.js'),
  format: 'iife',
  loader: { '.js': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl' },
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.json'],
  mainFields: ['browser', 'module', 'main'],
  nodePaths: [path.join(here, 'node_modules'), path.join(here, '../node_modules')],
  alias: {
    'react-native': path.join(here, 'stubs/rn.js'),
    'react-native-track-player': path.join(here, 'stubs/trackplayer.js'),
    'react-native-orientation-locker': stub,
    '@react-native-cookies/cookies': stub,
    'react-native-fs': stub,
    'react-native-google-cast': stub,
    '@react-native/assets-registry/registry': path.join(here, 'stubs/assets.js'),
    'react-native-linear-gradient': path.join(here, 'stubs/gradient.js'),
    react: path.join(here, 'node_modules/react'),
    'react-dom': path.join(here, 'node_modules/react-dom'),
  },
  define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"', global: 'window' },
  logLevel: 'warning',
});
console.log('ok');
