module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // Style du projet : « if (x) return; » sur une ligne, et « void » pour une promesse qu'on n'attend pas exprès.
    curly: ['warn', 'multi-line'],
    'no-void': 'off',
  },
  overrides: [
    // Traductions : clés et textes entre guillemets doubles (les phrases contiennent des apostrophes).
    {files: ['src/locales/*.ts'], rules: {quotes: 'off'}},
    // Encodeur de QR code : calculs bit à bit par nature, boucles imbriquées compactes.
    {files: ['src/qr.ts'], rules: {'no-bitwise': 'off', curly: 'off'}},
  ],
};
