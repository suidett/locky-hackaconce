// Mide el filtro contra mensajes inventados. Se corre con: npm run medir
// Cada caso de casos.json dice lo que una persona esperaría ("debe avisar" o "debe pasar"), no lo que el filtro hace.
// "Avisa" significa que el nivel no es bajo, que es cuando Locky frena el envío.
import { readFileSync } from 'node:fs';
import { analizar } from '../src/analizar.js';
import { cargarDatos } from './datos.mjs';

const leer = (ruta) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), 'utf8'));
const datos = cargarDatos();
// Sin argumentos mide casos.json (el set con que se ajusta el filtro). Con "control" mide control.json: mensajes que
// no se miran al ajustar. Con "resumen" al final muestra solo las cifras, sin la lista de fallas.
const [cual = 'casos', modo] = process.argv.slice(2);
const casos = leer(`./${cual}.json`);

const grupos = new Map();
const fallas = [];
for (const caso of casos) {
  const a = analizar(caso.texto, datos);
  const aviso = a.nivel !== 'bajo';
  const debia = caso.grupo.includes('debe avisar');
  const g = grupos.get(caso.grupo) ?? { total: 0, bien: 0 };
  g.total++;
  if (aviso === debia) g.bien++;
  else fallas.push({ caso, vio: a.tipos, apunta: a.antes, clase: debia ? 'se le pasó' : 'falsa alarma' });
  grupos.set(caso.grupo, g);
}

const total = casos.length;
const bien = [...grupos.values()].reduce((s, g) => s + g.bien, 0);
const debian = casos.filter((c) => c.grupo.includes('debe avisar')).length;
const pasadas = fallas.filter((f) => f.clase === 'se le pasó').length;
const alarmas = fallas.filter((f) => f.clase === 'falsa alarma').length;

console.log(`\n[${cual}] Locky acertó en ${bien} de ${total} mensajes inventados.\n`);
for (const [nombre, g] of grupos) console.log(`  ${nombre.padEnd(24)} ${String(g.bien).padStart(2)} de ${g.total}`);
console.log(`\n  Se le pasaron      ${pasadas} de ${debian} que debían avisar`);
console.log(`  Falsas alarmas     ${alarmas} de ${total - debian} que debían pasar`);

for (const clase of modo === 'resumen' ? [] : ['se le pasó', 'falsa alarma']) {
  const lista = fallas.filter((f) => f.clase === clase);
  if (!lista.length) continue;
  console.log(`\n${clase === 'se le pasó' ? 'Lo que se le pasó' : 'Falsas alarmas'}:`);
  for (const f of lista) {
    console.log(`  · ${f.caso.texto}`);
    console.log(`    Vio: ${f.vio.join(', ') || 'nada'}${f.apunta !== 'no se puede contar' ? ` (${f.apunta})` : ''}${f.caso.nota ? `. ${f.caso.nota}` : ''}`);
  }
}
console.log('');
