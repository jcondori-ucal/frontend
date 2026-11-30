// Mensaje legible a partir de una respuesta de error del backend.
// Contrato del backend: { estado, tipo, mensaje, errores?: [{ campo, mensaje }] }.

interface ErrorDeCampo {
  campo?: string;
  mensaje?: string;
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null;

/** En un 400 de validación muestra cada problema; si no, el mensaje general. Nunca "[object Object]". */
export function mensajeDeError(datos: unknown): string {
  if (!esObjeto(datos)) return 'Error en la petición';
  const errores = Array.isArray(datos.errores) ? (datos.errores as unknown[]) : [];
  const detalles = errores
    .map((e) => (typeof e === 'string' ? e : esObjeto(e) ? (e as ErrorDeCampo).mensaje : undefined))
    .filter((m): m is string => typeof m === 'string' && m.length > 0);
  if (detalles.length) return detalles.join(' · ');
  return typeof datos.mensaje === 'string' && datos.mensaje ? datos.mensaje : 'Error en la petición';
}
