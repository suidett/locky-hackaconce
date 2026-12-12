import test from 'node:test';
import assert from 'node:assert/strict';
import { contarAvisos, loQueSe, nivelValido, parecePolitica, queHacer, textoDelGlobo, tituloDelGlobo } from '../src/flujo.js';
import { venceEl } from '../src/registro.js';

test('el nivel desconocido cae en preguntar', () => {
  assert.equal(nivelValido('automatico'), 'automatico');
  assert.equal(nivelValido(undefined), 'preguntar');
  assert.equal(nivelValido('cualquiera'), 'preguntar');
});

test('qué pasa solo y qué pregunta, según el nivel', () => {
  const clases = ['correo', 'rut'];
  assert.equal(queHacer({ nivel: 'preguntar', clases }), 'preguntar');
  assert.equal(queHacer({ nivel: 'preguntar', clases, enRegistro: true }), 'agregar', 'sitio conocido: anota sin preguntar');
  assert.equal(queHacer({ nivel: 'automatico', clases }), 'agregar');
  assert.equal(queHacer({ nivel: 'avisar', clases }), 'avisar');
  assert.equal(queHacer({ nivel: 'avisar', clases, enRegistro: true }), 'avisar', 'solo avisar nunca anota por su cuenta');
});

test('un sitio callado o un formulario sin datos no molestan en ningún nivel', () => {
  for (const nivel of ['avisar', 'preguntar', 'automatico']) {
    assert.equal(queHacer({ nivel, clases: ['correo'], callado: true, enRegistro: true }), 'nada');
    assert.equal(queHacer({ nivel, clases: [] }), 'nada');
  }
});

test('el globo cuenta plazos vencidos sin respuesta y formularios por revisar', () => {
  const lunes = new Date(2026, 11, 7, 10).getTime();
  const hoy = new Date(2026, 11, 12, 10).getTime();
  const cuenta = contarAvisos({
    hoy, vence: venceEl,
    solicitudes: { 'tienda.example': { fecha: lunes }, 'banco.example': { fecha: lunes, respondio: hoy }, 'nueva.example': { fecha: hoy } },
    pendientes: { 'a.example': { clases: ['correo'], fecha: hoy - 60_000 }, 'b.example': { clases: ['correo'], fecha: hoy - 60_000, agregado: true }, 'vieja.example': { clases: ['rut'], fecha: hoy - 3 * 24 * 60 * 60 * 1000 } },
  });
  assert.deepEqual(cuenta, { vencidas: 1, porRevisar: 1, total: 2 });
  assert.equal(tituloDelGlobo(cuenta), 'Locky · 1 plazo de eliminación vencido y 1 formulario por revisar');
  assert.equal(textoDelGlobo(2), '2');
  assert.equal(textoDelGlobo(0), '');
  assert.equal(textoDelGlobo(14), '9+');
  assert.equal(tituloDelGlobo({ vencidas: 0, porRevisar: 0 }), 'Locky');
});

test('reconoce una página de política por su dirección o su título, sin leerla', () => {
  assert.equal(parecePolitica({ url: 'https://tienda.example/politica-de-privacidad', titulo: 'Tienda' }), true);
  assert.equal(parecePolitica({ url: 'https://tienda.example/legal', titulo: 'Privacy Policy – Tienda' }), true);
  assert.equal(parecePolitica({ url: 'https://tienda.example/carrito', titulo: 'Tu carrito' }), false);
  assert.equal(parecePolitica({ url: 'https://privacidad.example/', titulo: 'Inicio' }), false, 'el nombre del sitio no cuenta');
  assert.equal(parecePolitica({ url: 'no es una dirección', titulo: '' }), false);
});

test('lo que Locky ya sabe de un sitio, en frases', () => {
  const hoy = new Date(2026, 11, 12, 10).getTime();
  const vacio = loQueSe({ hoy });
  assert.deepEqual(vacio.map((f) => f.clave), ['registro', 'politica']);
  assert.match(vacio[0].texto, /No tengo anotado/);

  const lleno = loQueSe({
    hoy, vence: venceEl, callado: true, nombres: { rut: 'RUT' },
    registro: { clases: ['correo', 'rut'], veces: 2, desde: hoy, hasta: hoy },
    politica: { nota: 'amarillo', fecha: new Date(hoy).toISOString(), puntos: [] },
    rastreo: { empresas: [{ empresa: 'Google', para: ['publicidad'] }] },
    solicitud: { fecha: new Date(2026, 11, 7, 10).getTime() },
  });
  assert.deepEqual(lleno.map((f) => f.clave), ['registro', 'politica', 'rastreo', 'solicitud', 'callado']);
  assert.match(lleno[0].texto, /correo, RUT \(2 veces/);
  assert.match(lleno[1].texto, /con cuidado/);
  assert.match(lleno[2].texto, /Google/);
  assert.match(lleno[3].texto, /venció sin respuesta/);
  assert.equal(lleno[3].tono, 'rojo');
});
