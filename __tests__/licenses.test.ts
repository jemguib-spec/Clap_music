import { expect, test } from '@jest/globals';
import pkg from '../package.json';
import data from '../src/licenses.json';

// src/licenses.json est produit par « npm run licenses » : à relancer quand une dépendance change.
test('chaque dépendance de l’appli figure dans la liste des logiciels libres, avec sa licence', () => {
  const names = new Set(data.packages.map((p) => p.name));
  for (const dep of Object.keys(pkg.dependencies)) expect(names.has(dep) ? dep : `${dep} absent : lancez npm run licenses`).toBe(dep);
  for (const p of data.packages) {
    const installed = require(`${p.name}/package.json`).version;
    expect(`${p.name}@${installed}`).toBe(`${p.name}@${p.version}`);
    expect(p.texts.length).toBeGreaterThan(0);
    for (const id of p.texts) expect(data.texts[id as keyof typeof data.texts]).toBeTruthy();
  }
});
