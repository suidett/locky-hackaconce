// La ventana chica del ícono: prender o apagar, y un resumen.
import { estaActivo, leerBitacora, ponerActivo } from './src/boveda.js';

const casilla = document.getElementById('activo');
const estado = document.getElementById('estado');
const pintar = (si) => { casilla.checked = si; estado.textContent = si ? 'Encendido' : 'Apagado'; };

pintar(await estaActivo());
casilla.addEventListener('change', async () => { await ponerActivo(casilla.checked); pintar(casilla.checked); });

const bitacora = await leerBitacora();
const cuantos = (accion) => bitacora.filter((b) => b.accion === accion).length;
document.getElementById('generales').textContent = cuantos('general');
document.getElementById('iguales').textContent = cuantos('igual');
document.getElementById('avisos').textContent = bitacora.filter((b) => b.accion !== 'paso').length;

// ---------- Leer la política de privacidad de la página abierta ----------
// Solo cuando la persona aprieta el botón: Locky no mira las páginas por su cuenta. El texto se lee y se resume
// aquí mismo, con reglas; no sale del navegador.
import { guardarClave, guardarPolitica, leerClave } from './src/boveda.js';
import { ErrorDeClaude, resumirConClaude } from './src/claude.js';
import { ES_ENLACE_DE_POLITICA, leerPolitica } from './src/politica.js';
import { plano } from './src/detectar.js';

const boton = document.getElementById('leer');
let soloReglas = false;
const caja = document.getElementById('politica');
const crear = (etiqueta, texto, clase) => { const el = document.createElement(etiqueta); if (texto !== undefined) el.textContent = texto; if (clase) el.className = clase; return el; };
const RESPUESTAS = { si: 'Sí', no: 'No', nodice: 'No lo encontré' };
const NOTAS = { verde: 'Pocas alertas', amarillo: 'Con cuidado', rojo: 'Muchas alertas' };

function pintarPolitica(sitio, r, aviso = '') {
  const titulo = crear('h2', sitio);
  titulo.append(crear('span', NOTAS[r.nota], `nota ${r.nota}`));
  caja.replaceChildren(titulo);
  if (r.resumen) caja.append(crear('p', r.resumen));
  for (const p of r.puntos) {
    const punto = crear('div', undefined, 'punto');
    punto.append(crear('b', p.titulo), crear('span', RESPUESTAS[p.respuesta], `resp ${p.tono}`));
    if (p.explicacion) punto.append(crear('i', p.explicacion));
    if (p.cita) punto.append(crear('q', p.cita));
    else if (p.citaSinRespaldo) punto.append(crear('p', 'Claude dio una cita que no está en la página: la saqué.', 'chico'));
    caja.append(punto);
  }
  caja.append(crear('p', r.recomendacion, 'consejo'));
  if (r.contacto) caja.append(crear('p', `Para pedir tus datos o que los eliminen: ${r.contacto}`, 'chico'));
  caja.append(crear('p', r.fuente === 'claude'
    ? `Resumen hecho por Claude (${r.modelo}). A Anthropic se le envió solo el texto de esta página. Cada cita se comprobó contra la página. No es una opinión legal.`
    : `${aviso ? `${aviso} ` : ''}Lectura por palabras clave, hecha en tu navegador. No es una opinión legal: lee la cita.`, 'chico'));
}

// La clave de Anthropic: la pone la persona y queda en este equipo.
const campoClave = document.getElementById('clave');
const estadoClave = document.getElementById('estado-clave');
const pintarClave = async () => { estadoClave.textContent = (await leerClave()) ? 'Hay una clave guardada en este equipo.' : 'Sin clave: se resume con reglas.'; };
await pintarClave();
document.getElementById('guardar-clave').addEventListener('click', async () => { if (campoClave.value.trim()) { await guardarClave(campoClave.value.trim()); campoClave.value = ''; await pintarClave(); } });
document.getElementById('quitar-clave').addEventListener('click', async () => { await guardarClave(''); await pintarClave(); });

boton.addEventListener('click', async () => {
  // La bandera vale para un solo clic (el que hace Locky al abrir): los de la persona pueden usar Claude.
  const conReglas = soloReglas;
  soloReglas = false;
  boton.disabled = true;
  caja.replaceChildren(crear('p', 'Leyendo…'));
  try {
    const [pestana] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: pestana.id },
      func: () => ({
        sitio: location.hostname,
        texto: document.body.innerText.slice(0, 600000),
        enlaces: [...document.querySelectorAll('a[href]')].map((a) => ({ texto: a.innerText.trim().slice(0, 80), url: a.href })).filter((a) => a.texto && a.url.startsWith('http')).slice(-400),
      }),
    });
    // Con clave, resume Claude. Si falla, o si no hay clave, resumen las reglas y se dice por qué.
    let r = leerPolitica(result.texto);
    let aviso = '';
    // Cuando Locky lee por su cuenta (al abrir la ventana) usa solo reglas: Claude cuesta plata y envía texto.
    const clave = conReglas ? '' : await leerClave();
    // Claude solo recibe texto si la página es una política (según las reglas, su dirección o su título):
    // el texto de un correo, un banco o una ficha médica no sale del equipo aunque haya clave guardada.
    const { parecePolitica: parece } = await import('./src/flujo.js');
    if (clave && (r.esPolitica || parece({ url: pestana.url ?? '', titulo: pestana.title ?? '' }))) {
      caja.replaceChildren(crear('p', 'Resumiendo con Claude… puede tardar hasta un minuto.'));
      try { r = await resumirConClaude(result.texto, clave); } catch (e) { aviso = `Claude no respondió (${e instanceof ErrorDeClaude ? e.message : 'no hubo conexión'}), así que resumí con reglas.`; }
    }
    if (r.esPolitica) {
      pintarPolitica(result.sitio, r, aviso);
      await guardarPolitica(result.sitio, { fecha: new Date().toISOString(), nota: r.nota, fuente: r.fuente ?? 'reglas', puntos: r.puntos.map(({ clave, titulo, respuesta, tono }) => ({ clave, titulo, respuesta, tono })), contacto: r.contacto, recomendacion: r.recomendacion });
      if (conReglas && await leerClave()) caja.append(crear('p', 'La leí con reglas, sin enviar nada. Con el botón de arriba la resume Claude.', 'chico'));
      pintarSitio();
    } else {
      // No es una política: se busca el enlace a ella y se ofrece abrirlo.
      const enlace = result.enlaces.reverse().find((a) => ES_ENLACE_DE_POLITICA.test(plano(a.texto)));
      caja.replaceChildren(crear('p', enlace ? 'Esta página no es una política de privacidad, pero encontré el enlace:' : 'Esta página no parece una política de privacidad y no encontré un enlace a ella.'));
      if (enlace) {
        const a = crear('a', `Abrir «${enlace.texto}»`);
        a.href = enlace.url; a.target = '_blank';
        caja.append(a, crear('p', 'Ábrela y vuelve a apretar el botón.', 'chico'));
      }
    }
  } catch {
    caja.replaceChildren(crear('p', 'No pude leer esta página. Las páginas del propio navegador no se pueden leer.'));
  }
  boton.disabled = false;
});

// ---------- Ver quién te sigue en la página abierta ----------
// Igual que la política: solo cuando la persona aprieta el botón, y sin enviar nada. De las cookies se mira el nombre.
import { guardarRastreo, leerPoliticas } from './src/boveda.js';
import { cruzar, dominioBase, mirarRastreo, recogerEnLaPagina } from './src/rastreo.js';

const cajaRastreo = document.getElementById('rastreo');
const PARA = { publicidad: 'publicidad', medicion: 'medir lo que haces' };

document.getElementById('seguir').addEventListener('click', async (evento) => {
  const elBoton = evento.currentTarget;
  if (elBoton.disabled) return;
  elBoton.disabled = true;
  cajaRastreo.replaceChildren(crear('p', 'Mirando…'));
  try {
    const [pestana] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: pestana.id }, func: recogerEnLaPagina });
    // El navegador conoce también las cookies que la página no puede leer. Si no deja verlas, se usan las de la página.
    let cookies = result.cookies;
    try { cookies = [...new Set([...cookies, ...(await chrome.cookies.getAll({ url: result.url })).map((c) => c.name)])]; } catch { /* quedan las de la página */ }
    const r = mirarRastreo({ sitio: result.sitio, cookies, recursos: result.recursos });
    const politicas = await leerPoliticas();
    const sitioPolitica = Object.keys(politicas).find((s) => dominioBase(s) === dominioBase(r.sitio));
    const avisos = cruzar(r, sitioPolitica ? politicas[sitioPolitica] : null);

    cajaRastreo.replaceChildren(crear('h2', r.sitio));
    cajaRastreo.append(crear('p', `${r.cookies} cookies en este sitio, ${r.deRastreo.length} de rastreo conocido. Llama a ${r.empresas.length} empresas que rastrean y a ${r.otros.length} sitios ajenos más.`));
    for (const e of r.empresas) {
      const fila = crear('div', undefined, 'empresa');
      const cookiesDeElla = r.deRastreo.filter((c) => c.empresa === e.empresa).map((c) => c.nombre);
      fila.append(crear('b', e.empresa), crear('span', ` · ${e.para.map((p) => PARA[p]).join(' y ')}${cookiesDeElla.length ? ` · cookies: ${cookiesDeElla.slice(0, 4).join(', ')}` : ''}`));
      cajaRastreo.append(fila);
    }
    for (const aviso of avisos) cajaRastreo.append(crear('p', aviso, /calza|No vi/.test(aviso) ? 'cruce bien' : 'cruce'));
    cajaRastreo.append(crear('p', 'Comparado con una lista corta de rastreadores conocidos. Si tu navegador ya bloquea rastreadores, aquí se ven menos.', 'chico'));
    await guardarRastreo(r.sitio, { fecha: new Date().toISOString(), cookies: r.cookies, deRastreo: r.deRastreo.length, empresas: r.empresas.map((e) => ({ empresa: e.empresa, para: e.para })), otros: r.otros.length, avisos });
    pintarSitio();
  } catch {
    cajaRastreo.replaceChildren(crear('p', 'No pude mirar esta página. Las páginas del propio navegador no se pueden leer.'));
  }
  elBoton.disabled = false;
});

// ---------- Lo que pasa solo al abrir la ventana ----------
// Abrir la ventana ya es pedirle algo a Locky: muestra de una lo que sabe del sitio abierto, mira quién te sigue y, si
// la página parece una política, la lee con reglas. Nada de esto sale del navegador. Los botones quedan para repetir.
// Todo lo de aquí se crea desde este archivo: #nivel, #sitio y #por-revisar (el diseño los viste en ventana.html).
import { agregarAlRegistro, leerCallados, leerNivel, leerPendientes, leerRastreos, leerRegistro, leerSolicitudes, ponerCallado, ponerNivel, ponerPendiente } from './src/boveda.js';
import { loQueSe, nivelValido, parecePolitica } from './src/flujo.js';
import { venceEl } from './src/registro.js';
import { leerPlan } from './src/boveda.js';
import { planVigente } from './src/plan.js';

const NOMBRES = { rut: 'RUT', correo: 'correo', telefono: 'teléfono', nombre: 'nombre', fecha: 'fecha de nacimiento', direccion: 'dirección', tarjeta: 'tarjeta', cuenta: 'cuenta con contraseña', consentimiento: 'aceptaste sus condiciones', 'a mano': 'agregada a mano' };
const refrescarGlobo = () => chrome.runtime.sendMessage({ tipo: 'formulario-globo' }).catch(() => undefined);

// El nivel: cuánto hace Locky por su cuenta con los formularios. El aviso antes de enviar a un chatbot no cambia.
const NIVELES_TEXTO = {
  avisar: ['Solo avisar', 'Te muestro un aviso corto cuando un sitio se lleva tus datos. No anoto nada si no lo pides.'],
  preguntar: ['Preguntar', 'La primera vez en un sitio te pregunto. Si ya está en tu registro, lo anoto solo y te aviso.'],
  automatico: ['Automático', 'Anoto solo cada sitio que se lleva tus datos y te aviso corto, con un botón para deshacer.'],
};
{
  const grupo = crear('div', undefined, 'nivel');
  grupo.id = 'nivel';
  grupo.setAttribute('role', 'radiogroup');
  grupo.setAttribute('aria-label', 'Cuánto hace Locky solo');
  grupo.append(crear('strong', 'Cuánto hace Locky solo'));
  const opciones = crear('div', undefined, 'opciones');
  // Mínimo para que se lea bien mientras el diseño no lo vista.
  const ayuda = crear('p', '', 'chico');
  const elegido = nivelValido(await leerNivel());
  ayuda.textContent = NIVELES_TEXTO[elegido][1];
  for (const [valor, [rotulo, explicacion]] of Object.entries(NIVELES_TEXTO)) {
    const etiqueta = crear('label', undefined, 'opcion');
    const radio = crear('input');
    radio.type = 'radio'; radio.name = 'nivel'; radio.value = valor; radio.checked = valor === elegido;
    radio.addEventListener('change', async () => { await ponerNivel(valor); ayuda.textContent = explicacion; });
    etiqueta.append(radio, crear('span', rotulo));
    opciones.append(etiqueta);
  }
  grupo.append(opciones, ayuda);
  document.getElementById('con-claude').before(grupo);
}

// Formularios que quedaron sin respuesta (la tarjeta se fue sola): se resuelven aquí, de cualquier sitio.
const cajaRevisar = crear('div');
cajaRevisar.id = 'por-revisar';
const cajaSitio = crear('div');
cajaSitio.id = 'sitio';
cajaSitio.setAttribute('role', 'status');
(boton.closest('.acciones') ?? boton).before(cajaRevisar, cajaSitio);

async function pintarRevisar() {
  const pendientes = Object.entries(await leerPendientes()).filter(([, p]) => !p.agregado && Date.now() - p.fecha < 24 * 60 * 60 * 1000);
  cajaRevisar.replaceChildren();
  if (!pendientes.length) return;
  cajaRevisar.append(crear('h2', pendientes.length === 1 ? 'Un formulario por revisar' : `${pendientes.length} formularios por revisar`));
  for (const [sitio, p] of pendientes) {
    const fila = crear('div', undefined, 'pendiente');
    fila.append(crear('b', sitio), crear('span', ` se llevó: ${p.clases.map((c) => NOMBRES[c] ?? c).join(', ')}`));
    const par = crear('div', undefined, 'par');
    const si = crear('button', 'Anotar', 'fuerte');
    si.addEventListener('click', async () => { await agregarAlRegistro(sitio, p.clases, p.fecha); await ponerPendiente(sitio, null); await refrescarGlobo(); pintarRevisar(); pintarSitio(); });
    const no = crear('button', 'Descartar');
    no.addEventListener('click', async () => { await ponerPendiente(sitio, null); await refrescarGlobo(); pintarRevisar(); });
    par.append(si, no);
    fila.append(par);
    cajaRevisar.append(fila);
  }
}

let pestanaAbierta = null;
async function pintarSitio() {
  let host = '';
  try { host = new URL(pestanaAbierta?.url).hostname; } catch { /* página del navegador */ }
  if (!host || !/^https?:/.test(pestanaAbierta.url)) { cajaSitio.replaceChildren(); return; }
  const sitio = dominioBase(host);
  const [registro, politicas, rastreos, solicitudes, callados] = await Promise.all([leerRegistro(), leerPoliticas(), leerRastreos(), leerSolicitudes(), leerCallados()]);
  const de = (cosas) => Object.entries(cosas).find(([s]) => dominioBase(s) === sitio)?.[1] ?? null;
  const frases = loQueSe({ registro: registro[sitio] ?? null, politica: de(politicas), rastreo: de(rastreos), solicitud: planVigente(await leerPlan()) ? solicitudes[sitio] ?? null : null, callado: Boolean(callados[sitio]), nombres: NOMBRES, vence: venceEl });
  cajaSitio.replaceChildren(crear('h2', `Lo que sé de ${sitio}`));
  for (const f of frases) cajaSitio.append(crear('p', f.texto, `dato ${f.clave}${f.tono ? ` ${f.tono}` : ''}`));
  if (callados[sitio]) {
    const volver = crear('button', 'Volver a preguntar en este sitio', 'suave');
    volver.addEventListener('click', async () => { await ponerCallado(sitio, false); pintarSitio(); });
    cajaSitio.append(volver);
  }
}

await refrescarGlobo();
await pintarRevisar();
try {
  [pestanaAbierta] = await chrome.tabs.query({ active: true, currentWindow: true });
  await pintarSitio();
  if (casilla.checked && /^https?:/.test(pestanaAbierta?.url ?? '')) {
    document.getElementById('seguir').click();
    if (parecePolitica({ url: pestanaAbierta.url, titulo: pestanaAbierta.title ?? '' })) {
      soloReglas = true;
      boton.click();
    }
  }
} catch { /* sin pestaña que mirar */ }
