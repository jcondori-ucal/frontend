// Reglas de agenda del flujo "Reservar cita" que deben coincidir con el backend (reserva.service.js).
// Funciones puras: todo se calcula con el reloj LOCAL, igual que el backend lo hace con el suyo.

const dosDigitos = (n: number) => String(n).padStart(2, '0');

/**
 * AAAA-MM-DD según el reloj local.
 * toISOString() usa UTC: en Lima (UTC-5), después de las 19:00 ya devuelve el día siguiente.
 */
export function fechaLocalISO(fecha: Date = new Date()): string {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}

/** "AAAA-MM-DD" → Date a medianoche LOCAL, o null si no existe en el calendario (2026-02-30). */
export function parsearFecha(fecha: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!m) return null;
  const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(anio, mes - 1, dia);
  const existe = d.getFullYear() === anio && d.getMonth() === mes - 1 && d.getDate() === dia;
  return existe ? d : null;
}

/** Lo que la agenda necesita saber de una sede. atiende_domingo llega como boolean o como 0/1 (TINYINT de MySQL). */
export interface SedeAgenda {
  nombre?: string;
  atiende_domingo?: boolean | number;
  hora_apertura?: string;
  hora_cierre?: string;
}

export function sedeAtiendeDomingo(sede?: SedeAgenda): boolean {
  return sede?.atiende_domingo === true || sede?.atiende_domingo === 1;
}

export function esDomingo(fecha: string): boolean {
  return parsearFecha(fecha)?.getDay() === 0;
}

/** "HH:MM" o "HH:MM:SS" (así llega TIME de MySQL) → minutos desde la medianoche. */
export function minutosDelDia(hora: string): number {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

/**
 * Una hora se ofrece si empieza desde la apertura de la sede y el servicio termina a más tardar al cierre
 * (verificarAgenda en reserva.service.js). Sin horario de sede conocido no se descarta nada.
 */
export function horaDentroDeHorario(hora: string, sede?: SedeAgenda, duracionMin: number = 0): boolean {
  if (!sede?.hora_apertura || !sede?.hora_cierre) return true;
  const inicio = minutosDelDia(hora);
  return inicio >= minutosDelDia(sede.hora_apertura) && inicio + duracionMin <= minutosDelDia(sede.hora_cierre);
}

/** Inicio de la cita como Date en hora local, o null si la fecha no existe. */
export function inicioDeCita(fecha: string, hora: string): Date | null {
  const dia = parsearFecha(fecha);
  if (!dia) return null;
  const minutos = minutosDelDia(hora);
  return new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), Math.floor(minutos / 60), minutos % 60);
}

/** El backend rechaza una cita cuyo inicio es igual o anterior a ahora ("fecha u hora pasada"). */
export function horaYaPaso(fecha: string, hora: string, ahora: Date = new Date()): boolean {
  const inicio = inicioDeCita(fecha, hora);
  return inicio !== null && inicio.getTime() <= ahora.getTime();
}

/** Anticipación máxima de una cita (DIAS_MAXIMOS_ANTICIPACION en reserva.service.js). */
export const DIAS_MAXIMOS_ANTICIPACION = 30;

/** Última fecha que se puede reservar: hoy + 30 días. El backend acepta hasta las 23:59 de ese día. */
export function fechaMaxima(hoy: Date = new Date(), dias: number = DIAS_MAXIMOS_ANTICIPACION): string {
  return fechaLocalISO(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dias));
}

/**
 * La fecha de la cita debe existir, no ser anterior a hoy ni pasar de 30 días (los atributos min y max del input
 * no frenan lo escrito a mano) y no caer en domingo si la sede no lo atiende. Sin sede conocida no se bloquea el domingo.
 */
export function validarFecha(fecha: string, hoy: Date = new Date(), sede?: SedeAgenda): string | null {
  if (!parsearFecha(fecha)) return 'Elige una fecha válida';
  if (fecha < fechaLocalISO(hoy)) return 'La fecha no puede ser anterior a hoy';
  if (fecha > fechaMaxima(hoy)) {
    return `La cita se puede agendar con máximo ${DIAS_MAXIMOS_ANTICIPACION} días de anticipación`;
  }
  if (sede && esDomingo(fecha) && !sedeAtiendeDomingo(sede)) {
    return `La sede ${sede.nombre ?? 'elegida'} no atiende los domingos`;
  }
  return null;
}
