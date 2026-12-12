// Junta todo: busca, cuenta y propone. Es lo único que llaman la extensión y la página de prueba.
import { detectar, plano, SENSIBLES } from './detectar.js';
import { contar, nivel, perfilDe, perfilGeneral, rango } from './contar.js';
import { proponer } from './proponer.js';

const NOMBRES = { rut: 'RUT', correo: 'correo', telefono: 'teléfono', nombre: 'nombre', edad: 'edad', comuna: 'comuna', oficio: 'oficio', sexo: 'sexo', salud: 'salud', religion: 'religión', politica: 'política o sindicato', origen: 'origen', sexualidad: 'sexualidad o género', economica: 'situación económica', unico: '"único"', rol: 'cargo o hecho único', fecha: 'fecha', direccion: 'dirección', documento: 'documento', tarjeta: 'tarjeta' };

export function analizar(texto, datos, nuevoId) {
  const hallazgos = detectar(texto, datos);
  const perfil = perfilDe(hallazgos);
  const directos = hallazgos.filter((h) => h.clase === 'directo');
  const personas = contar(perfil, datos);
  // Un cuento o una novela no habla de una persona real: las pistas no cuentan. Un RUT, un correo o un teléfono sí,
  // porque esos son de alguien aunque vayan dentro de un cuento.
  const ficcion = /\b(?:(?<!\b(?:te|les|le|me|se|os|yo|lo|la) )cuento(?! (?:que|con|lo|la|mi|algo|de mi)\b)|novela|personaje|ficcion|ficticio|inventad[ao])\b/.test(plano(texto));
  const duros = directos.some((d) => d.tipo !== 'nombre');
  // Un nombre suelto ("Gabriela Mistral") no basta para avisar: puede ser cualquier persona conocida. Pesa cuando el
  // mensaje trae además algo delicado o un cargo único, y nunca en una pregunta del tipo "¿quién fue…?".
  const pregunta = /\bquien (?:fue|es|era|invento|escribio|descubrio)\b/.test(plano(texto));
  const firmes = directos.filter((d) => !d.suelto || (!pregunta && (perfil.sensible || perfil.rol)));
  const riesgo = ficcion && !duros ? 'bajo' : nivel(personas, perfil, firmes.length > 0);
  const propuesta = proponer(texto, hallazgos, nuevoId);
  const despues = contar(perfilGeneral(perfil, datos), datos);

  // La explicación en palabras: qué se juntó y a cuántos apunta.
  const partes = perfil.tipos.filter((t) => !SENSIBLES.includes(t)).map((t) => NOMBRES[t]);
  const porque = [];
  if (firmes.length) porque.push(`Va ${[...new Set(firmes.map((d) => NOMBRES[d.tipo]))].join(', ')}: eso identifica sin más.`);
  if (personas !== null && partes.length) porque.push(`${partes.join(' + ')} en ${perfil.nombreLugar}: ${rango(personas)}.`);
  else if (partes.length >= 2) porque.push(`${partes.join(' + ')} juntos achican mucho el grupo, aunque sin comuna no puedo contarlo.`);
  if (perfil.rol) porque.push('Nombra un cargo, parentesco o hecho que tiene una sola persona. Eso no lo sé generalizar: cámbialo tú en el texto.');
  if (perfil.nacimiento) porque.push('Lleva una fecha de nacimiento completa: en una comuna, casi nadie más nació ese día.');
  if (perfil.unico) porque.push('Además dice "único": el grupo real es todavía más chico que la cuenta.');
  if (perfil.sensible && riesgo !== 'bajo') porque.push(`Y junto a eso va un dato sensible para la ley: ${perfil.tipos.filter((t) => SENSIBLES.includes(t)).map((t) => NOMBRES[t]).join(', ')}.`);

  return {
    hallazgos: hallazgos.map(({ clase, tipo, texto: t }) => ({ clase, tipo, texto: t })),
    // Para la bitácora: solo las clases de dato, nunca el valor.
    tipos: [...new Set(hallazgos.map((h) => h.tipo))],
    nivel: riesgo,
    antes: rango(personas),
    despues: personas === null || perfil.rol ? '' : rango(despues),
    porque,
    propuesta,
    cambia: propuesta.texto !== texto,
  };
}
