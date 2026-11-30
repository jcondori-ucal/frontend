// Reglas del portal que deben coincidir con el backend (reserva pública y seguimiento por placa).
import { describe, expect, test } from 'vitest';
import { mensajeDeError } from './errores';
import { normalizarCatalogo, normalizarListaCatalogo } from './catalogo';
import { payloadReservaPublica, turnosDeSede, turnoYaPaso, type DatosReserva } from './reservas';
import { formatearFechaHora, textoEtapa } from './seguimiento';
import { validarEmail } from './validaciones';

const surquillo = { hora_apertura: '08:00:00', hora_cierre: '18:00:00', atiende_domingo: false };
const laMolina = { hora_apertura: '08:30:00', hora_cierre: '17:30:00', atiende_domingo: true };
const MIERCOLES = '2026-12-02';
const DOMINGO = '2026-12-06';

describe('turnosDeSede', () => {
  test('cada 30 minutos, y el servicio termina antes del cierre', () => {
    const turnos = turnosDeSede(surquillo, 120, MIERCOLES);
    expect(turnos[0]).toBe('08:00');
    expect(turnos.at(-1)).toBe('16:00'); // 16:00 + 2 h = 18:00 justo al cierre
    expect(turnos).not.toContain('16:30');
    expect(turnos.every((t) => /:(00|30)$/.test(t))).toBe(true);
  });

  test('respeta la apertura de cada sede', () => {
    expect(turnosDeSede(laMolina, 60, MIERCOLES)[0]).toBe('08:30');
    expect(turnosDeSede(laMolina, 60, MIERCOLES).at(-1)).toBe('16:30');
  });

  test('domingo: nada si la sede no abre; turnos si abre', () => {
    expect(turnosDeSede(surquillo, 60, DOMINGO)).toEqual([]);
    expect(turnosDeSede(laMolina, 60, DOMINGO).length).toBeGreaterThan(0);
  });

  test('sin sede o con fecha inválida no hay turnos', () => {
    expect(turnosDeSede(undefined, 60, MIERCOLES)).toEqual([]);
    expect(turnosDeSede(surquillo, 60, '2026-02-30')).toEqual([]);
  });
});

describe('turnoYaPaso', () => {
  const ahora = new Date(2026, 11, 2, 10, 15); // miércoles 10:15
  test('una hora de hoy ya pasada no se puede elegir', () => {
    expect(turnoYaPaso(MIERCOLES, '10:00', ahora)).toBe(true);
    expect(turnoYaPaso(MIERCOLES, '10:30', ahora)).toBe(false);
    expect(turnoYaPaso('2026-12-03', '08:00', ahora)).toBe(false);
  });
});

describe('payloadReservaPublica', () => {
  const datos = (cambios: Partial<DatosReserva> = {}): DatosReserva => ({
    sede_id: 1, servicio_id: 2, fecha: MIERCOLES, hora: '09:00:00', observacion: '  Ruido al frenar ',
    nombre_contacto: '  Rosa   Quispe ', telefono: '933111222', email: '', acepta_whatsapp: false,
    placa: 'kdo-777', modelo: 'CX-30', anio: 2023, kilometraje: 15000, ...cambios,
  });

  test('arma el cuerpo de la reserva pública, sin estado ni ids', () => {
    expect(payloadReservaPublica(datos())).toEqual({
      sede_id: 1, servicio_id: 2, fecha: MIERCOLES, hora: '09:00', observacion: 'Ruido al frenar',
      cliente: { nombre: 'Rosa Quispe', telefono: '933111222', email: null, acepta_whatsapp: false },
      vehiculo: { placa: 'KDO-777', modelo: 'CX-30', anio: 2023, kilometraje: 15000 },
    });
  });

  test('sin observación ni kilometraje: no se envían', () => {
    const cuerpo = payloadReservaPublica(datos({ observacion: '   ', kilometraje: '' }));
    expect(cuerpo).not.toHaveProperty('observacion');
    expect(cuerpo.vehiculo).not.toHaveProperty('kilometraje');
  });
});

describe('mensajeDeError', () => {
  test('un 400 muestra cada problema, nunca "[object Object]"', () => {
    const datos = { mensaje: 'Datos inválidos', errores: [{ campo: 'cliente.telefono', mensaje: 'El celular debe tener 9 dígitos' }, { campo: 'hora', mensaje: 'Cada 30 minutos' }] };
    expect(mensajeDeError(datos)).toBe('El celular debe tener 9 dígitos · Cada 30 minutos');
  });

  test('un 409 muestra el mensaje; sin cuerpo, uno genérico', () => {
    expect(mensajeDeError({ mensaje: 'La hora 10:00 ya está tomada' })).toBe('La hora 10:00 ya está tomada');
    expect(mensajeDeError(null)).toBe('Error en la petición');
  });
});

describe('seguimiento y email', () => {
  test('cada etapa tiene un texto para el cliente', () => {
    expect(textoEtapa('listo')).toMatch(/lista|listo/);
    expect(textoEtapa('otra')).toMatch(/Consulta/);
  });

  test('fecha legible; si no es fecha se muestra tal cual', () => {
    expect(formatearFechaHora('2026-10-16T14:30:00.000Z')).toMatch(/2026/);
    expect(formatearFechaHora(null)).toBe('—');
    expect(formatearFechaHora('mañana')).toBe('mañana');
  });

  test('email opcional pero con forma de correo', () => {
    expect(validarEmail('')).toBeNull();
    expect(validarEmail('rosa@correo.pe')).toBeNull();
    expect(validarEmail('rosa@')).toMatch(/formato/);
  });
});

describe('catálogo', () => {
  test('lee precioUsd de la API como precio_usd', () => {
    expect(normalizarCatalogo({ id: 1, modelo: 'Mazda2', precioUsd: 17990 }).precio_usd).toBe(17990);
  });
  test('respeta precio_usd si ya viene así y tolera respuestas vacías', () => {
    expect(normalizarCatalogo({ id: 1, precio_usd: '20000' }).precio_usd).toBe(20000);
    expect(normalizarListaCatalogo(null)).toEqual([]);
  });
});
