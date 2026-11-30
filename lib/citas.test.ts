// Consulta de citas del portal: presentación y textos en los dos idiomas.
import { describe, expect, test } from 'vitest';
import { fechaDeCita } from './citas';
import { clavesDe, texto } from './i18n';

describe('fechaDeCita', () => {
  test('en español', () => {
    expect(fechaDeCita('2026-12-03', 'es')).toMatch(/jueves/i);
    expect(fechaDeCita('2026-12-03', 'es')).toMatch(/diciembre/i);
  });

  test('en inglés', () => {
    expect(fechaDeCita('2026-12-03', 'en')).toMatch(/Thursday/);
    expect(fechaDeCita('2026-12-03', 'en')).toMatch(/December/);
  });

  test('una fecha que no existe se devuelve tal cual', () => {
    expect(fechaDeCita('2026-02-30')).toBe('2026-02-30');
  });
});

describe('textos', () => {
  test('español e inglés tienen exactamente las mismas claves', () => {
    expect(clavesDe('en').sort()).toEqual(clavesDe('es').sort());
  });

  test('ningún texto queda vacío', () => {
    for (const idioma of ['es', 'en'] as const) {
      for (const clave of clavesDe(idioma)) {
        expect(texto(clave as Parameters<typeof texto>[0], idioma).trim().length).toBeGreaterThan(0);
      }
    }
  });
});
