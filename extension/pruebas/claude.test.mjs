import test from 'node:test';
import assert from 'node:assert/strict';
import { ErrorDeClaude, resumirConClaude } from '../src/claude.js';

// No se llama a Anthropic en las pruebas: se le pasa una respuesta armada a mano.
const pagina = 'Política de privacidad. No vendemos tus datos personales. Compartimos tu información con proveedores.';
const armada = (cuerpo, status = 200) => async () => ({ ok: status < 300, status, json: async () => cuerpo });
const deClaude = (objeto) => ({ model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(objeto) }] });

test('arma el resumen y bota la cita que no está en la página', async () => {
  const r = await resumirConClaude(pagina, 'clave-de-prueba', armada(deClaude({
    esPolitica: true, resumen: 'Comparte datos con proveedores.', contacto: '', nota: 'amarillo', recomendacion: 'Entrega lo mínimo.',
    puntos: [
      { clave: 'vende', respuesta: 'no', explicacion: 'Dice que no vende.', cita: 'No vendemos tus datos personales.' },
      { clave: 'terceros', respuesta: 'si', explicacion: 'Con proveedores.', cita: 'Vendemos todo a cualquiera.' },
    ],
  })));
  const de = (clave) => r.puntos.find((p) => p.clave === clave);
  assert.equal(r.fuente, 'claude');
  assert.equal(r.puntos.length, 8);
  assert.equal(de('vende').cita, 'No vendemos tus datos personales.');
  assert.equal(de('vende').tono, 'bueno');
  assert.equal(de('terceros').cita, '');
  assert.equal(de('terceros').citaSinRespaldo, true);
  assert.equal(de('entrena').respuesta, 'nodice');
});

test('si la API no acepta los parámetros, repite el pedido simple', async () => {
  let pedidos = 0;
  const traer = async (url, opciones) => {
    pedidos++;
    const cuerpo = JSON.parse(opciones.body);
    if (cuerpo.fallbacks) return { ok: false, status: 400, json: async () => ({ error: { message: 'no' } }) };
    return { ok: true, status: 200, json: async () => deClaude({ esPolitica: false, resumen: '', puntos: [], contacto: '', nota: 'verde', recomendacion: '' }) };
  };
  const r = await resumirConClaude(pagina, 'clave-de-prueba', traer);
  assert.equal(pedidos, 2);
  assert.equal(r.esPolitica, false);
});

test('una clave mala y un rechazo se avisan con palabras', async () => {
  await assert.rejects(resumirConClaude(pagina, 'x', armada({ error: { message: 'invalid x-api-key' } }, 401)), (e) => e instanceof ErrorDeClaude && /no es válida/.test(e.message));
  await assert.rejects(resumirConClaude(pagina, 'x', armada({ stop_reason: 'refusal', content: [] })), ErrorDeClaude);
});
