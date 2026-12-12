// El muro de Locky Plus en el tablero: sin plan se ve la oferta y el pago; con plan, el tablero y una barra arriba.
// EL PAGO ES SIMULADO: no hay proveedor de pagos, no se pide ninguna tarjeta, no sale nada a internet y no se cobra.
// Sirve para mostrar el recorrido completo. Todo se crea desde aquí: #muro y #plan-barra (el diseño los viste).
import { leerBitacora, leerPlan, leerRegistro, ponerPlan } from './boveda.js';
import { GRATIS, INCLUYE, PLAN, crearPlan, diasQueQuedan, planVigente, precioEnPesos } from './plan.js';
import { dominioBase } from './rastreo.js';

const crear = (etiqueta, texto, clase) => {
  const el = document.createElement(etiqueta);
  if (texto !== undefined) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
};
const lista = (cosas, clase) => { const ul = crear('ul', undefined, clase); ul.append(...cosas.map((c) => crear('li', c))); return ul; };
const dia = (fecha) => new Date(fecha).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
const precio = `${precioEnPesos()} al mes`;

// alCambiar: se llama cuando el plan se activa o se cancela, para repintar el tablero y el número del ícono.
export async function ponerMuro(alCambiar = () => undefined) {
  const principal = document.querySelector('main');
  const muro = crear('section', undefined, 'muro tarjeta');
  muro.id = 'muro';
  // Mínimo para que se lea bien mientras el diseño no lo vista (va fuera de <main>).
  muro.style.cssText = 'max-width: 560px; margin: 48px auto; padding: 28px; display: grid; gap: 12px; justify-items: start;';
  const barra = crear('div', undefined, 'plan-barra');
  barra.id = 'plan-barra';
  principal.before(muro);
  principal.prepend(barra);

  async function oferta() {
    // Se muestra cuántas empresas hay, no cuáles: el detalle es lo que se paga.
    const sitios = new Set([...Object.keys(await leerRegistro()), ...(await leerBitacora()).filter((b) => b.accion !== 'cancelar' && b.tipos?.length).map((b) => dominioBase(b.sitio))]);
    const gancho = sitios.size ? `Locky ya anotó ${sitios.size === 1 ? 'una empresa que tiene' : `${sitios.size} empresas que tienen`} datos tuyos.` : 'Locky todavía no anota ninguna empresa: aparecen solas cuando envías un formulario o le escribes a un chatbot.';
    const activar = crear('button', `Activar ${PLAN.nombre}`, 'fuerte');
    activar.addEventListener('click', pago);
    muro.replaceChildren(
      crear('h1', PLAN.nombre),
      crear('p', gancho, 'gancho'),
      crear('p', 'Para ver cuáles son, pedirles que eliminen tus datos y seguir cada carta hasta que respondan:', 'bajada'),
      lista(INCLUYE, 'incluye'),
      crear('p', precio, 'precio'),
      activar,
      crear('p', 'Sigue gratis, con o sin plan:', 'bajada'),
      lista(GRATIS, 'gratis'),
      crear('p', 'Tu registro se sigue llenando aunque no pagues: nada se pierde.', 'chico'),
    );
  }

  function pago() {
    const medios = ['Tarjeta de prueba terminada en 0000', 'Transferencia de prueba'];
    const elegir = crear('div', undefined, 'medios');
    elegir.setAttribute('role', 'radiogroup');
    elegir.setAttribute('aria-label', 'Medio de pago de prueba');
    medios.forEach((medio, i) => {
      const etiqueta = crear('label', undefined, 'medio');
      const radio = crear('input');
      radio.type = 'radio'; radio.name = 'medio'; radio.value = medio; radio.checked = i === 0;
      etiqueta.append(radio, crear('span', medio));
      elegir.append(etiqueta);
    });
    const resumen = crear('dl', undefined, 'resumen');
    for (const [que, cuanto] of [['Plan', `${PLAN.nombre}, ${PLAN.dias} días`], ['Total', precioEnPesos()]]) resumen.append(crear('dt', que), crear('dd', cuanto));
    const pagar = crear('button', `Pagar ${precioEnPesos()} (simulado)`, 'fuerte');
    const volver = crear('button', 'Volver');
    const estado = crear('p', '', 'chico');
    estado.setAttribute('role', 'status');
    volver.addEventListener('click', oferta);
    pagar.addEventListener('click', async () => {
      pagar.disabled = true; volver.disabled = true;
      estado.textContent = 'Procesando el pago simulado…';
      await new Promise((listo) => setTimeout(listo, 1200));
      const codigo = [...crypto.getRandomValues(new Uint8Array(4))].map((n) => n.toString(16).padStart(2, '0')).join('');
      const plan = crearPlan({ codigo, medio: elegir.querySelector('input:checked').value });
      await ponerPlan(plan);
      comprobante(plan);
    });
    muro.replaceChildren(
      crear('h1', 'Pago simulado'),
      crear('p', 'Esto es una demostración: no se cobra nada, no se pide ninguna tarjeta y nada sale de tu navegador.', 'aviso-simulado'),
      resumen, elegir, pagar, volver, estado,
    );
  }

  function comprobante(plan) {
    const entrar = crear('button', 'Entrar al tablero', 'fuerte');
    entrar.addEventListener('click', pintar);
    const datos = crear('dl', undefined, 'resumen');
    for (const [que, cuanto] of [['Comprobante', plan.comprobante], ['Plan', plan.plan], ['Total', precioEnPesos(plan.monto)], ['Medio', plan.medio], ['Fecha', dia(plan.desde)], ['Vale hasta', dia(plan.hasta)]]) datos.append(crear('dt', que), crear('dd', cuanto));
    muro.replaceChildren(crear('h1', 'Pago aprobado (simulado)'), crear('p', 'No se cobró nada: es un comprobante de demostración.', 'aviso-simulado'), datos, entrar);
  }

  async function pintar() {
    const plan = await leerPlan();
    const vigente = planVigente(plan);
    muro.hidden = vigente;
    muro.style.display = vigente ? 'none' : 'grid';
    barra.style.display = vigente ? '' : 'none';
    // Se esconde todo lo de pago; la barra va dentro de main, arriba.
    principal.style.display = vigente ? '' : 'none';
    if (!vigente) { await oferta(); alCambiar(); return; }
    const cancelar = crear('button', 'Cancelar el plan');
    cancelar.addEventListener('click', async () => {
      if (!confirm(`Se cancela ${PLAN.nombre} (simulado). Lo anotado no se borra, pero el tablero vuelve a quedar cerrado. ¿Cancelar?`)) return;
      await ponerPlan(null);
      pintar();
    });
    barra.replaceChildren(crear('span', `${PLAN.nombre} activo · pago simulado ${plan.comprobante} · quedan ${diasQueQuedan(plan)} días`), cancelar);
    alCambiar();
  }
  await pintar();
}
