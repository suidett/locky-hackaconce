// La carta, lista para enviar: completa lo que va entre corchetes y arma el enlace que abre el correo de la persona
// con todo escrito (destinatario, asunto y cuerpo). Locky no envía nada ni toca la cuenta de correo: abre la ventana
// de redacción y la persona aprieta enviar. Todo aquí es cálculo puro: no guarda ni envía nada.

const dia = (hoy) => new Date(hoy).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });

// Reemplaza los corchetes de la carta por los datos que la persona escribió. Lo que venga vacío queda entre corchetes.
export function completarCarta(texto, { nombre = '', rut = '', correo = '', hoy = Date.now() } = {}) {
  const limpio = (valor) => String(valor).replace(/\s+/g, ' ').trim().slice(0, 120);
  let salida = String(texto ?? '');
  if (limpio(nombre)) salida = salida.replace(/\[tu nombre completo\]/gi, limpio(nombre));
  if (limpio(rut)) salida = salida.replace(/\[tu RUT o documento de identidad\]/g, `RUT ${limpio(rut)}`);
  if (limpio(correo)) salida = salida.replace(/\[tu correo para la respuesta\]|\[tu correo o usuario en el sitio\]/g, limpio(correo));
  return salida.replace(/\[Fecha\]/g, dia(hoy));
}

// Qué falta por completar: los corchetes que quedan, sin repetir.
export const loQueFalta = (texto) => [...new Set((String(texto ?? '').match(/\[[^\]\n]{3,60}\]/g) ?? []).map((c) => c.slice(1, -1).toLowerCase()))];

export const pareceCorreo = (valor) => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(String(valor ?? '').trim());

// Dónde se redacta. Cada enlace abre la ventana de "mensaje nuevo" del servicio, ya escrita. La carta viaja en la
// dirección del enlace hacia el correo de la persona (que la va a recibir de todos modos al enviarla).
export const CORREOS = {
  gmail: { nombre: 'Gmail', enlace: (para, asunto, cuerpo) => `https://mail.google.com/mail/?view=cm&fs=1&to=${para}&su=${asunto}&body=${cuerpo}` },
  outlook: { nombre: 'Outlook', enlace: (para, asunto, cuerpo) => `https://outlook.live.com/mail/0/deeplink/compose?to=${para}&subject=${asunto}&body=${cuerpo}` },
  programa: { nombre: 'mi programa de correo', enlace: (para, asunto, cuerpo) => `mailto:${para}?subject=${asunto}&body=${cuerpo}` },
};
export function enlaceRedactar(servicio, para, { asunto, cuerpo }) {
  const s = CORREOS[servicio] ?? CORREOS.programa;
  return s.enlace(encodeURIComponent(pareceCorreo(para) ? para.trim() : ''), encodeURIComponent(asunto), encodeURIComponent(cuerpo));
}
