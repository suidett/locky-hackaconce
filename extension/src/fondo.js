// El trabajo de fondo de la extensión. Recibe el texto desde la pestaña, lo revisa aquí mismo y responde.
// No hay ningún fetch hacia afuera: lo único que se lee es el archivo de comunas que viene dentro de la extensión.
import { agregarAlRegistro, estaActivo, leerCallados, leerNivel, leerPendientes, leerPlan, leerPoliticas, leerRegistro, leerSolicitudes, ponerCallado, ponerEnRegistro, ponerPendiente } from './boveda.js';
import { contarAvisos, parecePolitica, queHacer, textoDelGlobo, tituloDelGlobo } from './flujo.js';
import { crearManejador } from './manejar.js';
import { dominioBase } from './rastreo.js';
import { planVigente } from './plan.js';
import { clasificar, venceEl } from './registro.js';

const manejar = crearManejador(async () => {
  const leer = async (archivo) => (await fetch(chrome.runtime.getURL(archivo))).json();
  return { ...(await leer('datos/comunas.json')), nombres: await leer('datos/nombres.json'), palabras: await leer('datos/palabras.json') };
});

// El globo del ícono: cuántas cosas esperan a la persona (plazos de eliminación vencidos y formularios sin revisar).
// Los plazos solo cuentan con Locky Plus (el seguimiento de cartas es de pago).
// No hay reloj propio (sería pedir otro permiso): se recalcula cada vez que una página o la ventana le habla al fondo.
async function globo() {
  try {
    const cuenta = (await estaActivo()) ? contarAvisos({ solicitudes: planVigente(await leerPlan()) ? await leerSolicitudes() : {}, pendientes: await leerPendientes(), vence: venceEl }) : { vencidas: 0, porRevisar: 0, total: 0 };
    await chrome.action.setBadgeText({ text: textoDelGlobo(cuenta.total) });
    await chrome.action.setBadgeBackgroundColor({ color: cuenta.vencidas ? '#dc2626' : '#18181b' });
    await chrome.action.setTitle({ title: tituloDelGlobo(cuenta) });
  } catch { /* sin ícono (pruebas) no hay globo */ }
}
chrome.runtime.onInstalled.addListener(globo);
chrome.runtime.onStartup.addListener(globo);

// Si la página abierta parece una política (por su dirección o su título) y no se ha leído, el ícono lo dice solo en
// esa pestaña. No se lee nada: leerla sigue siendo decisión de la persona, al abrir la ventana.
async function ofrecerPolitica(quien, sitio, titulo) {
  if (!quien.tab?.id || !parecePolitica({ url: quien.tab.url ?? quien.url, titulo })) return;
  if (Object.keys(await leerPoliticas()).some((s) => dominioBase(s) === sitio)) return;
  try {
    await chrome.action.setBadgeText({ tabId: quien.tab.id, text: '?' });
    await chrome.action.setBadgeBackgroundColor({ tabId: quien.tab.id, color: '#2563eb' });
    await chrome.action.setTitle({ tabId: quien.tab.id, title: 'Locky · Esta página parece una política de privacidad: abre Locky y te la resumo' });
  } catch { /* la pestaña ya no está */ }
}

// Formularios: la pestaña cuenta qué pedía el formulario que se envió (tipos y etiquetas de los campos, nunca lo
// escrito). Según el nivel que eligió la persona (src/flujo.js), Locky anota solo, pregunta o solo avisa. El sitio se
// toma de la pestaña que habla, no de lo que la página diga.
const DIEZ_MINUTOS = 10 * 60 * 1000;
const UN_DIA = 24 * 60 * 60 * 1000;
async function formularios(m, quien) {
  if (m.tipo === 'formulario-globo') return {};
  let sitio = '';
  try { sitio = dominioBase(new URL(quien.tab?.url ?? quien.url).hostname); } catch { return {}; }
  if (!sitio || !(await estaActivo())) return {};
  if (m.tipo === 'formulario') {
    const clases = clasificar(m.campos);
    const registro = await leerRegistro();
    const hacer = queHacer({ nivel: await leerNivel(), clases, enRegistro: Boolean(registro[sitio]), callado: Boolean((await leerCallados())[sitio]) });
    if (hacer === 'nada') return {};
    const fecha = Date.now();
    // Lo viejo sin responder se olvida al día.
    for (const [s, p] of Object.entries(await leerPendientes())) if (fecha - p.fecha > UN_DIA) await ponerPendiente(s, null);
    if (hacer === 'agregar') {
      // antes: cómo estaba la entrada (solo clases y fechas), para poder deshacer.
      await agregarAlRegistro(sitio, clases, fecha);
      await ponerPendiente(sitio, { clases, fecha, modo: 'agregado', agregado: true, antes: registro[sitio] ?? null });
    } else await ponerPendiente(sitio, { clases, fecha, modo: hacer });
    return { clases };
  }
  const pendiente = (await leerPendientes())[sitio];
  if (m.tipo === 'formulario-hay') {
    await ofrecerPolitica(quien, sitio, String(m.titulo ?? ''));
    // Cada tarjeta se muestra una sola vez: después queda en la ventana de Locky, no vuelve a salir en la página.
    if (!pendiente || pendiente.visto || Date.now() - pendiente.fecha > DIEZ_MINUTOS) return {};
    return { sitio, clases: pendiente.clases, modo: pendiente.modo ?? 'preguntar', empresas: Object.keys(await leerRegistro()).length };
  }
  if (m.tipo === 'formulario-visto') {
    if (pendiente) await ponerPendiente(sitio, { ...pendiente, visto: true });
    return {};
  }
  if (m.tipo === 'formulario-respuesta') {
    if (m.callar) await ponerCallado(sitio, true);
    if (!pendiente) return {};
    await ponerPendiente(sitio, null);
    if (pendiente.agregado) {
      if (m.deshacer) await ponerEnRegistro(sitio, pendiente.antes);
      return {};
    }
    if (!m.agregar) return {};
    const registro = await agregarAlRegistro(sitio, pendiente.clases, pendiente.fecha);
    return { empresas: Object.keys(registro).length };
  }
  return {};
}

chrome.runtime.onMessage.addListener((mensaje, quien, responder) => {
  const deFormulario = String(mensaje?.tipo).startsWith('formulario');
  (deFormulario ? formularios(mensaje, quien).finally(globo) : manejar(mensaje)).then(responder, (e) => responder({ error: String(e?.message ?? e) }));
  return true;
});
