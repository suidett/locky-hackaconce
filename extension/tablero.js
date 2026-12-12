// El tablero: lee la bitácora de este equipo y la muestra. No manda nada a ninguna parte.
import { agregarAlRegistro, borrarTodo, leerBitacora, leerPoliticas, leerRastreos, leerRegistro, leerSolicitudes, ponerSolicitud } from './src/boveda.js';
import { dominioBase } from './src/rastreo.js';
import { carta, enlaceCorreo, leyVigente, riesgoDe, venceEl } from './src/registro.js';

// El tablero es de Locky Plus: parte escondido y src/muro.js (al final de este archivo) lo muestra si hay plan.
document.querySelector('main').style.display = 'none';

const NOMBRES = { rut: 'RUT', correo: 'Correo', telefono: 'Teléfono', nombre: 'Nombre', edad: 'Edad', comuna: 'Comuna', oficio: 'Oficio', sexo: 'Sexo', salud: 'Salud', religion: 'Religión', politica: 'Política o sindicato', origen: 'Origen', sexualidad: 'Sexualidad o género', economica: 'Situación económica', unico: '"Único"', rol: 'Cargo o hecho único', fecha: 'Fecha', direccion: 'Dirección', documento: 'Documento', tarjeta: 'Tarjeta', cuenta: 'Cuenta con contraseña', consentimiento: 'Aceptaste sus condiciones', 'a mano': 'Agregada a mano' };
const ACCIONES = { general: 'Envió la versión general', igual: 'Envió igual', cancelar: 'Volvió a escribir', paso: 'Pasó sin aviso' };
const crear = (etiqueta, texto, clase) => {
  const el = document.createElement(etiqueta);
  if (texto !== undefined) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
};

function barras(donde, cuentas) {
  const el = document.getElementById(donde);
  const filas = Object.entries(cuentas).sort((a, b) => b[1] - a[1]);
  if (!filas.length) { el.replaceChildren(crear('p', 'Todavía no hay nada anotado.', 'vacio')); return; }
  const mayor = filas[0][1];
  el.replaceChildren(...filas.map(([nombre, n]) => {
    const fila = crear('div', '', 'barra');
    const barra = crear('i');
    barra.style.width = `${(n / mayor) * 100}%`;
    const caja = crear('div');
    caja.append(barra);
    fila.append(crear('span', nombre), caja, crear('em', String(n)));
    return fila;
  }));
}

// Lo que de verdad salió hacia el sitio. Si se canceló, nada. Si salió la versión general, lo directo iba tapado y la
// edad y la comuna generalizadas: quedan el oficio, el sexo y lo sensible. Si se envió igual o pasó, todo.
const QUEDA_EN_GENERAL = ['oficio', 'sexo', 'salud', 'religion', 'politica', 'origen', 'sexualidad', 'economica', 'rol'];
const entregado = (b) => (b.accion === 'cancelar' ? [] : b.accion === 'general' ? b.tipos.filter((t) => QUEDA_EN_GENERAL.includes(t)) : b.tipos);
const dia = (fecha) => new Date(fecha).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
const RIESGO = { alto: 'Riesgo alto', medio: 'Riesgo medio', bajo: 'Riesgo bajo' };
const deSitio = (cosas, sitio) => Object.entries(cosas).find(([s]) => dominioBase(s) === sitio)?.[1] ?? null;

// ---------- Piezas de tabla ----------
const tabla = (donde, columnas, filas, vacio) => {
  const el = document.getElementById(donde);
  if (!filas.length) { el.replaceChildren(crear('p', vacio, 'vacio')); return; }
  const t = crear('table'); const cabeza = crear('thead'); const fila = crear('tr');
  fila.append(...columnas.map((x) => { const th = crear('th', x); th.scope = 'col'; return th; }));
  cabeza.append(fila);
  // Cada celda sabe el nombre de su columna: en el celular la fila pasa a tarjeta y ese nombre va al lado.
  for (const f of filas) [...f.children].forEach((td, i) => { if (td.colSpan === 1) td.dataset.rotulo = columnas[i] ?? ''; });
  const cuerpo = crear('tbody'); cuerpo.append(...filas);
  t.append(cabeza, cuerpo);
  el.replaceChildren(t);
  filtrar();
};
const celda = (clase, ...hijos) => { const td = crear('td', undefined, clase); td.append(...hijos.filter((h) => h !== null && h !== undefined && h !== '')); return td; };
const estado = (texto, clase) => crear('span', texto, `estado ${clase ?? ''}`);
const corto = (fecha) => new Date(fecha).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
const NOTAS = { verde: 'Pocas alertas', amarillo: 'Con cuidado', rojo: 'Muchas alertas' };
const cifras = (donde, datos) => document.getElementById(donde).replaceChildren(...datos.map(([n, texto, alerta]) => {
  const c = crear('div', '', `cifra${alerta && n ? ' alerta' : ''}`); c.append(crear('span', texto), crear('b', String(n))); return c;
}));

const abiertas = new Set();
// Una fila por empresa: junta lo que le dijiste a su chatbot (bitácora) y lo que le diste en formularios (registro).
async function empresas(bitacora) {
  const [registro, solicitudes, politicas, rastreos] = await Promise.all([leerRegistro(), leerSolicitudes(), leerPoliticas(), leerRastreos()]);
  const todas = new Map();
  const sumar = (sitio, clases, desde, hasta, veces) => {
    const e = todas.get(sitio) ?? { clases: new Set(), veces: 0, desde, hasta };
    clases.forEach((c) => e.clases.add(c));
    e.veces += veces; e.desde = Math.min(e.desde, desde); e.hasta = Math.max(e.hasta, hasta);
    todas.set(sitio, e);
  };
  for (const b of bitacora) if (entregado(b).length) sumar(dominioBase(b.sitio), entregado(b), b.fecha, b.fecha, 1);
  for (const [sitio, r] of Object.entries(registro)) sumar(dominioBase(sitio), r.clases, r.desde, r.hasta, r.veces);

  const orden = { alto: 0, medio: 1, bajo: 2 };
  const filas = [...todas].map(([sitio, e]) => {
    const politica = deSitio(politicas, sitio); const rastreo = deSitio(rastreos, sitio); const pedida = solicitudes[sitio];
    const vence = pedida ? venceEl(pedida.fecha) : 0;
    return { sitio, e, politica, rastreo, pedida, vence, vencida: Boolean(pedida && !pedida.respondio && Date.now() > vence), riesgo: riesgoDe({ clases: [...e.clases], politica, rastreo }) };
  }).sort((a, b) => orden[a.riesgo.nivel] - orden[b.riesgo.nivel] || b.e.hasta - a.e.hasta);

  const vencidas = filas.filter((f) => f.vencida).length;
  const enCurso = filas.filter((f) => f.pedida && !f.pedida.respondio && !f.vencida).length;
  const sinPedir = filas.filter((f) => !f.pedida).length;
  cifras('cifras', [
    [filas.length, 'Empresas con datos tuyos'],
    [filas.filter((f) => f.riesgo.nivel === 'alto').length, 'De riesgo alto', true],
    [enCurso, 'Solicitudes con plazo corriendo'],
    [vencidas, 'Plazos vencidos sin respuesta', true],
  ]);
  // Una frase arriba que dice qué conviene hacer ahora.
  const aviso = document.getElementById('siguiente');
  aviso.className = vencidas ? 'urgente' : '';
  aviso.textContent = !filas.length ? ''
    : vencidas ? `${vencidas === 1 ? 'Una empresa no respondió' : `${vencidas} empresas no respondieron`} dentro del plazo. En su fila dice ante quién reclamar.`
    : sinPedir ? `A ${sinPedir === 1 ? 'una empresa' : `${sinPedir} empresas`} todavía no le pides que elimine tus datos.`
    : 'Ya les pediste a todas que eliminen tus datos. Aquí sigues los plazos.';

  const accionesDe = ({ sitio, e, politica, pedida }) => {
    const botones = [];
    if (pedida) {
      if (!pedida.respondio) {
        const respondio = crear('button', 'Ya respondió');
        respondio.addEventListener('click', async () => { await ponerSolicitud(sitio, { ...pedida, respondio: Date.now() }); pintar(); });
        botones.push(respondio);
      }
      const ver = crear('button', 'Ver la carta');
      ver.addEventListener('click', () => solicitud(sitio, e, politica));
      botones.push(ver);
    } else {
      const boton = crear('button', 'Pedir que eliminen mis datos', 'fuerte');
      boton.addEventListener('click', () => solicitud(sitio, e, politica));
      botones.push(boton);
    }
    const grupo = crear('div'); grupo.append(...botones);
    return celda('acciones', grupo);
  };
  const plazoDe = ({ pedida, vence, vencida }) => {
    if (!pedida) return [estado('Sin pedir')];
    return pedida.respondio ? [estado('Respondida', 'bien'), crear('small', `el ${corto(pedida.respondio)}`)]
      : vencida ? [estado('Plazo vencido', 'vencido'), crear('small', `venció el ${corto(vence)}`)]
      : [estado('Plazo corriendo', 'corre'), crear('small', `hasta el ${corto(vence)}`)];
  };
  // La frase completa del plazo (qué pasó, cuándo vence y ante quién reclamar) va en el detalle de la fila.
  const plazoLargo = ({ pedida, vence, vencida }) => {
    if (!pedida) return 'Todavía no le pides que elimine tus datos.';
    const ley = leyVigente(pedida.fecha);
    return pedida.respondio ? `Solicitud enviada el ${dia(pedida.fecha)}. Respondió el ${dia(pedida.respondio)}.`
      : vencida ? `Solicitud enviada el ${dia(pedida.fecha)}. El plazo de ${ley.plazo} venció el ${dia(vence)} y no anotaste respuesta: puedes ${ley.reclamo}.`
      : `Solicitud enviada el ${dia(pedida.fecha)}. La empresa tiene ${ley.plazo}: hasta el ${dia(vence)}.`;
  };
  const dato = (titulo, texto, clase) => { const d = crear('div'); d.append(crear('b', titulo), crear('span', texto, clase)); return d; };

  tabla('por-sitio', ['Empresa', 'Datos que tiene', 'Riesgo', 'Política', 'Solicitud', 'Acciones'], filas.flatMap((f, i) => {
    const fila = crear('tr', undefined, 'sitio');
    const clases = [...f.e.clases].map((c) => NOMBRES[c] ?? c);
    const fechas = dia(f.e.desde) === dia(f.e.hasta) ? corto(f.e.hasta) : `${corto(f.e.desde)} a ${corto(f.e.hasta)}`;
    // El detalle se abre con un botón en la primera celda: ahí van las razones del riesgo y la frase completa del plazo.
    const detalle = crear('tr', undefined, 'detalle');
    detalle.id = `detalle-${i}`; detalle.hidden = !abiertas.has(f.sitio);
    const dentro = crear('div', undefined, 'detalle-caja');
    dentro.append(dato('Por qué ese riesgo', `${f.riesgo.razones.join(', ')}.`), dato('Datos que tiene', `${clases.join(', ')}.`),
      dato('Cuándo', `${fechas} · ${f.e.veces} ${f.e.veces === 1 ? 'vez' : 'veces'}`), dato('Solicitud', plazoLargo(f), `plazo${f.vencida ? ' vencido' : ''}`),
      dato('Su política', f.politica ? `${NOTAS[f.politica.nota] ?? 'Leída'}. ${f.politica.recomendacion ?? ''}` : 'No la has leído. Ábrela y aprieta el botón en la ventana de Locky.'), dato('Quién te sigue ahí', f.rastreo ? (f.rastreo.empresas.map((x) => x.empresa).join(', ') || 'Ninguna empresa conocida') : 'No has mirado ese sitio.'));
    const caja = celda('', dentro);
    caja.colSpan = 6; detalle.append(caja);
    const abrir = crear('button', undefined, 'abrir');
    abrir.append(crear('span', '›'), crear('i', f.sitio.replace(/^www\./, '').slice(0, 1), 'avatar'), crear('strong', f.sitio));
    abrir.setAttribute('aria-expanded', String(!detalle.hidden)); abrir.setAttribute('aria-controls', detalle.id);
    abrir.title = 'Ver el detalle';
    abrir.addEventListener('click', () => { detalle.hidden = !detalle.hidden; abrir.setAttribute('aria-expanded', String(!detalle.hidden)); detalle.hidden ? abiertas.delete(f.sitio) : abiertas.add(f.sitio); });
    fila.append(
      celda('', abrir, crear('small', fechas)),
      celda('', ...clases.slice(0, 2).map((c) => crear('span', c, 'ficha')), clases.length > 2 ? crear('span', `+${clases.length - 2}`, 'ficha mas') : ''),
      celda('', estado(RIESGO[f.riesgo.nivel], f.riesgo.nivel)),
      celda('', f.politica ? estado(NOTAS[f.politica.nota] ?? 'Leída', f.politica.nota) : estado('Sin leer')),
      celda('', ...plazoDe(f)),
      accionesDe(f),
    );
    return [fila, detalle];
  }), 'Todavía no hay ninguna empresa. Aparecen solas cuando envías un formulario con tus datos o le escribes algo delicado a un chatbot.');

  const pedidas = filas.filter((f) => f.pedida);
  tabla('solicitudes', ['Empresa', 'Enviada', 'Vence', 'Estado', 'Si no responde', ''], pedidas.map((f) => {
    const fila = crear('tr'); const ley = leyVigente(f.pedida.fecha);
    fila.append(celda('', crear('strong', f.sitio)), celda('num', corto(f.pedida.fecha)), celda('num', corto(f.vence)),
      celda('', f.pedida.respondio ? estado(`Respondida el ${corto(f.pedida.respondio)}`, 'bien') : f.vencida ? estado('Plazo vencido', 'vencido') : estado('Plazo corriendo', 'corre')),
      celda('', crear('small', `Plazo de ${ley.plazo}. Puedes ${ley.reclamo}.`)), accionesDe(f));
    return fila;
  }), 'Todavía no has enviado ninguna solicitud. En Inicio, cada empresa tiene el botón para pedir que eliminen tus datos.');

  const listaPoliticas = Object.entries(politicas);
  tabla('politicas', ['Sitio', 'Nota', 'Alertas', 'Leída', 'Qué conviene'], listaPoliticas.map(([sitio, r]) => {
    const fila = crear('tr');
    const alertas = r.puntos.filter((x) => x.tono === 'malo').map((x) => `${x.titulo} ${x.respuesta === 'si' ? 'Sí' : 'No lo encontré'}`);
    fila.append(celda('', crear('strong', sitio), crear('small', r.fuente === 'claude' ? 'Resumida con Claude' : 'Resumida con reglas')), celda('', estado(NOTAS[r.nota] ?? r.nota, r.nota)),
      celda('', ...(alertas.length ? alertas.map((x) => crear('small', x)) : ['Ninguna'])), celda('num', corto(r.fecha)), celda('', crear('small', r.recomendacion ?? '')));
    return fila;
  }), 'Todavía no has leído ninguna. Abre la política de un sitio y aprieta el botón en la ventana de Locky.');

  const listaRastreos = Object.entries(rastreos);
  tabla('rastreos', ['Sitio', 'Empresas que te siguen', 'Cookies', 'De rastreo', 'Mirado', 'Contra su política'], listaRastreos.map(([sitio, r]) => {
    const fila = crear('tr');
    fila.append(celda('', crear('strong', sitio)), celda('', ...(r.empresas.length ? r.empresas.map((x) => crear('span', x.empresa, 'ficha')) : ['Ninguna conocida'])),
      celda('num', String(r.cookies)), celda('num', String(r.deRastreo)), celda('num', corto(r.fecha)), celda('', crear('small', (r.avisos ?? []).join(' '))));
    return fila;
  }), 'Todavía no has mirado ningún sitio. Ábrelo y aprieta "Ver quién te sigue en esta página" en la ventana de Locky.');

  return { empresas: filas.length, solicitudes: pedidas.length, vencidas, politicas: listaPoliticas.length, rastreos: listaRastreos.length };
}

// La carta sale con la ley que rige el día en que se arma (src/registro.js). Locky no la envía: abre el correo de la
// persona con el texto listo, y ella la manda desde su propia dirección.
let sitioDeLaCarta = '';
let volverA = null; // al cerrar la carta, el foco vuelve al botón que la abrió
const cerrarCarta = () => { const caja = document.getElementById('solicitud'); if (caja.hidden) return; caja.hidden = true; document.getElementById('velo').hidden = true; if (volverA?.isConnected) volverA.focus(); };
function solicitud(sitio, e, politica) {
  const clases = [...e.clases].filter((c) => c !== 'a mano' && c !== 'consentimiento' && c !== 'cuenta').map((c) => (NOMBRES[c] ?? c).toLowerCase()).join(', ');
  const cuando = dia(e.desde) === dia(e.hasta) ? `el ${dia(e.hasta)}` : `entre el ${dia(e.desde)} y el ${dia(e.hasta)}`;
  const c = carta({ sitio, clases, cuando });
  sitioDeLaCarta = sitio;
  volverA = document.activeElement;
  document.getElementById('solicitud-titulo').textContent = `Solicitud de eliminación para ${sitio}`;
  document.getElementById('solicitud-texto').value = `Asunto: ${c.asunto}\n\n${c.cuerpo}`;
  // Solo sirve de destinatario un correo: a veces el contacto de la política es un enlace a un formulario.
  const para = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(politica?.contacto ?? '') ? politica.contacto : '';
  leerSolicitudes().then((s) => { document.getElementById('enviada').hidden = Boolean(s[sitio]); });
  document.getElementById('solicitud-para').textContent = para
    ? `Se abre dirigida a ${para}, el contacto que Locky encontró en la política del sitio. Revísalo antes de enviar.`
    : politica?.contacto ? `El sitio recibe estas solicitudes en ${politica.contacto}. Escribe tú el destinatario si prefieres el correo.`
    : 'Locky no conoce el correo de privacidad de este sitio: lee su política con el botón de la ventana, o escribe el destinatario tú.';
  document.getElementById('por-correo').dataset.para = para;
  document.getElementById('copiado').textContent = '';
  const caja = document.getElementById('solicitud');
  caja.hidden = false;
  document.getElementById('velo').hidden = false;
  document.getElementById('solicitud-texto').focus();
}

// Lo que la persona corrigió en el cuadro es lo que va al correo.
const cartaEscrita = () => {
  const texto = document.getElementById('solicitud-texto').value;
  const m = texto.match(/^Asunto: (.*)\n+([\s\S]*)$/);
  return m ? { asunto: m[1], cuerpo: m[2] } : { asunto: 'Solicitud de eliminación de datos personales', cuerpo: texto };
};
document.getElementById('por-correo').addEventListener('click', (evento) => { location.href = enlaceCorreo(evento.target.dataset.para, cartaEscrita()); });
document.getElementById('enviada').addEventListener('click', async () => {
  if (!sitioDeLaCarta) return;
  await ponerSolicitud(sitioDeLaCarta, { fecha: Date.now() });
  document.getElementById('copiado').textContent = 'Anotada: el plazo empezó a correr.';
  pintar();
});
document.getElementById('agregar').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const campo = document.getElementById('agregar-sitio');
  const sitio = dominioBase(campo.value.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0]);
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(sitio)) { campo.setCustomValidity('Escribe el sitio de la empresa, por ejemplo tienda.cl'); campo.reportValidity(); return; }
  campo.setCustomValidity('');
  await agregarAlRegistro(sitio, ['a mano']);
  campo.value = '';
  pintar();
});
document.getElementById('agregar-sitio').addEventListener('input', (e) => e.target.setCustomValidity(''));

document.getElementById('copiar').addEventListener('click', async () => {
  const texto = document.getElementById('solicitud-texto');
  try { await navigator.clipboard.writeText(texto.value); } catch { texto.select(); document.execCommand('copy'); }
  document.getElementById('copiado').textContent = 'Copiado';
});

// ---------- El menú y las vistas ----------
const VISTAS = [
  ['inicio', 'Inicio', 'Qué empresas tienen datos tuyos y qué hacer con cada una.'],
  ['solicitudes', 'Solicitudes', 'Las cartas de eliminación que enviaste y sus plazos.'],
  ['politicas', 'Políticas leídas', 'Lo que cada sitio dice que hace con tus datos.'],
  ['rastreo', 'Quién te sigue', 'Las empresas de publicidad y medición que cargaba cada página.'],
  ['actividad', 'Avisos', 'Cada vez que Locky te avisó antes de enviar algo a un chatbot. Nunca se guarda el texto ni el valor del dato.'],
];
let vista = VISTAS.some(([v]) => `#${v}` === location.hash) ? location.hash.slice(1) : 'inicio';
// Íconos del menú: trazos fijos escritos aquí, nunca texto que venga de una página.
const ICONOS = {
  inicio: '<path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 8h1M14 8h1M9 12h1M14 12h1M9 16h1M14 16h1"/>',
  solicitudes: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  politicas: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  rastreo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  actividad: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
};
const icono = (v) => { const e = document.createElement('em'); e.className = 'ico'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONOS[v]}</svg>`; return e; };
function menu(cuentas = {}) {
  const numero = { inicio: cuentas.empresas, solicitudes: cuentas.solicitudes, politicas: cuentas.politicas, rastreo: cuentas.rastreos, actividad: cuentas.avisos };
  document.getElementById('menu').replaceChildren(...VISTAS.map(([v, nombre]) => {
    const b = crear('button'); b.append(icono(v), crear('span', nombre));
    if (v === vista) b.setAttribute('aria-current', 'page');
    if (numero[v]) b.append(crear('b', String(v === 'solicitudes' && cuentas.vencidas ? cuentas.vencidas : numero[v]), v === 'solicitudes' && cuentas.vencidas ? 'alerta' : ''));
    b.addEventListener('click', () => { vista = v; history.replaceState(null, '', `#${v}`); mostrar(); menu(cuentas); });
    return b;
  }));
}
function mostrar() {
  for (const s of document.querySelectorAll('section[data-vista]')) s.hidden = s.dataset.vista !== vista;
  const [, nombre, bajada] = VISTAS.find(([v]) => v === vista);
  document.getElementById('titulo-vista').textContent = nombre;
  document.getElementById('bajada-vista').textContent = bajada;
}
// El buscador deja a la vista solo las filas que tienen lo escrito.
function filtrar() {
  const q = document.getElementById('buscar').value.trim().toLowerCase();
  for (const fila of document.querySelectorAll('.tabla tbody tr:not(.detalle)')) {
    fila.hidden = Boolean(q) && !fila.textContent.toLowerCase().includes(q);
    const detalle = fila.nextElementSibling?.classList.contains('detalle') ? fila.nextElementSibling : null;
    if (detalle && fila.hidden) detalle.hidden = true;
  }
}
document.getElementById('buscar').addEventListener('input', filtrar);
document.getElementById('cerrar-solicitud').addEventListener('click', cerrarCarta);
document.getElementById('velo').addEventListener('click', cerrarCarta);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarCarta(); });

async function pintar() {
  // El número del ícono (plazos vencidos, formularios por revisar) se recalcula cada vez que cambia algo aquí.
  chrome.runtime?.sendMessage({ tipo: 'formulario-globo' }).catch(() => undefined);
  const bitacora = (await leerBitacora()).reverse();
  const cuantos = (accion) => bitacora.filter((b) => b.accion === accion).length;
  const avisos = bitacora.filter((b) => b.accion !== 'paso').length;
  cifras('cifras-avisos', [[avisos, 'Avisos antes de enviar'], [cuantos('general'), 'Salió la versión general'], [cuantos('igual'), 'Se envió igual'], [cuantos('cancelar'), 'Se volvió a escribir']]);

  const porTipo = {};
  for (const b of bitacora) for (const t of b.tipos) porTipo[NOMBRES[t] ?? t] = (porTipo[NOMBRES[t] ?? t] ?? 0) + 1;
  barras('por-tipo', porTipo);
  const cuentas = await empresas(bitacora);

  tabla('tabla', ['Cuándo', 'Sitio', 'Clases de dato', 'Apuntaba a', 'Qué se hizo'], bitacora.slice(0, 200).map((b) => {
    const fila = crear('tr');
    fila.append(celda('num', new Date(b.fecha).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })), celda('', crear('strong', b.sitio)),
      celda('fichas', ...b.tipos.slice(0, 3).map((x) => crear('span', NOMBRES[x] ?? x, 'ficha')), b.tipos.length > 3 ? crear('span', `+${b.tipos.length - 3}`, 'ficha mas') : ''), celda('', estado(b.apunta, b.nivel)), celda('', ACCIONES[b.accion] ?? b.accion));
    return fila;
  }), 'Todavía no hay nada anotado.');
  menu({ ...cuentas, avisos });
  mostrar();
}

document.getElementById('borrar').addEventListener('click', async () => {
  if (!confirm('Se borra la lista y los datos originales guardados. Las fichas de conversaciones viejas ya no se van a poder reponer. ¿Borrar?')) return;
  await borrarTodo();
  location.reload();
});
pintar();

// ---------- Locky Plus ----------
// El tablero y el seguimiento de las cartas son de pago (hoy, pago simulado): src/muro.js pone el muro y lo quita.
{
  const { ponerMuro } = await import('./src/muro.js');
  await ponerMuro(pintar);
}

// ---------- La carta lista para enviar ----------
// Completa la carta con los datos que escribe la persona y la abre ya redactada en Gmail u Outlook (src/cartero.js).
{
  const { ponerCartero } = await import('./src/cartero.js');
  ponerCartero();
}
