// Qué hace Locky por su cuenta y qué pregunta. Todo aquí es cálculo puro: no guarda ni envía nada.
// El nivel lo elige la persona en la ventana:
//   avisar:     nunca anota solo. Muestra un aviso corto que se va solo, con un botón para anotar.
//   preguntar:  la primera vez en un sitio pregunta; si el sitio ya está en el registro, anota y avisa corto.
//   automatico: anota siempre y avisa corto, con un botón para deshacer.
// El aviso antes de enviar a un chatbot no depende del nivel: frena siempre que el riesgo es medio o alto.

export const NIVELES = ['avisar', 'preguntar', 'automatico'];
export const NIVEL_INICIAL = 'preguntar';
export const nivelValido = (nivel) => (NIVELES.includes(nivel) ? nivel : NIVEL_INICIAL);

// Qué hacer cuando se envió un formulario que se llevó datos. Devuelve:
//   'nada'      no molestar (sitio callado por la persona, o el formulario no se llevó datos).
//   'avisar'    aviso corto que se va solo; anota solo si la persona aprieta.
//   'preguntar' tarjeta con la pregunta.
//   'agregar'   anotar ya y mostrar una confirmación corta con "Deshacer".
export function queHacer({ nivel, clases = [], enRegistro = false, callado = false }) {
  if (callado || !clases.length) return 'nada';
  const n = nivelValido(nivel);
  if (n === 'avisar') return 'avisar';
  if (n === 'automatico' || enRegistro) return 'agregar';
  return 'preguntar';
}

// Lo que espera a la persona: plazos de eliminación vencidos sin respuesta anotada y formularios sin revisar.
// vence(fecha) dice cuándo se cumple el plazo de una solicitud (src/registro.js).
const UN_DIA = 24 * 60 * 60 * 1000;
export function contarAvisos({ solicitudes = {}, pendientes = {}, hoy = Date.now(), vence }) {
  const vencidas = Object.values(solicitudes).filter((s) => s && !s.respondio && hoy > vence(s.fecha)).length;
  const porRevisar = Object.values(pendientes).filter((p) => p && !p.agregado && hoy - p.fecha < UN_DIA).length;
  return { vencidas, porRevisar, total: vencidas + porRevisar };
}
export const textoDelGlobo = (total) => (total > 9 ? '9+' : total > 0 ? String(total) : '');
export function tituloDelGlobo({ vencidas, porRevisar }) {
  const partes = [];
  if (vencidas) partes.push(vencidas === 1 ? '1 plazo de eliminación vencido' : `${vencidas} plazos de eliminación vencidos`);
  if (porRevisar) partes.push(porRevisar === 1 ? '1 formulario por revisar' : `${porRevisar} formularios por revisar`);
  return partes.length ? `Locky · ${partes.join(' y ')}` : 'Locky';
}

// ¿La página abierta parece una política de privacidad? Se mira solo la dirección y el título, nunca el contenido:
// sirve para ofrecer leerla, no para leerla.
const DE_POLITICA = /privacidad|privacy|proteccion-de-datos|proteccion_de_datos|protección de datos|datos-personales|datos personales|data-protection/i;
export function parecePolitica({ url = '', titulo = '' }) {
  let ruta = '';
  try { const u = new URL(url); ruta = decodeURIComponent(u.pathname + u.hash); } catch { return false; }
  return DE_POLITICA.test(ruta) || DE_POLITICA.test(String(titulo).slice(0, 200));
}

// Lo que Locky ya sabe de un sitio, en frases cortas para la ventana. nombres: cómo se llama cada clase de dato.
const NOTAS = { verde: 'pocas alertas', amarillo: 'con cuidado', rojo: 'muchas alertas' };
const dia = (fecha) => new Date(fecha).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
export function loQueSe({ registro = null, politica = null, rastreo = null, solicitud = null, callado = false, nombres = {}, hoy = Date.now(), vence = null }) {
  const frases = [];
  if (registro?.clases?.length) frases.push({ clave: 'registro', texto: `Le diste: ${registro.clases.map((c) => nombres[c] ?? c).join(', ')} (${registro.veces === 1 ? 'una vez' : `${registro.veces} veces`}, la última el ${dia(registro.hasta)}).` });
  else frases.push({ clave: 'registro', texto: 'No tengo anotado que le hayas dado datos.' });
  if (politica) frases.push({ clave: 'politica', tono: politica.nota, texto: `Su política: ${NOTAS[politica.nota] ?? 'leída'} (leída el ${dia(politica.fecha)}).` });
  else frases.push({ clave: 'politica', texto: 'Todavía no has leído su política.' });
  if (rastreo) frases.push({ clave: 'rastreo', texto: rastreo.empresas.length ? `Te siguen aquí: ${rastreo.empresas.map((e) => e.empresa).join(', ')}.` : 'No vi rastreadores conocidos.' });
  if (solicitud) {
    const vencida = !solicitud.respondio && vence && hoy > vence(solicitud.fecha);
    frases.push({ clave: 'solicitud', tono: vencida ? 'rojo' : undefined, texto: solicitud.respondio ? `Pediste que eliminaran tus datos y respondió el ${dia(solicitud.respondio)}.` : vencida ? `Pediste que eliminaran tus datos el ${dia(solicitud.fecha)} y el plazo venció sin respuesta.` : `Pediste que eliminaran tus datos el ${dia(solicitud.fecha)}: el plazo corre.` });
  }
  if (callado) frases.push({ clave: 'callado', texto: 'Le pediste a Locky no preguntar en este sitio.' });
  return frases;
}
