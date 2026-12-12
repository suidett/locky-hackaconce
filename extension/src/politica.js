// Lee una política de privacidad y saca lo que a una persona le importa saber antes de entregar sus datos.
// No usa ninguna IA ni sale del navegador: busca frases por palabras clave, en español y en inglés, y muestra la
// cita para que la persona la lea. Es una lectura de apoyo, no una opinión legal: si la frase no usa esas palabras,
// el punto queda como "no lo encontré".
import { plano } from './detectar.js';

// Cada punto: qué se pregunta, con qué palabras se reconoce la frase, y con cuáles se reconoce que dice que no.
// malo: si la respuesta es "sí", resta. bueno: si la respuesta es "sí", suma.
export const PUNTOS = [
  { clave: 'vende', titulo: '¿Vende tus datos?', malo: true,
    si: /\b(?:vend\w+|sell|sale of)\b.{0,80}\b(?:datos|informacion|data|information)\b/,
    // En "vende" el no puede venir lejos: "no recopilamos, usamos, divulgamos ni vendemos".
    no: /\b(?:no|nunca|jamas|not|never|don't|won't)\b[^.]{0,70}?(?:vend\w+|sell)\b/ },
  { clave: 'terceros', titulo: '¿Los comparte con otras empresas?', malo: true,
    si: /\b(?:compart\w+|divulg\w+|comunic\w+|ced\w+|transfer\w+|proporcion\w+|shar\w+|disclos\w+|provide)\b.{0,120}\b(?:terceros|socios|proveedores|afiliad\w+|filiales|empresas relacionadas|third part\w+|partners|affiliates|vendors|service providers)\b|\b(?:terceros|third part\w+|partners|affiliates)\b.{0,80}\b(?:compart\w+|shar\w+|disclos\w+)\b/,
    no: /\b(?:no|nunca|jamas|not|never|don't|won't)\s+(?:\w+\s+){0,2}(?:compart\w+|divulg\w+|share|disclose)\b/ },
  { clave: 'entrena', titulo: '¿Usa lo que escribes para entrenar inteligencia artificial?', malo: true,
    si: /\b(?:entren\w+|train\w*)\b.{0,80}\b(?:modelos?|models?|inteligencia artificial|ia|ai|algoritmos?|machine learning)\b|\b(?:mejorar|improve|develop\w*|desarrollar)\b.{0,40}\b(?:nuestros modelos|our models|modelos de ia|ai models)\b/,
    no: /\b(?:no|nunca|jamas|not|never|don't|won't)\s+(?:\w+\s+){0,2}(?:entren\w+|train\w*|usa(?:mos|remos)|utiliza(?:mos|remos)|use)\b/ },
  { clave: 'publicidad', titulo: '¿Los usa para publicidad o para armar tu perfil?', malo: true,
    si: /\b(?:publicidad|anuncios|publicitari\w+|marketing|mercadeo|perfilamiento|elaboracion de perfiles|advertis\w+|ads|profiling|personaliz\w+ (?:ads|anuncios|publicidad))\b/,
    no: /\b(?:no|nunca|jamas|not|never|don't|won't)\s+(?:\w+\s+){0,2}(?:mostra\w+|usa\w+|utiliza\w+|envia\w+|show|use|serve)\b.{0,40}\b(?:publicidad|anuncios|advertis\w+|ads)\b/ },
  { clave: 'sensibles', titulo: '¿Trata datos sensibles (salud, biometría, ubicación exacta)?', malo: true,
    si: /\b(?:datos sensibles|categorias especiales|sensitive (?:personal )?(?:data|information)|biometri\w+|datos de salud|health (?:data|information)|ubicacion precisa|geolocalizacion|precise location)\b/,
    no: /\b(?:no|nunca|jamas|not|never|don't|won't)\s+(?:\w+\s+){0,2}(?:recopila\w+|recolecta\w+|trata\w+|solicita\w+|collect|process)\b.{0,40}\b(?:datos sensibles|sensitive|biometri\w+)\b/ },
  { clave: 'fuera', titulo: '¿Manda tus datos a otros países?', malo: true,
    si: /\b(?:transfer\w+|envi\w+|almacen\w+|proces\w+|stor\w+)\b.{0,100}\b(?:otros paises|fuera de (?:chile|tu pais|su pais)|internacional\w*|estados unidos|extranjero|other countries|outside (?:of )?(?:your|the) (?:country|eea)|internationally?|united states)\b/ },
  { clave: 'plazo', titulo: '¿Dice cuánto tiempo los guarda?', bueno: true,
    si: /\b(?:conserv\w+|reten\w+|almacen\w+|guard\w+|mantendremos|retain\w*|retention|keep|store)\b.{0,140}\b(?:\d+\s*(?:dias|meses|anos|days|months|years)|mientras|durante|plazo|tiempo necesario|as long as|for as long|period)\b/ },
  { clave: 'borrar', titulo: '¿Puedes pedir que los eliminen?', bueno: true,
    si: /\b(?:elimin\w+|suprim\w+|supresion|borr\w+|cancelacion|delet\w+|eras\w+|removal)\b.{0,100}\b(?:datos|informacion|cuenta|data|information|account)\b|\bderechos? (?:arco|de (?:acceso|supresion|cancelacion))\b|\bright to (?:delet\w+|eras\w+)\b/ },
];

const PALABRAS_DE_POLITICA = /\b(?:privacidad|datos personales|informacion personal|tratamiento de (?:sus |tus )?datos|privacy|personal (?:data|information))\b/g;

// texto: lo que se ve en la página. Devuelve { esPolitica, puntos, contacto, nota, recomendacion }.
export function leerPolitica(texto) {
  const limpio = String(texto ?? '').replace(/[ \t]+/g, ' ');
  const veces = (plano(limpio).match(PALABRAS_DE_POLITICA) ?? []).length;
  if (limpio.length < 1500 || veces < 5) return { esPolitica: false, puntos: [], contacto: null, nota: 'rojo', recomendacion: '' };

  // Se corta en frases, guardando la original para citarla.
  const frases = limpio.split(/(?<=[.!?:;])\s+|\n+/).map((f) => f.trim()).filter((f) => f.length > 25 && f.length < 700);
  const planas = frases.map(plano);

  const puntos = PUNTOS.map(({ clave, titulo, si, no, malo, bueno }) => {
    // "No vendemos tus datos" también calza con "vende": una frase así cuenta como un no. Pero si otra frase lo afirma
    // sin negarlo, gana el sí. Y "puedes optar por que no usemos…" es un sí: lo hacen, salvo que lo pidas.
    const niega = (f) => Boolean(no) && no.test(f) && !/\b(?:optar|opt out|opt-out|elegir|choose|desactivar|puedes|you can)\b/.test(f);
    let donde = planas.findIndex((f) => si.test(f) && !niega(f));
    let respuesta = 'si';
    if (donde < 0) { donde = planas.findIndex((f) => si.test(f) && niega(f)); respuesta = donde < 0 ? 'nodice' : 'no'; }
    const cita = donde < 0 ? '' : frases[donde].length > 280 ? `${frases[donde].slice(0, 277)}…` : frases[donde];
    const tono = respuesta === 'nodice' ? (bueno ? 'malo' : 'neutro') : (respuesta === 'si') === Boolean(malo) ? 'malo' : 'bueno';
    return { clave, titulo, respuesta, cita, tono };
  });

  // A quién escribirle: el primer correo que parezca de privacidad, o el primero que haya.
  const correos = [...new Set(limpio.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [])];
  const contacto = correos.find((c) => /priv|dpo|datos|data|legal|proteccion|arco/i.test(c)) ?? correos[0] ?? null;

  const de = (clave) => puntos.find((p) => p.clave === clave);
  const malos = puntos.filter((p) => p.tono === 'malo').length;
  const nota = de('vende').respuesta === 'si' || malos >= 5 ? 'rojo' : malos >= 3 ? 'amarillo' : 'verde';
  const consejos = [];
  if (de('entrena').respuesta === 'si') consejos.push('Lo que escribas puede usarse para entrenar modelos: busca en los ajustes la opción para desactivarlo y no escribas nada que no dirías en público.');
  if (de('vende').respuesta === 'si') consejos.push('Dice que vende datos: entrega lo mínimo.');
  if (de('terceros').respuesta === 'si') consejos.push('Comparte datos con otras empresas: revisa con cuáles antes de entregar datos delicados.');
  if (de('publicidad').respuesta === 'si') consejos.push('Usa los datos para publicidad o perfiles: rechaza las cookies que no sean necesarias.');
  if (de('plazo').respuesta === 'nodice') consejos.push('No encontré cuánto tiempo guarda los datos.');
  if (de('borrar').respuesta === 'nodice') consejos.push('No encontré cómo pedir que los eliminen: por ley igual puedes pedirlo.');
  else if (contacto) consejos.push(`Para pedir que eliminen tus datos puedes escribir a ${contacto}.`);
  if (!consejos.length) consejos.push('No encontré nada que llame la atención. Igual entrega solo lo necesario.');
  return { esPolitica: true, puntos, contacto, nota, recomendacion: consejos.join(' ') };
}

// En una página que no es una política, busca el enlace a ella.
export const ES_ENLACE_DE_POLITICA = /privacidad|privacy|proteccion de datos|datos personales|data protection/;
