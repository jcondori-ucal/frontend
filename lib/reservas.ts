// Reglas del flujo "Reservar cita" que deben coincidir con el backend (kodo-motors-backend).
// Funciones puras: no dependen de React ni de la red.

import type { Cliente, Reserva, Vehiculo } from '../types';
import { parsearFecha } from './agenda';
import { limpiarNombre } from './validaciones';

/** El backend acepta la hora solo como HH:MM (REGEX_HORA en reserva.model.js). */
export function horaParaApi(hora: string): string {
  return hora.slice(0, 5);
}

/** Cuerpo de POST /api/reservas. Sin "estado": el backend la crea como "pendiente" y el taller la confirma. */
export function payloadReserva(d: {
  fecha: string;
  hora: string;
  sede_id: number;
  servicio_id: number;
  vehiculo_id: number;
  observacion?: string;
}) {
  return {
    fecha: d.fecha,
    hora: horaParaApi(d.hora),
    sede_id: Number(d.sede_id),
    servicio_id: Number(d.servicio_id),
    vehiculo_id: Number(d.vehiculo_id),
    observacion: d.observacion || 'Reserva web Agenda Kodo',
  };
}

/** El vehículo cuya placa es EXACTAMENTE la escrita. Si no hay, undefined: nunca se usa "el primero de la lista". */
export function buscarVehiculoPorPlaca<T extends { placa: string }>(vehiculos: T[], placa: string): T | undefined {
  const buscada = placa.trim().toUpperCase();
  if (!buscada) return undefined;
  return vehiculos.find((v) => v.placa.trim().toUpperCase() === buscada);
}

/** Lo mínimo de una reserva que hace falta para saber si ocupa un turno. */
export interface ReservaAgenda {
  fecha: string;
  hora?: string;
  estado: string;
  sede?: { id: number };
  sede_id?: number;
}

/** El backend devuelve la sede anidada (sede.id); se acepta también sede_id por compatibilidad. */
export function sedeDeReserva(r: ReservaAgenda): number | undefined {
  return r.sede?.id ?? r.sede_id;
}

/** Un turno está ocupado si hay una reserva vigente (pendiente o confirmada) en la misma sede, fecha y hora. */
export function turnoOcupado(reservas: ReservaAgenda[], sedeId: number, fecha: string, hora: string): boolean {
  return reservas.some(
    (r) =>
      sedeDeReserva(r) === sedeId &&
      r.fecha === fecha &&
      r.hora?.slice(0, 5) === hora.slice(0, 5) &&
      (r.estado === 'pendiente' || r.estado === 'confirmada')
  );
}

// ---- Confirmar la reserva: cliente -> vehículo -> reserva -------------------------------------------------
// Nada de esto corre antes de confirmar: los pasos 1 a 5 solo validan, la placa y el contacto se guardan aquí.

/** Lo que el flujo necesita de la API. Se inyecta para poder probarlo sin red. */
export interface DepsReserva {
  buscarClientes(buscar: string): Promise<Cliente[]>;
  crearCliente(datos: Partial<Cliente>): Promise<Cliente>;
  buscarVehiculos(placa: string): Promise<Vehiculo[]>;
  crearVehiculo(datos: Partial<Vehiculo>): Promise<Vehiculo>;
  crearReserva(datos: Partial<Reserva>): Promise<Reserva>;
}

/** Todo lo que el cliente llenó en el formulario. */
export interface DatosReserva {
  nombre: string;
  telefono: string;
  email: string;
  acepta_whatsapp: boolean;
  placa: string;
  modelo: string;
  anio: number | '';
  kilometraje: number | '';
  /** Si el cliente eligió un vehículo ya registrado; null si es uno nuevo. */
  vehiculo_id: number | null;
  fecha: string;
  hora: string;
  sede_id: number;
  servicio_id: number;
  observacion?: string;
}

/** Cuerpo de POST /api/clientes. El correo es opcional: vacío no se envía (el backend lo rechazaría). */
export function payloadCliente(d: DatosReserva) {
  const email = d.email.trim();
  return {
    nombre: limpiarNombre(d.nombre),
    telefono: d.telefono,
    ...(email ? { email } : {}),
    acepta_whatsapp: d.acepta_whatsapp,
  };
}

/** Cuerpo de POST /api/vehiculos: contacto_id es obligatorio, por eso el cliente se resuelve primero. */
export function payloadVehiculo(d: DatosReserva, contactoId: number) {
  return {
    placa: d.placa.trim().toUpperCase(),
    modelo: d.modelo,
    anio: Number(d.anio),
    kilometraje: Number(d.kilometraje),
    contacto_id: contactoId,
  };
}

const esConflicto = (error: any) => error?.status === 409;

/** Crea el cliente; si el teléfono ya existe (409) reutiliza ese cliente. */
export async function resolverCliente(deps: DepsReserva, d: DatosReserva): Promise<Cliente> {
  try {
    return await deps.crearCliente(payloadCliente(d));
  } catch (error) {
    if (!esConflicto(error)) throw error;
    // buscar también encuentra por nombre y por prefijo: solo vale el teléfono exacto
    const existente = (await deps.buscarClientes(d.telefono)).find((c) => c.telefono === d.telefono);
    // Sin coincidencia (p. ej. el teléfono es de un cliente dado de baja) se muestra el mensaje del backend
    if (!existente) throw error;
    return existente;
  }
}

/** Crea el vehículo; si la placa ya existe (409) reutiliza ese vehículo. */
export async function resolverVehiculo(deps: DepsReserva, d: DatosReserva, contactoId: number): Promise<Vehiculo> {
  try {
    return await deps.crearVehiculo(payloadVehiculo(d, contactoId));
  } catch (error) {
    if (!esConflicto(error)) throw error;
    const existente = buscarVehiculoPorPlaca(await deps.buscarVehiculos(d.placa.trim().toUpperCase()), d.placa);
    if (!existente) throw error;
    return existente;
  }
}

/**
 * Orden de la confirmación: cliente (409 -> reutilizar) -> vehículo con contacto_id (409 -> reutilizar) -> reserva.
 * Si un paso falla se corta ahí y se propaga el error del backend; reintentar reutiliza lo ya creado.
 */
export async function confirmarReserva(deps: DepsReserva, d: DatosReserva): Promise<Reserva> {
  let vehiculoId = d.vehiculo_id;
  if (!vehiculoId) {
    const cliente = await resolverCliente(deps, d);
    vehiculoId = (await resolverVehiculo(deps, d, cliente.id)).id;
  }
  return deps.crearReserva(
    payloadReserva({
      fecha: d.fecha,
      hora: d.hora,
      sede_id: d.sede_id,
      servicio_id: d.servicio_id,
      vehiculo_id: vehiculoId,
      observacion: d.observacion,
    })
  );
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

// ---- Mi Vehículo: leer una reserva tal como la devuelve el backend ---------------------------------------------
// GET /api/reservas devuelve sede, servicio y vehiculo anidados (reserva.model.js → desdeFila). Los campos
// planos (vehiculo_placa, sede_nombre...) se aceptan solo por compatibilidad.

export function placaDeReserva(r: Reserva): string | undefined {
  return r.vehiculo?.placa ?? r.vehiculo_placa;
}

/** La reserva del vehículo con esa placa (sin distinguir mayúsculas), o undefined si no hay. */
export function buscarReservaPorPlaca(reservas: Reserva[], placa: string): Reserva | undefined {
  const buscada = placa.trim().toUpperCase();
  if (!buscada) return undefined;
  return reservas.find((r) => placaDeReserva(r)?.trim().toUpperCase() === buscada);
}

/** Los datos de sede, servicio y vehículo de una reserva en el formato plano que usa la pantalla Mi Vehículo. */
export function aplanarReserva(r: Reserva) {
  return {
    vehiculo_id: r.vehiculo?.id ?? r.vehiculo_id,
    sede_id: r.sede?.id ?? r.sede_id,
    servicio_id: r.servicio?.id ?? r.servicio_id,
    vehiculo_placa: placaDeReserva(r),
    vehiculo_modelo: r.vehiculo?.modelo ?? r.vehiculo_modelo,
    sede_nombre: r.sede?.nombre ?? r.sede_nombre,
    servicio_nombre: r.servicio?.nombre ?? r.servicio_nombre,
    servicio_precio: r.servicio?.precio ?? r.servicio_precio,
  };
}
