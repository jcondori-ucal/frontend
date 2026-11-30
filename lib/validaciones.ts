// Reglas de formato que deben coincidir con el backend (kodo-motors-backend).
// Funciones puras: cada validador devuelve el mensaje de error, o null si el valor es válido.

/** Placa peruana: tres caracteres (empieza con letra), guion y tres dígitos. Ej.: ABC-123, A1B-234 (vehiculo.model.js). */
export const FORMATO_PLACA = /^[A-Z][A-Z0-9]{2}-\d{3}$/;

export function validarPlaca(placa: string): string | null {
  const limpia = placa.trim().toUpperCase();
  if (!limpia) return 'La placa es obligatoria';
  if (!FORMATO_PLACA.test(limpia)) return 'La placa debe tener el formato ABC-123';
  return null;
}

/** Límites de vehiculo.model.js. */
export const ANIO_MINIMO = 1990;
export const KILOMETRAJE_MAXIMO = 2000000;

/** El año máximo se calcula en cada uso: un modelo del año siguiente ya puede estar en circulación. */
export function anioMaximo(hoy: Date = new Date()): number {
  return hoy.getFullYear() + 1;
}

export function validarAnio(anio: number | '', hoy: Date = new Date()): string | null {
  if (anio === '') return 'El año es obligatorio';
  const maximo = anioMaximo(hoy);
  if (!Number.isInteger(anio) || anio < ANIO_MINIMO || anio > maximo) {
    return `El año debe ser un entero entre ${ANIO_MINIMO} y ${maximo}`;
  }
  return null;
}

export function validarKilometraje(km: number | ''): string | null {
  if (km === '') return 'El kilometraje es obligatorio';
  if (!Number.isInteger(km) || km < 0 || km > KILOMETRAJE_MAXIMO) {
    return `El kilometraje debe ser un entero de 0 a ${KILOMETRAJE_MAXIMO}`;
  }
  return null;
}

/** Nombre: empieza con letra y admite letras, espacios y . ' - (clientes.validators.js). Se arma con RegExp porque tsconfig no fija target (ES5 por defecto) y un literal con \p{L} no compilaría. */
export const FORMATO_NOMBRE = new RegExp("^\\p{L}[\\p{L} .'’-]*$", 'u');

/** Celular peruano: 9 dígitos que empiezan en 9. Es el canal de WhatsApp del taller. */
export const FORMATO_CELULAR = /^9\d{8}$/;

/** El backend recorta el nombre y junta los espacios repetidos: se compara y se envía igual. */
export function limpiarNombre(nombre: string): string {
  return nombre.trim().replace(/\s+/g, ' ');
}

export function validarNombre(nombre: string): string | null {
  const limpio = limpiarNombre(nombre);
  if (!limpio) return 'El nombre es obligatorio';
  if (limpio.length < 2 || limpio.length > 100) return 'El nombre debe tener entre 2 y 100 caracteres';
  if (!FORMATO_NOMBRE.test(limpio)) return "El nombre solo admite letras, espacios y . ' -";
  return null;
}

export function validarCelular(telefono: string): string | null {
  if (!telefono) return 'El celular es obligatorio';
  if (!FORMATO_CELULAR.test(telefono)) return 'El celular debe tener 9 dígitos y empezar en 9';
  return null;
}

/** Email opcional: si se escribe, debe tener forma de correo (el backend también lo revisa). */
export function validarEmail(email: string): string | null {
  const limpio = email.trim();
  if (!limpio) return null;
  if (limpio.length > 120) return 'El email admite hasta 120 caracteres';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) return 'El email no tiene un formato válido';
  return null;
}
