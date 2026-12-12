// El candado: AES-256-GCM con la Web Crypto del navegador. La llave se crea en este equipo y no se puede sacar de él
// (extractable: false): ni la extensión puede leer sus bytes, solo pedirle al navegador que cierre o abra con ella.

export const crearLlave = () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

export async function cifrar(llave, texto) {
  // El iv es un número que no se repite: uno nuevo al azar por cada cosa que se cierra.
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const datos = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, new TextEncoder().encode(texto));
  return { iv, datos };
}

export async function descifrar(llave, { iv, datos }) {
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, llave, datos));
}
