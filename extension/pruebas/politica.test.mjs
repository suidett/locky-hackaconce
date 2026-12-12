import test from 'node:test';
import assert from 'node:assert/strict';
import { leerPolitica } from '../src/politica.js';

// Una política inventada, con el largo mínimo para que cuente como tal.
const relleno = 'Esta política de privacidad explica el tratamiento de tus datos personales. '.repeat(20);
const politica = `${relleno}
No vendemos tus datos personales a nadie.
Compartimos tu información personal con proveedores y socios comerciales que nos ayudan a operar.
Podemos usar el contenido que nos entregas para entrenar nuestros modelos de inteligencia artificial.
Conservamos tus datos durante 24 meses desde tu última compra.
Puedes pedir que eliminemos tus datos personales escribiendo a privacidad@ejemplo.cl o a ventas@ejemplo.cl.`;

test('una página cualquiera no es una política', () => {
  assert.equal(leerPolitica('Bienvenido a la tienda. Ofertas de la semana.').esPolitica, false);
});

test('saca cada punto con su cita, y distingue el "no vendemos"', () => {
  const r = leerPolitica(politica);
  const de = (clave) => r.puntos.find((p) => p.clave === clave);
  assert.equal(r.esPolitica, true);
  assert.equal(de('vende').respuesta, 'no');
  assert.equal(de('terceros').respuesta, 'si');
  assert.match(de('terceros').cita, /proveedores/);
  assert.equal(de('entrena').respuesta, 'si');
  assert.equal(de('plazo').respuesta, 'si');
  assert.equal(de('borrar').respuesta, 'si');
  assert.equal(de('fuera').respuesta, 'nodice');
  assert.equal(r.contacto, 'privacidad@ejemplo.cl');
  assert.match(r.recomendacion, /entrenar modelos/);
});
