// Consulta pública de citas (POST /api/publico/reservas/consulta): tipos y presentación. Funciones puras.
import { parsearFecha } from './agenda';
import type { Idioma } from './i18n';

/** Una cita vigente del auto: sin datos del cliente (el backend nunca los devuelve). */
export interface CitaPublica {
  id: number;
  estado: 'pendiente' | 'confirmada';
  fecha: string;
  hora: string;
  sede: string;
  servicio: string;
  placa: string;
}

export interface ConsultaCitas {
  citas: CitaPublica[];
}

/** "2026-12-03" → "jueves, 3 de diciembre de 2026" (o en inglés). Si la fecha no existe se devuelve tal cual. */
export function fechaDeCita(fecha: string, idioma: Idioma = 'es'): string {
  const dia = parsearFecha(fecha);
  if (!dia) return fecha;
  return new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-PE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(dia);
}
