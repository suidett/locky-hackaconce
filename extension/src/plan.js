// Locky Plus: el tablero (panel de control) y el seguimiento de las cartas enviadas son de pago. Lo demás es gratis:
// el aviso antes de enviar, las tarjetas de formularios, la ventana y el registro, que se sigue llenando igual.
// Hoy el pago es SIMULADO: no hay proveedor de pagos, no se pide tarjeta y no se cobra nada. Todo aquí es cálculo puro.

export const PLAN = { nombre: 'Locky Plus', precio: 1990, dias: 30 };
export const precioEnPesos = (monto = PLAN.precio) => `$${new Intl.NumberFormat('es-CL').format(monto)}`;
export const INCLUYE = [
  'El tablero: una tarjeta por empresa, con su riesgo y sus razones',
  'La carta de eliminación con la ley vigente, lista para tu correo',
  'Seguimiento de cada carta: plazo, vencimiento y ante quién reclamar',
  'El número en el ícono cuando un plazo vence',
];
export const GRATIS = ['El aviso antes de enviar a un chatbot', 'Los avisos de formularios y tu registro', 'Leer políticas y ver quién te sigue'];

const UN_DIA = 24 * 60 * 60 * 1000;
// codigo: letras y números al azar que pone quien llama (aquí no se usa el azar, para poder probarlo).
export function crearPlan({ hoy = Date.now(), codigo, medio = 'Tarjeta de prueba' }) {
  const limpio = String(codigo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (limpio.length < 4) throw new Error('falta el código del comprobante');
  return { simulado: true, plan: PLAN.nombre, monto: PLAN.precio, medio: String(medio).slice(0, 40), desde: hoy, hasta: hoy + PLAN.dias * UN_DIA, comprobante: `SIM-${limpio}` };
}
// Solo vale un plan con forma de plan y sin vencer. Uno real tendría que comprobarse contra el proveedor de pagos.
export const planVigente = (plan, hoy = Date.now()) => Boolean(plan && plan.comprobante && Number.isFinite(plan.hasta) && hoy < plan.hasta && hoy >= plan.desde);
export const diasQueQuedan = (plan, hoy = Date.now()) => (planVigente(plan, hoy) ? Math.ceil((plan.hasta - hoy) / UN_DIA) : 0);
