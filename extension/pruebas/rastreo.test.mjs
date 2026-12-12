import test from 'node:test';
import assert from 'node:assert/strict';
import { cruzar, dominioBase, mirarRastreo } from '../src/rastreo.js';

const pagina = {
  sitio: 'www.tienda-ejemplo.cl',
  cookies: ['sesion', '_ga', '_ga_ABC123', '_fbp', 'carrito'],
  recursos: ['https://www.tienda-ejemplo.cl/app.js', 'https://cdn.tienda-ejemplo.cl/logo.png', 'https://www.googletagmanager.com/gtm.js', 'https://connect.facebook.net/es_LA/fbevents.js', 'https://cdn.jsdelivr.net/npm/x.js'],
};

test('el dominio base', () => {
  assert.equal(dominioBase('www.tienda-ejemplo.cl'), 'tienda-ejemplo.cl');
  assert.equal(dominioBase('tienda.sitio.com.ar'), 'sitio.com.ar');
});

test('separa lo propio, los rastreadores conocidos y lo ajeno sin clasificar', () => {
  const r = mirarRastreo(pagina);
  assert.equal(r.cookies, 5);
  assert.deepEqual(r.deRastreo.map((c) => c.nombre), ['_ga', '_ga_ABC123', '_fbp']);
  assert.deepEqual(r.empresas.map((e) => e.empresa), ['Google', 'Meta (Facebook e Instagram)']);
  assert.deepEqual(r.otros, ['jsdelivr.net']);
});

test('la empresa dueña del sitio no es un tercero', () => {
  const r = mirarRastreo({ sitio: 'www.facebook.com', recursos: ['https://connect.facebook.net/x.js', 'https://www.googletagmanager.com/gtm.js'] });
  assert.deepEqual(r.empresas.map((e) => e.empresa), ['Google']);
});

test('el cruce con la política', () => {
  const r = mirarRastreo(pagina);
  const politica = (terceros, publicidad) => ({ puntos: [{ clave: 'terceros', respuesta: terceros }, { clave: 'publicidad', respuesta: publicidad }] });
  assert.match(cruzar(r, null)[0], /no has leído la política/);
  assert.match(cruzar(r, politica('no', 'no')).join(' '), /dice que no comparte.*Google.*dice que no usa tus datos para publicidad.*Meta/s);
  assert.match(cruzar(r, politica('si', 'si'))[0], /calza/);
  assert.match(cruzar(mirarRastreo({ sitio: 'a.cl' }), null)[0], /No vi rastreadores/);
});
