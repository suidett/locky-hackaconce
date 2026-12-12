// Lo que Locky guarda en este equipo (IndexedDB del navegador). Nada de esto viaja a ningún servidor.
//   cosas:    la llave del candado, los ajustes y lo leído en las políticas de privacidad de cada sitio.
//   fichas:   el dato original de cada ficha ([RUT_a3f] → el RUT), cifrado.
//   bitacora: qué clase de dato iba a qué sitio y qué se hizo. Nunca el valor ni el texto del mensaje.
import { cifrar, crearLlave, descifrar } from './cifrado.js';

let base = null;
const abrir = () => base ?? (base = new Promise((ok, mal) => {
  const pedido = indexedDB.open('locky', 1);
  pedido.onupgradeneeded = () => {
    pedido.result.createObjectStore('cosas');
    pedido.result.createObjectStore('fichas');
    pedido.result.createObjectStore('bitacora', { autoIncrement: true });
  };
  pedido.onsuccess = () => ok(pedido.result);
  pedido.onerror = () => mal(pedido.error);
}));

// Una operación sobre un almacén: hacer(almacen) devuelve el pedido de IndexedDB cuyo resultado interesa.
async function con(nombre, modo, hacer) {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const t = db.transaction(nombre, modo);
    const pedido = hacer(t.objectStore(nombre));
    t.oncomplete = () => ok(pedido?.result);
    t.onerror = () => mal(t.error);
  });
}

async function llave() {
  let k = await con('cosas', 'readonly', (a) => a.get('llave'));
  if (!k) {
    k = await crearLlave();
    await con('cosas', 'readwrite', (a) => a.put(k, 'llave'));
  }
  return k;
}

export const estaActivo = async () => (await con('cosas', 'readonly', (a) => a.get('activo'))) !== false;
export const ponerActivo = (si) => con('cosas', 'readwrite', (a) => a.put(Boolean(si), 'activo'));

// fichas: { '[RUT_a3f]': '12.345.678-5' }. Se guarda cada original cerrado con la llave del equipo.
export async function guardarFichas(fichas) {
  const k = await llave();
  for (const [ficha, original] of Object.entries(fichas ?? {})) {
    const cerrado = await cifrar(k, String(original));
    await con('fichas', 'readwrite', (a) => a.put(cerrado, ficha));
  }
}

// Devuelve el original de las fichas que conoce; las que no, las deja fuera.
export async function abrirFichas(nombres) {
  const k = await llave();
  const originales = {};
  for (const ficha of [...new Set(nombres)].slice(0, 200)) {
    const cerrado = await con('fichas', 'readonly', (a) => a.get(ficha));
    if (cerrado) originales[ficha] = await descifrar(k, cerrado);
  }
  return originales;
}

// Lo que Locky leyó en la política de privacidad de cada sitio: { 'ejemplo.cl': { fecha, nota, puntos, … } }.
export const leerPoliticas = async () => (await con('cosas', 'readonly', (a) => a.get('politicas'))) ?? {};
export async function guardarPolitica(sitio, resumen) {
  const todas = await leerPoliticas();
  todas[sitio] = resumen;
  await con('cosas', 'readwrite', (a) => a.put(todas, 'politicas'));
}

// Quién seguía a la persona en cada sitio la última vez que miró: { 'ejemplo.cl': { fecha, cookies, empresas, … } }.
export const leerRastreos = async () => (await con('cosas', 'readonly', (a) => a.get('rastreos'))) ?? {};
export async function guardarRastreo(sitio, rastreo) {
  const todos = await leerRastreos();
  todos[sitio] = rastreo;
  await con('cosas', 'readwrite', (a) => a.put(todos, 'rastreos'));
}

// El registro de empresas: { 'tienda.cl': { clases: ['correo','rut'], veces, desde, hasta } }. Solo clases, nunca valores.
// pendientes: formularios recién enviados que esperan el sí de la persona. solicitudes: cartas de eliminación enviadas.
const leerCosa = async (clave) => (await con('cosas', 'readonly', (a) => a.get(clave))) ?? {};
const cambiarCosa = async (clave, cambio) => {
  const todo = await leerCosa(clave);
  cambio(todo);
  await con('cosas', 'readwrite', (a) => a.put(todo, clave));
  return todo;
};
export const leerRegistro = () => leerCosa('registro');
export const agregarAlRegistro = (sitio, clases, fecha = Date.now()) => cambiarCosa('registro', (todo) => {
  const e = todo[sitio] ?? { clases: [], veces: 0, desde: fecha, hasta: fecha };
  e.clases = [...new Set([...e.clases, ...clases])];
  e.veces++;
  e.hasta = fecha;
  todo[sitio] = e;
});
export const leerPendientes = () => leerCosa('pendientes');
export const ponerPendiente = (sitio, pendiente) => cambiarCosa('pendientes', (todo) => { if (pendiente) todo[sitio] = pendiente; else delete todo[sitio]; });
// Deja la entrada de un sitio tal como estaba antes (o la quita): es el "Deshacer" de lo que Locky anotó solo.
export const ponerEnRegistro = (sitio, entrada) => cambiarCosa('registro', (todo) => { if (entrada) todo[sitio] = entrada; else delete todo[sitio]; });
// El nivel que eligió la persona ('avisar', 'preguntar' o 'automatico') y los sitios donde pidió que no se le pregunte.
export const leerNivel = async () => (await con('cosas', 'readonly', (a) => a.get('nivel'))) ?? 'preguntar';
export const ponerNivel = (nivel) => con('cosas', 'readwrite', (a) => a.put(String(nivel), 'nivel'));
export const leerCallados = () => leerCosa('callados');
// El plan de pago (hoy simulado): { comprobante, desde, hasta, … } o null. No se borra con "Borrar todo".
export const leerPlan = async () => (await con('cosas', 'readonly', (a) => a.get('plan'))) ?? null;
export const ponerPlan = (plan) => con('cosas', 'readwrite', (a) => (plan ? a.put(plan, 'plan') : a.delete('plan')));
export const ponerCallado = (sitio, si) => cambiarCosa('callados', (todo) => { if (si) todo[sitio] = true; else delete todo[sitio]; });
export const leerSolicitudes = () => leerCosa('solicitudes');
export const ponerSolicitud = (sitio, solicitud) => cambiarCosa('solicitudes', (todo) => { if (solicitud) todo[sitio] = solicitud; else delete todo[sitio]; });

// La clave de la API de Anthropic que puso la persona, si quiere el resumen hecho por Claude. Queda solo en este equipo.
export const leerClave = async () => (await con('cosas', 'readonly', (a) => a.get('claveClaude'))) ?? '';
export const guardarClave = (clave) => con('cosas', 'readwrite', (a) => (clave ? a.put(String(clave), 'claveClaude') : a.delete('claveClaude')));

export const anotar = (entrada) => con('bitacora', 'readwrite', (a) => a.add(entrada));
export const leerBitacora = () => con('bitacora', 'readonly', (a) => a.getAll());

export async function borrarTodo() {
  await con('bitacora', 'readwrite', (a) => a.clear());
  await con('fichas', 'readwrite', (a) => a.clear());
  await con('cosas', 'readwrite', (a) => a.delete('politicas'));
  for (const clave of ['rastreos', 'registro', 'pendientes', 'solicitudes', 'callados', 'claveClaude']) await con('cosas', 'readwrite', (a) => a.delete(clave));
}
