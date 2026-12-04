import { describe, expect, test } from '@jest/globals';
import { isAllowedServer, serverOrigin } from '../src/server';

describe('adresse du serveur', () => {
  test('domaine seul : https sur le port standard', () => {
    expect(serverOrigin('clap.mondomaine.fr/')).toEqual({ origin: 'https://clap.mondomaine.fr' });
    expect(serverOrigin('  HTTPS://Clap.MonDomaine.fr:443/films  ')).toEqual({ origin: 'https://clap.mondomaine.fr' });
  });
  test('http refusé', () => {
    expect('error' in serverOrigin('http://clap.mondomaine.fr')).toBe(true);
    expect(isAllowedServer('http://192.168.1.10:8080')).toBe(false);
  });
  test('port non standard refusé', () => {
    expect('error' in serverOrigin('clap.mondomaine.fr:8443')).toBe(true);
    expect('error' in serverOrigin('https://clap.mondomaine.fr:8080')).toBe(true);
  });
  test('adresses invalides', () => {
    expect('error' in serverOrigin('')).toBe(true);
    expect('error' in serverOrigin('ftp://nas')).toBe(true);
    expect('error' in serverOrigin('mon serveur')).toBe(true);
  });
  test('adresse enregistrée valide', () => {
    expect(isAllowedServer('https://clap.mondomaine.fr')).toBe(true);
  });
});
