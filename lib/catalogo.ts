// La API responde el catálogo en camelCase (precioUsd); las pantallas usan precio_usd.
// Se normaliza aquí, en un solo lugar, para no mostrar "NaN" si cambia el formato.
import type { CatalogoItem } from '../types';

export function normalizarCatalogo(crudo: Record<string, unknown>): CatalogoItem {
  const precio = crudo.precio_usd ?? crudo.precioUsd;
  return { ...(crudo as unknown as CatalogoItem), precio_usd: Number(precio ?? 0) };
}

export const normalizarListaCatalogo = (datos: unknown): CatalogoItem[] =>
  Array.isArray(datos) ? datos.map((d) => normalizarCatalogo(d as Record<string, unknown>)) : [];
