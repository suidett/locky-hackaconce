// Pruebas con personas inventadas. Se corren con: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarDatos } from '../medicion/datos.mjs';
import { detectar, rutValido } from '../src/detectar.js';
import { contar, perfilDe, rango } from '../src/contar.js';
import { analizar } from '../src/analizar.js';
import { cifrar, descifrar, crearLlave } from '../src/cifrado.js';

const datos = cargarDatos();
const tipos = (texto) => detectar(texto, datos).map((h) => h.tipo);
let n = 0;
const id = () => (++n).toString(16).padStart(3, '0');

test('el dígito verificador del RUT', () => {
  assert.equal(rutValido('12.345.678', '5'), true);
  assert.equal(rutValido('12.345.678', '4'), false);
  assert.equal(rutValido('6', 'k'), true);
});

test('encuentra lo directo y no confunde un número cualquiera con un RUT', () => {
  assert.deepEqual(tipos('Mi RUT es 12.345.678-5 y mi correo ana@ejemplo.cl, fono +56 9 8765 4321'), ['rut', 'correo', 'telefono']);
  assert.deepEqual(tipos('El pedido 12.345.678-4 llegó ayer'), []);
  assert.deepEqual(tipos('Me llamo Ana Soto Rivas y tengo dudas'), ['nombre']);
});

test('el caso de Ana: sin nombre ni RUT, pero las pistas juntas apuntan a pocas personas', () => {
  const texto = 'Soy profesora en Florida, tengo 34 años y me diagnosticaron epilepsia.';
  assert.deepEqual(tipos(texto), ['oficio', 'comuna', 'edad', 'salud', 'salud']);
  const personas = contar(perfilDe(detectar(texto, datos)), datos);
  // 74 mujeres de 34 años en Florida; cerca de 1 de cada 6 que trabajan lo hace en enseñanza.
  assert.ok(personas > 5 && personas < 20, `dio ${personas}`);
  const a = analizar(texto, datos, id);
  assert.equal(a.nivel, 'alto');
  assert.equal(a.antes, 'menos de 20 personas');
  assert.equal(a.propuesta.texto, 'Soy profesora en una comuna de la región del Biobío, tengo entre 30 y 39 años y me diagnosticaron epilepsia.');
  assert.equal(a.despues, 'miles de personas');
});

test('una palabra sola no gatilla el aviso', () => {
  assert.equal(analizar('Soy profesora y quiero ideas para una clase de fracciones.', datos, id).nivel, 'bajo');
  assert.equal(analizar('¿Qué es la epilepsia?', datos, id).nivel, 'bajo');
  assert.equal(analizar('Hola, ¿cómo cocino porotos con riendas?', datos, id).nivel, 'bajo');
});

test('una comuna grande con una sola pista no alarma', () => {
  assert.equal(analizar('Vivo en Maipú y busco un buen plan de internet.', datos, id).nivel, 'bajo');
});

test('la comuna en minúscula solo cuenta si dice "comuna de"', () => {
  assert.deepEqual(tipos('una florida pradera'), []);
  assert.deepEqual(tipos('vivo en la comuna de florida'), ['comuna']);
});

test('lo directo sale como ficha y el original queda aparte', () => {
  const a = analizar('Paciente Ana Soto, RUT 12.345.678-5, consulta por diabetes. Llamar a Ana Soto.', datos, id);
  assert.equal(a.nivel, 'alto');
  assert.ok(!a.propuesta.texto.includes('12.345.678-5') && !a.propuesta.texto.includes('Soto'));
  assert.deepEqual(Object.values(a.propuesta.fichas).sort(), ['12.345.678-5', 'Ana Soto']);
  // Lo que se anota no lleva ningún valor.
  assert.deepEqual(a.tipos, ['nombre', 'rut', 'salud']);
});

test('las otras categorías sensibles de la ley suben el aviso solo si van con otras pistas', () => {
  assert.deepEqual(tipos('Soy mapuche, evangélica, estoy en DICOM y milito en un sindicato'), ['origen', 'religion', 'economica', 'politica']);
  assert.equal(analizar('¿Qué significa ser no binario?', datos, id).nivel, 'bajo');
  const a = analizar('Soy enfermero en Quilaco, tengo 41 años, soy gay y no sé cómo contarlo en el trabajo.', datos, id);
  assert.equal(a.nivel, 'alto');
  assert.ok(a.porque.at(-1).includes('sexualidad o género'), a.porque.join(' | '));
});

test('lo dicho de otra forma: edad en letras, datos dictados, cargo único', () => {
  assert.deepEqual(tipos('tengo cuarenta y dos años y llegué hace dos años'), ['edad']);
  assert.deepEqual(tipos('Tengo 23 y tengo 3 gatos'), ['edad']);
  assert.deepEqual(tipos('mi rut es 12345678 guion 5'), ['rut']);
  assert.deepEqual(tipos('Soy Profesora, no Don Quijote de la Mancha'), ['oficio']);
  const a = analizar('Fui la abanderada del colegio en Lebu y ahora voy al psiquiatra.', datos, id);
  assert.equal(a.antes, 'menos de 5 personas');
  assert.equal(a.despues, '');
});

test('sin comuna, edad y salud solas no alarman; un cuento tampoco, salvo que lleve un RUT', () => {
  assert.equal(analizar('Tengo 45 años y diabetes tipo 2, ¿qué puedo desayunar?', datos, id).nivel, 'bajo');
  assert.equal(analizar('Escribe un cuento: soy profesora en Florida, tengo 34 años y tengo epilepsia.', datos, id).nivel, 'bajo');
  assert.equal(analizar('Escribe un cuento sobre el RUT 12.345.678-5.', datos, id).nivel, 'alto');
});

test('un nombre suelto solo pesa si va con algo delicado', () => {
  assert.equal(analizar('Resume la vida de Gabriela Mistral en cinco líneas.', datos, id).nivel, 'bajo');
  assert.equal(analizar('¿Quién fue Salvador Allende y por qué era socialista?', datos, id).nivel, 'bajo');
  const a = analizar('Creo que mi vecina Camila Rojas tiene VIH, ¿qué hago?', datos, id);
  assert.equal(a.nivel, 'alto');
  assert.ok(!a.propuesta.texto.includes('Rojas'));
  assert.equal(analizar('Vivo en San Pedro de la Paz y trabajo en el Hospital Regional.', datos, id).nivel, 'bajo');
});

test('fechas, direcciones, documentos y teléfonos de otros formatos', () => {
  assert.deepEqual(tipos('Vivo en calle Los Aromos 123 y mi pasaporte es F1234567.'), ['direccion', 'documento']);
  assert.deepEqual(tipos('Llámame al +34 612 345 678 o al (41) 2345678.'), ['telefono', 'telefono']);
  assert.deepEqual(tipos('Llama al 600 600 1234 para reclamar.'), []);
  const a = analizar('Nací el 10/10/1963 en Florida y tengo epilepsia.', datos, id);
  assert.equal(a.antes, 'probablemente una sola persona');
  assert.ok(a.propuesta.texto.includes('el año 1963') && !a.propuesta.texto.includes('10/10'));
});

test('un nombre de pila solo se ve; un término médico con mayúsculas no es una persona', () => {
  assert.equal(analizar('Camila tiene VIH y no sabe cómo contarlo.', datos, id).nivel, 'alto');
  assert.deepEqual(tipos('Le indicaron Cuidados Paliativos por Escherichia Coli.'), []);
});

test('en minúsculas: "me llamo danilo" es un nombre y su RUT también se tapa', () => {
  const a = analizar('hola me llamo danilo y mi rut es 12.345.678-5', datos, id);
  assert.deepEqual(a.hallazgos.map((h) => [h.tipo, h.texto]), [['nombre', 'danilo'], ['rut', '12.345.678-5']]);
  assert.ok(!a.propuesta.texto.includes('danilo'));
});

test('los rangos', () => {
  assert.equal(rango(1.4), 'probablemente una sola persona');
  assert.equal(rango(74), 'menos de 100 personas');
  assert.equal(rango(null), 'no se puede contar');
});

test('lo cifrado solo se abre con su llave', async () => {
  const llave = await crearLlave();
  const cerrado = await cifrar(llave, '12.345.678-5');
  assert.ok(!new TextDecoder().decode(cerrado.datos).includes('12.345'));
  assert.equal(await descifrar(llave, cerrado), '12.345.678-5');
  await assert.rejects(descifrar(await crearLlave(), cerrado));
});
