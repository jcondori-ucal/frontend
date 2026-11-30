// Textos traducibles del portal, centralizados por idioma (español e inglés).
// Los textos nuevos se agregan aquí y no dentro de los componentes. Pendiente: selector de idioma en la interfaz
// y mover aquí el resto de textos; mientras no exista el selector, el idioma sale de localStorage o es español.
import { useEffect, useState } from 'react';

export type Idioma = 'es' | 'en';
export const IDIOMA_POR_DEFECTO: Idioma = 'es';
export const CLAVE_IDIOMA = 'kodo.idioma';

const TEXTOS = {
  es: {
    celularPlaceholder: 'Celular (opcional)',
    celularAyuda: 'Escribe también el celular de tu reserva para ver tus citas.',
    citasTitulo: 'Mis citas',
    citasVacio: 'No encontramos citas vigentes con esa placa y ese celular. Revisa que sean los de tu reserva.',
    citasError: 'No se pudieron consultar tus citas. Intenta en unos minutos.',
    estadoPendiente: 'Pendiente de confirmar',
    estadoConfirmada: 'Confirmada',
    citaSede: 'Sede',
    citaServicio: 'Servicio',
    citaHora: 'Hora',
  },
  en: {
    celularPlaceholder: 'Mobile number (optional)',
    celularAyuda: 'Also enter the mobile number you booked with to see your appointments.',
    citasTitulo: 'My appointments',
    citasVacio: 'We found no upcoming appointments for that plate and mobile number. Check that they match your booking.',
    citasError: 'Your appointments could not be loaded. Please try again in a few minutes.',
    estadoPendiente: 'Pending confirmation',
    estadoConfirmada: 'Confirmed',
    citaSede: 'Branch',
    citaServicio: 'Service',
    citaHora: 'Time',
  },
} as const;

export type ClaveTexto = keyof (typeof TEXTOS)['es'];

/** Todas las claves de un idioma (las pruebas comprueban que español e inglés tengan las mismas). */
export const clavesDe = (idioma: Idioma): string[] => Object.keys(TEXTOS[idioma]);

export function texto(clave: ClaveTexto, idioma: Idioma = IDIOMA_POR_DEFECTO): string {
  return TEXTOS[idioma][clave] ?? TEXTOS[IDIOMA_POR_DEFECTO][clave];
}

export function leerIdioma(): Idioma {
  try {
    const guardado = window.localStorage.getItem(CLAVE_IDIOMA);
    return guardado === 'en' || guardado === 'es' ? guardado : IDIOMA_POR_DEFECTO;
  } catch {
    return IDIOMA_POR_DEFECTO;
  }
}

/** Idioma actual del usuario. Se lee tras montar el componente para no desajustar el HTML del servidor. */
export function useIdioma(): Idioma {
  const [idioma, setIdioma] = useState<Idioma>(IDIOMA_POR_DEFECTO);
  useEffect(() => setIdioma(leerIdioma()), []);
  return idioma;
}
