import test from 'node:test';
import assert from 'node:assert/strict';
import { completarCarta, enlaceRedactar, loQueFalta, pareceCorreo } from '../src/correo.js';
import { carta } from '../src/registro.js';

const hoy = new Date(2026, 11, 12, 12).getTime();
const base = carta({ sitio: 'tienda.example', clases: 'correo, rut', cuando: 'el 12 de diciembre de 2026', hoy });
const texto = `Asunto: ${base.asunto}\n\n${base.cuerpo}`;
// Persona inventada.
const datos = { nombre: 'Ana Inventada Pérez', rut: '11.111.111-1', correo: 'ana@ejemplo.invalid', hoy };

test('la carta completa no deja nada entre corchetes', () => {
  const lista = completarCarta(texto, datos);
  assert.deepEqual(loQueFalta(lista), []);
  assert.match(lista, /Yo, Ana Inventada Pérez, RUT 11\.111\.111-1, en ejercicio/);
  assert.match(lista, /respondan a ana@ejemplo\.invalid dentro/);
  assert.match(lista, /Ana Inventada Pérez\n12 de diciembre de 2026$/);
});

test('lo que no se escribió queda entre corchetes y se avisa qué falta', () => {
  const aMedias = completarCarta(texto, { nombre: 'Ana Inventada Pérez', hoy });
  assert.deepEqual(loQueFalta(aMedias), ['tu rut o documento de identidad', 'tu correo para la respuesta']);
  assert.deepEqual(loQueFalta(completarCarta(texto, { hoy })).length, 3);
});

test('la carta sin datos del formulario también se completa (empresa agregada a mano)', () => {
  const aMano = carta({ sitio: 'tienda.example', clases: '', cuando: '', hoy });
  assert.deepEqual(loQueFalta(completarCarta(aMano.cuerpo, datos)), []);
});

test('el enlace abre la redacción con destinatario, asunto y cuerpo', () => {
  const lista = { asunto: base.asunto, cuerpo: completarCarta(base.cuerpo, datos) };
  const gmail = new URL(enlaceRedactar('gmail', 'privacidad@tienda.example', lista));
  assert.equal(gmail.origin + gmail.pathname, 'https://mail.google.com/mail/');
  assert.equal(gmail.searchParams.get('view'), 'cm');
  assert.equal(gmail.searchParams.get('to'), 'privacidad@tienda.example');
  assert.equal(gmail.searchParams.get('su'), base.asunto);
  assert.equal(gmail.searchParams.get('body'), lista.cuerpo);
  const outlook = new URL(enlaceRedactar('outlook', 'privacidad@tienda.example', lista));
  assert.equal(outlook.hostname, 'outlook.live.com');
  assert.equal(outlook.searchParams.get('subject'), base.asunto);
  assert.match(enlaceRedactar('programa', 'privacidad@tienda.example', lista), /^mailto:privacidad%40tienda\.example\?subject=/);
});

test('un destinatario que no es un correo no entra al enlace', () => {
  assert.equal(pareceCorreo('privacidad@tienda.example'), true);
  assert.equal(pareceCorreo('tienda.example'), false);
  assert.equal(pareceCorreo('a@b.cl, otro@c.cl'), false);
  assert.equal(new URL(enlaceRedactar('gmail', 'no es correo&bcc=x@y.cl', { asunto: 'a', cuerpo: 'b' })).searchParams.get('to'), '');
});
