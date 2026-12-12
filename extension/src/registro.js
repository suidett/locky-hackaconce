// El registro de empresas a las que la persona les entregó datos, y lo que se puede pedir después.
// Todo aquí es cálculo puro: no guarda ni envía nada. De los formularios se mira qué piden, nunca lo escrito.

// Cada campo llega como { type, autocomplete, pistas, lleno, marcado }: pistas es el nombre, la etiqueta y el texto
// de ayuda del campo, juntos. Devuelve las clases de dato que el formulario se llevó: ['correo', 'rut', …].
const CLASES = [
  ['rut', /\b(?:rut|run|dni|cedula|cédula|carnet|documento de identidad|national.?id)\b/],
  ['tarjeta', /cc-number|card.?number|numero de (?:la )?tarjeta|número de (?:la )?tarjeta/],
  ['correo', /e-?mail|correo/],
  ['telefono', /telefono|teléfono|celular|movil|móvil|phone|whatsapp|\btel\b/],
  ['fecha', /nacimiento|birth|bday|cumplea/],
  ['direccion', /direccion|dirección|address|calle|domicilio/],
  ['nombre', /\bnombres?\b|apellido|\b(?:full|first|last|given|family)[ _-]?name\b|^name$|\bname\b/],
];
const CONSENTIMIENTO = /acepto|autorizo|consiento|terminos|términos|condiciones|politica de privacidad|política de privacidad|consent|i agree|privacy policy/;

export function clasificar(campos) {
  const clases = new Set();
  for (const c of Array.isArray(campos) ? campos.slice(0, 200) : []) {
    const tipo = String(c?.type ?? '').toLowerCase();
    const pistas = `${String(c?.autocomplete ?? '')} ${String(c?.pistas ?? '')}`.toLowerCase().slice(0, 400);
    if (tipo === 'checkbox') { if (c.marcado && CONSENTIMIENTO.test(pistas)) clases.add('consentimiento'); continue; }
    if (!c?.lleno || ['hidden', 'submit', 'button', 'search', 'radio', 'file'].includes(tipo)) continue;
    if (tipo === 'password') { clases.add('cuenta'); continue; }
    if (tipo === 'email') { clases.add('correo'); continue; }
    if (tipo === 'tel') { clases.add('telefono'); continue; }
    if (/user.?name|usuario/.test(pistas)) continue;
    const clase = CLASES.find(([, patron]) => patron.test(pistas));
    if (clase) clases.add(clase[0]);
  }
  // Un formulario que solo lleva una casilla o una contraseña no dice qué dato se entregó: no se avisa por eso solo.
  const datos = [...clases].filter((c) => c !== 'consentimiento' && c !== 'cuenta');
  return datos.length ? [...clases] : [];
}

// Qué tan delicado es lo que tiene una empresa, con sus razones a la vista. No es una nota de la persona: es de la empresa.
const SENSIBLES = ['salud', 'religion', 'politica', 'origen', 'sexualidad', 'economica'];
const FUERTES = ['rut', 'documento', 'tarjeta', 'direccion'];
export function riesgoDe({ clases = [], politica = null, rastreo = null }) {
  const razones = [];
  let puntos = 0;
  if (clases.some((c) => SENSIBLES.includes(c))) { puntos += 3; razones.push('tiene datos sensibles tuyos'); }
  if (clases.some((c) => FUERTES.includes(c))) { puntos += 2; razones.push('tiene datos que te identifican solos'); }
  else if (clases.some((c) => !SENSIBLES.includes(c) && c !== 'consentimiento' && c !== 'a mano')) { puntos += 1; razones.push('tiene datos tuyos'); }
  if (politica?.nota === 'rojo') { puntos += 2; razones.push('su política tiene muchas alertas'); }
  else if (politica?.nota === 'amarillo') { puntos += 1; razones.push('su política tiene alertas'); }
  else if (!politica) { puntos += 1; razones.push('no has leído su política'); }
  if (rastreo?.empresas?.some((e) => e.para.includes('publicidad'))) { puntos += 1; razones.push('carga rastreadores de publicidad'); }
  return { nivel: puntos >= 5 ? 'alto' : puntos >= 3 ? 'medio' : 'bajo', razones };
}

// Desde el 15-10-2027 rige la Ley 21.719: cambian los artículos, el plazo y a quién se reclama.
const CAMBIO = Date.UTC(2027, 9, 15, 3);
export const leyVigente = (hoy = Date.now()) => (hoy >= CAMBIO
  ? { nueva: true, plazo: '30 días corridos', reclamo: 'reclamar ante la Agencia de Protección de Datos Personales (artículos 11 y 41 de la Ley 21.719)' }
  : { nueva: false, plazo: '2 días hábiles', reclamo: 'reclamar ante el juez de letras en lo civil del domicilio de la empresa (artículo 16 de la Ley 19.628) o, si le compraste como consumidor, ante el SERNAC' });

// Hasta cuándo tiene la empresa para responder. Hoy: dos días hábiles (no cuenta sábados ni domingos; los feriados
// no los conoce). Con la ley nueva: treinta días corridos.
export function venceEl(enviada, hoy = enviada) {
  const d = new Date(enviada);
  if (leyVigente(hoy).nueva) { d.setDate(d.getDate() + 30); return d.getTime(); }
  for (let faltan = 2; faltan > 0;) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) faltan--;
  }
  d.setHours(23, 59, 59, 0);
  return d.getTime();
}

// El texto de la solicitud de eliminación. clases y cuando ya vienen en palabras.
export function carta({ sitio, clases, cuando, hoy = Date.now() }) {
  const datos = clases ? `Datos sobre los que ejerzo el derecho: los que entregué ${cuando} a través de ${sitio}${clases ? `, que incluyen información de estas clases: ${clases}` : ''}.` : `Datos sobre los que ejerzo el derecho: todos los que tengan asociados a [tu correo o usuario en el sitio].`;
  const pie = `Si algún dato no puede eliminarse porque una ley obliga a conservarlo, pido que indiquen cuál y por qué, y que lo bloqueen para cualquier otro uso.

Pido además que confirmen si estos datos se entregaron a terceros o se usaron para entrenar modelos.

[Tu nombre completo]
[Fecha]`;
  if (leyVigente(hoy).nueva) {
    return { asunto: 'Solicitud de supresión de datos personales', cuerpo: `A quien corresponda en ${sitio}:

Yo, [tu nombre completo], [tu RUT o documento de identidad], en ejercicio del derecho de supresión que reconoce el artículo 7° de la Ley N° 19.628, modificada por la Ley N° 21.719, solicito la eliminación de los datos personales que me conciernen.

${datos}

Causal: revoco mi consentimiento para el tratamiento de estos datos (artículo 7°, letra b).

Solicito que acusen recibo y respondan a [tu correo para la respuesta] dentro del plazo de treinta días corridos que fija el artículo 11 de la misma ley.

${pie}` };
  }
  return { asunto: 'Solicitud de eliminación de datos personales', cuerpo: `A quien corresponda en ${sitio}:

Yo, [tu nombre completo], [tu RUT o documento de identidad], en ejercicio del derecho que reconoce el artículo 12 de la Ley N° 19.628 sobre protección de la vida privada, solicito la eliminación de los datos personales que me conciernen.

${datos}

Fundamento: proporcioné estos datos voluntariamente y no deseo continuar figurando en sus registros (artículo 12, inciso cuarto).

Solicito que se pronuncien y respondan a [tu correo para la respuesta] dentro del plazo de dos días hábiles que fija el artículo 16 de la misma ley.

${pie}` };
}

// Abre el programa de correo de la persona con la carta escrita. Locky no envía nada: envía ella, desde su correo.
export const enlaceCorreo = (para, { asunto, cuerpo }) => `mailto:${encodeURIComponent(para ?? '')}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
