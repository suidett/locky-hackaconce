// Mide a Locky contra datasets de terceros, con cada dato personal ya marcado por sus autores:
//   ai4privacy-es   filas en español (España y México) de Open PII Masking 500k, de Ai4Privacy. Textos sintéticos.
//   meddocan-dev    casos clínicos sintéticos en español del BSC (MEDDOCAN, CC BY 4.0). Con este se ajusta.
//   meddocan-test   la otra mitad de MEDDOCAN. No se mira al ajustar: es la medida limpia.
// Los archivos no vienen en el repositorio: datos-externos/LEEME.txt dice de dónde se bajan.
// Se corre con: npm run externo -- meddocan-test        (agregar "ejemplos" muestra lo que no vio)
import { existsSync, readFileSync } from 'node:fs';
import { detectar } from '../src/detectar.js';
import { analizar } from '../src/analizar.js';
import { cargarDatos } from './datos.mjs';

const [cual = 'ai4privacy-es', modo] = process.argv.slice(2);
const ruta = new URL(`../datos-externos/${cual}.jsonl`, import.meta.url);
if (!existsSync(ruta)) { console.log(`\nFalta datos-externos/${cual}.jsonl. Mira datos-externos/LEEME.txt.\n`); process.exit(0); }
const datos = cargarDatos();
const filas = readFileSync(ruta, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

// Qué marca de cada dataset corresponde a qué hallazgo de Locky. Lo que no está aquí, Locky no lo busca.
const EQUIVALE = {
  GIVENNAME: ['nombre'], SURNAME: ['nombre'], TELEPHONENUM: ['telefono'], EMAIL: ['correo'], AGE: ['edad'], SEX: ['sexo'], GENDER: ['sexo', 'sexualidad'], IDCARDNUM: ['documento', 'rut'], PASSPORTNUM: ['documento'], TAXNUM: ['documento', 'rut'], SOCIALNUM: ['documento', 'telefono'], DRIVERLICENSENUM: ['documento'],
  DATE: ['fecha'], STREET: ['direccion'], CREDITCARDNUMBER: ['tarjeta'],
  NOMBRE_SUJETO_ASISTENCIA: ['nombre'], NOMBRE_PERSONAL_SANITARIO: ['nombre'], EDAD_SUJETO_ASISTENCIA: ['edad'], SEXO_SUJETO_ASISTENCIA: ['sexo'],
  CORREO_ELECTRONICO: ['correo'], NUMERO_TELEFONO: ['telefono'], NUMERO_FAX: ['telefono'], FECHAS: ['fecha'], CALLE: ['direccion'], PROFESION: ['oficio'], ID_SUJETO_ASISTENCIA: ['documento', 'rut'], ID_ASEGURAMIENTO: ['documento', 'telefono'], ID_TITULACION_PERSONAL_SANITARIO: ['documento', 'telefono'],
};
const IDENTIFICA = ['GIVENNAME', 'SURNAME', 'TELEPHONENUM', 'EMAIL', 'IDCARDNUM', 'PASSPORTNUM', 'TAXNUM', 'SOCIALNUM', 'CREDITCARDNUMBER', 'DRIVERLICENSENUM', 'STREET',
  'NOMBRE_SUJETO_ASISTENCIA', 'NOMBRE_PERSONAL_SANITARIO', 'CORREO_ELECTRONICO', 'NUMERO_TELEFONO', 'CALLE', 'ID_SUJETO_ASISTENCIA'];

const porTipo = {};
const sinCubrir = {};
const ejemplos = {};
let conMarca = 0, avisoConMarca = 0, sinMarca = 0, avisoSinMarca = 0, directos = 0, directosFalsos = 0;
const toca = (a, b) => a.inicio < b.fin && b.inicio < a.fin;
for (const fila of filas) {
  const hallazgos = detectar(fila.texto, datos);
  for (const marca of fila.marcas) {
    const tipos = EQUIVALE[marca.tipo];
    if (!tipos) { sinCubrir[marca.tipo] = (sinCubrir[marca.tipo] ?? 0) + 1; continue; }
    const t = (porTipo[marca.tipo] ??= { total: 0, vistas: 0 });
    t.total++;
    if (hallazgos.some((h) => tipos.includes(h.tipo) && toca(h, marca))) t.vistas++;
    else if ((ejemplos[marca.tipo] ??= []).length < 5) ejemplos[marca.tipo].push(`${fila.texto.slice(Math.max(0, marca.inicio - 35), marca.fin + 15).replace(/\s+/g, ' ')}  →  "${marca.valor}"`);
  }
  // Lo que Locky marcó como directo y el dataset no tiene marcado ahí: una marca de más.
  for (const h of hallazgos.filter((x) => x.clase === 'directo')) {
    directos++;
    if (!fila.marcas.some((m) => toca(h, m))) { directosFalsos++; if ((ejemplos['DE MÁS'] ??= []).length < 8) ejemplos['DE MÁS'].push(`${h.tipo}: "${h.texto}"`); }
  }
  const aviso = analizar(fila.texto, datos).nivel !== 'bajo';
  if (fila.marcas.some((m) => IDENTIFICA.includes(m.tipo))) { conMarca++; if (aviso) avisoConMarca++; }
  else if (!fila.marcas.length) { sinMarca++; if (aviso) avisoSinMarca++; }
}

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : '—');
console.log(`\n[${cual}] ${filas.length} textos sintéticos.\n`);
console.log('Datos que Locky busca: cuántos de los marcados encontró');
let vistas = 0, total = 0;
for (const [tipo, t] of Object.entries(porTipo).sort((a, b) => b[1].total - a[1].total)) {
  vistas += t.vistas; total += t.total;
  console.log(`  ${tipo.padEnd(28)} ${String(t.vistas).padStart(5)} de ${String(t.total).padStart(5)}   ${pct(t.vistas, t.total)}`);
}
console.log(`  ${'EN TOTAL'.padEnd(28)} ${String(vistas).padStart(5)} de ${String(total).padStart(5)}   ${pct(vistas, total)}`);
console.log(`\nTextos con un dato que identifica solo: ${conMarca}. Locky habría avisado en ${avisoConMarca}   ${pct(avisoConMarca, conMarca)}`);
console.log(`Textos sin ningún dato marcado: ${sinMarca}. Locky habría avisado igual en ${avisoSinMarca}   ${pct(avisoSinMarca, sinMarca)}`);
console.log(`Marcas directas de Locky: ${directos}. Fuera de lo marcado por el dataset: ${directosFalsos}   ${pct(directosFalsos, directos)}`);
console.log(`\nDatos marcados que Locky no busca:\n  ${Object.entries(sinCubrir).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
if (modo === 'ejemplos') for (const [tipo, lista] of Object.entries(ejemplos)) { console.log(`\n${tipo === 'DE MÁS' ? 'Marcó de más' : `No vio (${tipo})`}:`); lista.forEach((e) => console.log(`  · ${e}`)); }
console.log('');
