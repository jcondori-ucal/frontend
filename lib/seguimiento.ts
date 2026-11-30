// Presentación del seguimiento público por placa (GET /api/ordenes/placa/:placa). Funciones puras.

/** Qué significa cada etapa para el cliente, en una línea. */
const TEXTO_ETAPA: Record<string, string> = {
  recibido: 'Tu auto ya está en el taller y fue registrado.',
  diagnostico: 'Un técnico está revisando tu auto.',
  en_proceso: 'Estamos trabajando en tu auto.',
  listo: '¡Tu auto está listo! Puedes pasar a recogerlo.',
  entregado: 'Tu auto ya fue entregado. ¡Gracias por confiar en Kodo!',
};

export function textoEtapa(estado: string): string {
  return TEXTO_ETAPA[estado] ?? 'Consulta con el taller el estado de tu auto.';
}

/** Fecha y hora legibles en Perú; si el valor no es una fecha, se muestra tal cual. */
export function formatearFechaHora(valor: string | null | undefined): string {
  if (!valor) return '—';
  const fecha = new Date(valor.includes('T') ? valor : valor.replace(' ', 'T'));
  if (Number.isNaN(fecha.getTime())) return valor;
  return fecha.toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' });
}
