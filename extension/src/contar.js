// Cuenta a cuántas personas apunta un grupo de pistas, con datos públicos (proyecciones del INE y Censo 2024).
// Es una cuenta, no la opinión de una IA: se puede revisar a mano y funciona sin internet.
// Siempre se muestra en rangos ("menos de 20"), nunca una cifra exacta: la cuenta es una estimación.
import { regionDe, SENSIBLES } from './detectar.js';

const sumar = (lista, desde = 0, hasta = lista.length - 1) => {
  let s = 0;
  for (let i = Math.max(0, desde); i <= Math.min(hasta, lista.length - 1); i++) s += lista[i];
  return s;
};

export function rango(n) {
  if (n === null) return 'no se puede contar';
  if (n < 2) return 'probablemente una sola persona';
  for (const tope of [5, 10, 20, 50, 100]) if (n < tope) return `menos de ${tope} personas`;
  if (n < 1000) return 'cientos de personas';
  return 'miles de personas';
}

// Junta las pistas de un texto en un solo perfil: { comuna, edad, sexo, rama, sensible, unico }.
export function perfilDe(hallazgos) {
  const p = { comunas: null, nombreLugar: '', edadMin: null, edadMax: null, sexo: null, rama: null, sensible: false, sensibles: 0, rol: false, unico: false, nacimiento: false, tipos: [] };
  for (const h of hallazgos) {
    if (h.clase !== 'pista') continue;
    if (!p.tipos.includes(h.tipo)) { p.tipos.push(h.tipo); if (SENSIBLES.includes(h.tipo)) p.sensibles++; }
    if (h.tipo === 'comuna' && !p.comunas) { p.comunas = [h.codigo]; p.nombreLugar = h.nombre; }
    if (h.tipo === 'edad' && p.edadMin === null) { p.edadMin = h.edad; p.edadMax = h.edad; }
    if (h.tipo === 'fecha' && h.edad !== undefined) { p.nacimiento = true; if (p.edadMin === null) { p.edadMin = h.edad; p.edadMax = h.edad; } }
    if (h.tipo === 'oficio' && p.rama === null) { p.rama = h.rama; p.sexo ??= h.sexo ?? null; }
    if (h.tipo === 'sexo') p.sexo ??= h.sexo;
    if (SENSIBLES.includes(h.tipo)) p.sensible = true;
    if (h.tipo === 'unico') p.unico = true;
    if (h.tipo === 'rol') p.rol = true;
  }
  return p;
}

// El mismo perfil después de generalizar: la edad pasa a su decena y la comuna a su región entera.
export function perfilGeneral(perfil, datos) {
  const g = { ...perfil, unico: false, nacimiento: false };
  if (perfil.edadMin !== null) { g.edadMin = Math.floor(perfil.edadMin / 10) * 10; g.edadMax = g.edadMin + 9; }
  if (perfil.comunas) {
    const region = regionDe(perfil.comunas[0]);
    g.comunas = Object.keys(datos.c).filter((c) => regionDe(c) === region);
  }
  return g;
}

// Devuelve cuántas personas calzan con el perfil, o null si no hay un lugar desde donde contar.
export function contar(perfil, datos) {
  if (!perfil.comunas) return null;
  let total = 0;
  for (const codigo of perfil.comunas) {
    const c = datos.c[codigo];
    if (!c) continue;
    const sexos = perfil.sexo ? [perfil.sexo] : ['h', 'm'];
    for (const sexo of sexos) {
      // La lista de edades llega hasta 80, y ese último casillero junta a todos los mayores.
      let n = perfil.edadMin === null ? sumar(c[sexo]) : sumar(c[sexo], Math.min(perfil.edadMin, 80), Math.min(perfil.edadMax, 80));
      if (perfil.rama !== null) {
        // De quienes trabajan en la comuna, qué parte lo hace en esa rama. Columna 0: hombres, 1: mujeres.
        const col = sexo === 'h' ? 0 : 1;
        const ocupados = c.ra.reduce((s, r) => s + r[col], 0);
        n = ocupados ? (n * c.ra[perfil.rama][col]) / ocupados : 0;
      }
      total += n;
    }
  }
  // Con la fecha de nacimiento completa quedan los que nacieron ese mismo día: uno de cada 365.
  if (perfil.nacimiento) total /= 365;
  // Un cargo, parentesco o hecho único dentro de una comuna deja a un puñado de personas, diga lo que diga la cuenta.
  if (perfil.rol && perfil.comunas.length === 1) total = Math.min(total, 4);
  return total;
}

// Qué tan delicado es enviar esto. No se le pone nota a la persona: se mira el texto.
export function nivel(personas, perfil, hayDirectos) {
  if (hayDirectos) return 'alto';
  if (personas !== null) {
    if (personas < 20 || (perfil.sensible && personas < 100)) return 'alto';
    if (personas < 1000) return 'medio';
    return 'bajo';
  }
  // Sin comuna no se puede contar. Se suman puntos por lo que achica el grupo: un cargo único pesa 2; el oficio, la
  // palabra "único" y cada clase de dato sensible, 1; la edad, medio. El sexo no suma: deja a la mitad del país.
  // Con 3 puntos, y siempre que haya algo delicado o un cargo único, se avisa. "Tengo 45 años y diabetes" no llega.
  const puntos = (perfil.rol ? 2 : 0) + (perfil.rama !== null ? 1 : 0) + (perfil.unico ? 1 : 0) + perfil.sensibles + (perfil.nacimiento ? 1.5 : perfil.edadMin !== null ? 0.5 : 0);
  if (puntos >= 3 && (perfil.sensible || perfil.rol)) return 'medio';
  return 'bajo';
}
