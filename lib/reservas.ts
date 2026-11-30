// Reglas del flujo "Reservar cita" que deben coincidir con el backend (reserva.service.js y la reserva pública).
// Funciones puras: no dependen de React ni de la red.
import { parsearFecha } from './agenda';
import { limpiarNombre } from './validaciones';

/** Las citas se agendan cada 30 minutos (:00 o :30), como exige el backend. */
const PASO_MINUTOS = 30;

const aMinutos = (hora: string) => {
  const [h, m] = hora.slice(0, 5).split(':').map(Number);
  return h * 60 + m;
};
const aHora = (minutos: number) => `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;

/** El backend acepta la hora solo como HH:MM. */
export function horaParaApi(hora: string): string {
  return hora.slice(0, 5);
}

interface HorarioSede {
  hora_apertura: string;
  hora_cierre: string;
  atiende_domingo: boolean | number;
}

/**
 * Turnos de una sede cada 30 minutos en los que el servicio EMPIEZA y TERMINA dentro del horario.
 * Domingo en una sede que no abre → ninguno. Es la misma regla que aplica el backend.
 */
export function turnosDeSede(sede: HorarioSede | undefined, duracionMin: number, fecha: string): string[] {
  if (!sede) return [];
  const dia = parsearFecha(fecha);
  if (!dia || (dia.getDay() === 0 && !sede.atiende_domingo)) return [];
  const apertura = aMinutos(sede.hora_apertura);
  const cierre = aMinutos(sede.hora_cierre);
  const primero = Math.ceil(apertura / PASO_MINUTOS) * PASO_MINUTOS;
  const turnos: string[] = [];
  for (let inicio = primero; inicio + Math.max(duracionMin, 0) <= cierre; inicio += PASO_MINUTOS) {
    turnos.push(aHora(inicio));
  }
  return turnos;
}

/** Un turno de hoy que ya pasó no se puede elegir (el backend lo rechazaría). */
export function turnoYaPaso(fecha: string, hora: string, ahora: Date = new Date()): boolean {
  const dia = parsearFecha(fecha);
  if (!dia) return true;
  const [h, m] = hora.split(':').map(Number);
  dia.setHours(h, m, 0, 0);
  return dia <= ahora;
}

export interface DatosReserva {
  sede_id: number;
  servicio_id: number;
  fecha: string;
  hora: string;
  observacion: string;
  nombre_contacto: string;
  telefono: string;
  email: string;
  acepta_whatsapp: boolean;
  placa: string;
  modelo: string;
  anio: number | '';
  kilometraje: number | '';
}

export interface PayloadReservaPublica {
  sede_id: number;
  servicio_id: number;
  fecha: string;
  hora: string;
  observacion?: string;
  cliente: { nombre: string; telefono: string; email: string | null; acepta_whatsapp: boolean };
  vehiculo: { placa: string; modelo: string; anio: number; kilometraje?: number };
}

/**
 * Cuerpo de POST /api/publico/reservas. Sin "estado" (nace pendiente) ni ids de cliente o vehículo:
 * el backend los busca por celular y placa, y nunca deja reservar con el auto de otra persona.
 */
export function payloadReservaPublica(d: DatosReserva): PayloadReservaPublica {
  const email = d.email.trim();
  const observacion = d.observacion.trim();
  return {
    sede_id: Number(d.sede_id),
    servicio_id: Number(d.servicio_id),
    fecha: d.fecha,
    hora: horaParaApi(d.hora),
    ...(observacion ? { observacion } : {}),
    cliente: {
      nombre: limpiarNombre(d.nombre_contacto),
      telefono: d.telefono.trim(),
      email: email || null,
      acepta_whatsapp: d.acepta_whatsapp,
    },
    vehiculo: {
      placa: d.placa.trim().toUpperCase(),
      modelo: d.modelo,
      anio: Number(d.anio),
      ...(d.kilometraje === '' ? {} : { kilometraje: Number(d.kilometraje) }),
    },
  };
}

// ---- Resumen de confirmación ------------------------------------------------------------------------------

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** "2026-11-28" → "sábado 28 de noviembre de 2026". Si la fecha no existe se devuelve tal cual. */
export function fechaLegible(fecha: string): string {
  const d = parsearFecha(fecha);
  if (!d) return fecha;
  return `${DIAS_SEMANA[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

/** Todo lo que el cliente llenó, para mostrarlo antes de confirmar. */
export interface DatosResumen {
  sede_nombre: string;
  servicio_nombre: string;
  servicio_precio: number;
  servicio_duracion: number;
  placa: string;
  modelo: string;
  anio: number | '';
  kilometraje: number | '';
  fecha: string;
  hora: string;
  nombre_contacto: string;
  telefono: string;
  email: string;
  acepta_whatsapp: boolean;
  observacion: string;
}

/** Líneas del resumen. El correo y las observaciones se omiten si están vacíos. */
export function filasResumen(d: DatosResumen): { etiqueta: string; valor: string }[] {
  const miles = (n: number | '') => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const email = d.email.trim();
  const observacion = d.observacion.trim();
  return [
    { etiqueta: 'Sede', valor: d.sede_nombre },
    { etiqueta: 'Servicio', valor: `${d.servicio_nombre} (${d.servicio_duracion} min)` },
    { etiqueta: 'Precio estimado', valor: `S/ ${Number(d.servicio_precio).toFixed(2)}` },
    { etiqueta: 'Fecha', valor: fechaLegible(d.fecha) },
    { etiqueta: 'Hora', valor: horaParaApi(d.hora) },
    { etiqueta: 'Placa', valor: d.placa.trim().toUpperCase() },
    { etiqueta: 'Vehículo', valor: `${d.modelo} (${d.anio})` },
    { etiqueta: 'Kilometraje', valor: `${miles(d.kilometraje)} km` },
    { etiqueta: 'Nombre', valor: limpiarNombre(d.nombre_contacto) },
    { etiqueta: 'Celular', valor: d.telefono },
    ...(email ? [{ etiqueta: 'Correo', valor: email }] : []),
    { etiqueta: 'WhatsApp', valor: d.acepta_whatsapp ? 'Sí, recibirá confirmación' : 'No' },
    ...(observacion ? [{ etiqueta: 'Observaciones', valor: observacion }] : []),
  ];
}
