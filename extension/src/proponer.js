// Arma la versión general del texto: la que sí puede salir.
//   Lo directo (RUT, correo, teléfono, nombre, dirección, documento, tarjeta) se cambia por una ficha; el original se guarda cifrado en el equipo.
//   Las pistas que achican el grupo (edad, comuna, "único") se generalizan. El oficio y la salud se quedan:
//   sin ellos la respuesta de la IA no serviría.
import { REGIONES, regionDe } from './detectar.js';

export const PATRON_FICHA = /\[(?:RUT|CORREO|TELEFONO|NOMBRE|DIRECCION|DOCUMENTO|TARJETA)_[0-9a-f]{3}\]/g;

const azar = () => Array.from(crypto.getRandomValues(new Uint8Array(2)), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 3);

// nuevoId se puede pasar en las pruebas para que las fichas salgan siempre iguales.
export function proponer(texto, hallazgos, nuevoId = azar) {
  const fichas = {};
  const yaVistos = new Map();
  let salida = texto;
  // De atrás hacia adelante, para que las posiciones de los que faltan no se muevan.
  for (const h of [...hallazgos].sort((a, b) => b.inicio - a.inicio)) {
    let nuevo = null;
    if (h.clase === 'directo') {
      // El mismo dato repetido lleva la misma ficha.
      nuevo = yaVistos.get(`${h.tipo}:${h.texto}`);
      if (!nuevo) {
        nuevo = `[${h.tipo.toUpperCase()}_${nuevoId()}]`;
        yaVistos.set(`${h.tipo}:${h.texto}`, nuevo);
        fichas[nuevo] = h.texto;
      }
    } else if (h.tipo === 'edad') {
      const decena = Math.floor(h.edad / 10) * 10;
      nuevo = h.edad < 10 ? 'menos de 10 años' : `entre ${decena} y ${decena + 9} años`;
    } else if (h.tipo === 'comuna') {
      nuevo = `una comuna de la región ${REGIONES[regionDe(h.codigo)] ?? 'del país'}`;
    } else if (h.tipo === 'fecha') {
      // De una fecha completa queda solo el año.
      const anio = /(?:19|20)\d{2}/.exec(h.texto);
      nuevo = anio ? `año ${anio[0]}` : 'una fecha';
    } else if (h.tipo === 'unico') {
      nuevo = '';
    }
    if (nuevo !== null) salida = salida.slice(0, h.inicio) + nuevo + salida.slice(h.fin);
  }
  return { texto: salida.replace(/ {2,}/g, ' '), fichas };
}
