import test from 'node:test';
import assert from 'node:assert/strict';
import { carta, clasificar, enlaceCorreo, leyVigente, riesgoDe, venceEl } from '../src/registro.js';

const campo = (type, pistas, extra = {}) => ({ type, pistas, lleno: true, ...extra });

test('qué se llevó un formulario de registro', () => {
  const clases = clasificar([
    campo('text', 'nombre Nombre completo'), campo('email', 'mail'), campo('text', 'rut RUT (sin puntos)'),
    campo('tel', 'fono'), campo('password', 'clave'), campo('checkbox', 'Acepto los términos y condiciones', { marcado: true }),
    campo('text', 'comentario'), campo('hidden', 'email_oculto'), { type: 'text', pistas: 'direccion', lleno: false },
  ]);
  assert.deepEqual(clases.sort(), ['consentimiento', 'correo', 'cuenta', 'nombre', 'rut', 'telefono']);
});

test('un buscador o un inicio de sesión con usuario no avisan', () => {
  assert.deepEqual(clasificar([campo('search', 'q Buscar')]), []);
  assert.deepEqual(clasificar([campo('text', 'username usuario'), campo('password', 'clave')]), []);
  assert.deepEqual(clasificar([campo('checkbox', 'Acepto la política de privacidad', { marcado: true })]), []);
});

test('el riesgo de una empresa dice por qué', () => {
  assert.equal(riesgoDe({ clases: ['correo'] }).nivel, 'bajo');
  const r = riesgoDe({ clases: ['salud', 'rut'], politica: { nota: 'rojo' }, rastreo: { empresas: [{ para: ['publicidad'] }] } });
  assert.equal(r.nivel, 'alto');
  assert.equal(r.razones.length, 4);
});

test('hoy rige la ley 19.628: dos días hábiles que saltan el fin de semana', () => {
  const viernes = new Date(2026, 11, 11, 10).getTime();
  assert.equal(leyVigente(viernes).nueva, false);
  assert.equal(new Date(venceEl(viernes)).toDateString(), new Date(2026, 11, 15).toDateString());
  const c = carta({ sitio: 'tienda.cl', clases: 'correo, rut', cuando: 'el 11 de diciembre de 2026', hoy: viernes });
  assert.match(c.cuerpo, /artículo 12 de la Ley N° 19\.628/);
  assert.match(c.cuerpo, /dos días hábiles que fija el artículo 16/);
  assert.doesNotMatch(c.cuerpo, /21\.719/);
  assert.match(enlaceCorreo('privacidad@tienda.cl', c), /^mailto:privacidad%40tienda\.cl\?subject=Solicitud/);
});

test('desde el 15-10-2027 la carta cita la ley nueva y el plazo es de 30 días', () => {
  const despues = new Date(2027, 9, 20, 10).getTime();
  assert.equal(leyVigente(despues).nueva, true);
  assert.match(carta({ sitio: 'tienda.cl', clases: 'correo', cuando: 'hoy', hoy: despues }).cuerpo, /artículo 7°.*21\.719.*treinta días corridos/s);
  assert.equal(new Date(venceEl(despues)).toDateString(), new Date(2027, 10, 19).toDateString());
});
