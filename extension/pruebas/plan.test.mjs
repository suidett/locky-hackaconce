import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAN, crearPlan, diasQueQuedan, planVigente, precioEnPesos } from '../src/plan.js';

const hoy = new Date(2026, 11, 12, 12).getTime();
const UN_DIA = 24 * 60 * 60 * 1000;

test('el pago simulado deja un plan marcado como simulado, con comprobante y 30 días', () => {
  const plan = crearPlan({ hoy, codigo: 'a1b2-c3' });
  assert.equal(plan.simulado, true);
  assert.equal(plan.comprobante, 'SIM-A1B2C3');
  assert.equal(plan.monto, PLAN.precio);
  assert.equal(plan.hasta - plan.desde, 30 * UN_DIA);
  assert.throws(() => crearPlan({ hoy, codigo: '' }));
});

test('el plan vale hasta que vence, y nada raro cuenta como plan', () => {
  const plan = crearPlan({ hoy, codigo: 'PRUEBA1' });
  assert.equal(planVigente(plan, hoy), true);
  assert.equal(planVigente(plan, hoy + 29 * UN_DIA), true);
  assert.equal(planVigente(plan, hoy + 30 * UN_DIA), false);
  assert.equal(planVigente(null, hoy), false);
  assert.equal(planVigente({ activo: true }, hoy), false);
  assert.equal(diasQueQuedan(plan, hoy + 10 * UN_DIA), 20);
  assert.equal(diasQueQuedan(null, hoy), 0);
});

test('el precio se escribe en pesos chilenos', () => {
  assert.equal(precioEnPesos(1990), '$1.990');
  assert.equal(precioEnPesos(12500), '$12.500');
});
