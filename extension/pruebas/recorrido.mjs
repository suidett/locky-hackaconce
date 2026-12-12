// Recorrido completo de Locky en un navegador de verdad, de punta a punta y varias veces seguidas.
// No es parte de `npm test`: necesita un Chromium con depuración abierta y la extensión cargada, y el servidor de
// las páginas de prueba (python3 -m http.server 4391 desde la carpeta de Locky). Solo usa personas inventadas.
//   node pruebas/recorrido.mjs [vueltas] [puerto]      (por defecto 5 vueltas, puerto 9335)
// Cada vuelta parte de cero: borra lo anotado y el plan EN ESE NAVEGADOR. No lo corras contra tu navegador de uso.
import assert from 'node:assert/strict';

const VUELTAS = Number(process.argv[2] ?? 5);
const PUERTO = Number(process.argv[3] ?? 9335);
const TIENDA = 'http://localhost:4391/prueba/formulario.html';
const OTRA_TIENDA = 'http://127.0.0.1:4391/prueba/formulario.html';
const CHAT = 'http://localhost:4391/prueba/chat.html';
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const hasta = async (que, ms = 6000) => { for (const fin = Date.now() + ms; Date.now() < fin;) { const r = await que(); if (r) return r; await pausa(150); } return que(); };

// ---------- Cliente mínimo del protocolo de depuración ----------
const destinos = async () => (await fetch(`http://localhost:${PUERTO}/json`)).json();
async function conectar(filtro) {
  const t = await hasta(async () => (await destinos()).find(filtro));
  if (!t) throw new Error('no encontré la pestaña');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const espera = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && espera.has(d.id)) { espera.get(d.id)(d); espera.delete(d.id); } };
  const cdp = (method, params = {}) => new Promise((ok, mal) => { const n = ++id; espera.set(n, (d) => (d.error ? mal(new Error(`${method}: ${d.error.message}`)) : ok(d.result))); ws.send(JSON.stringify({ id: n, method, params })); });
  const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  // Lo que Locky pinta va en sombras cerradas: se lee por el árbol del navegador, no desde la página.
  const textoDe = (n) => (n.nodeType === 3 ? n.nodeValue : (n.children ?? []).map(textoDe).join(''));
  const sombra = async () => {
    const { root } = await cdp('DOM.getDocument', { depth: -1, pierce: true });
    const salida = [];
    const ir = (n, dentro) => { if (dentro && n.nodeType === 1 && n.nodeName !== 'STYLE') { const a = n.attributes ?? []; salida.push({ id: n.nodeId, tag: n.nodeName, clase: a[a.indexOf('class') + 1] ?? '', oculto: a.includes('hidden'), texto: textoDe(n) }); } (n.children ?? []).forEach((c) => ir(c, dentro)); (n.shadowRoots ?? []).forEach((c) => ir(c, true)); };
    ir(root, false);
    return salida;
  };
  const clic = async (nodeId) => {
    const { model } = await cdp('DOM.getBoxModel', { nodeId });
    const [x1, y1, , , x3, y3] = model.content;
    for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: (x1 + x3) / 2, y: (y1 + y3) / 2, button: 'left', clickCount: 1 });
  };
  const boton = async (texto) => { const b = await hasta(async () => (await sombra()).find((n) => n.tag === 'BUTTON' && n.texto.includes(texto))); assert.ok(b, `no apareció el botón «${texto}»`); await clic(b.id); };
  const enter = async () => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined }); };
  return { cdp, js, sombra, clic, boton, enter, cerrar: async () => { await fetch(`http://localhost:${PUERTO}/json/close/${t.id}`).catch(() => undefined); ws.close(); } };
}
async function abrir(url) {
  const t = await (await fetch(`http://localhost:${PUERTO}/json/new?about:blank`, { method: 'PUT' })).json();
  const c = await conectar((x) => x.id === t.id);
  await c.cdp('Page.enable');
  await c.cdp('Page.navigate', { url });
  await hasta(async () => (await c.js('document.readyState')) === 'complete' && (await c.js('location.href')) !== 'about:blank');
  await pausa(500);
  return c;
}

// ---------- El recorrido ----------
const fondo = (await destinos()).find((t) => t.type === 'service_worker' && t.url.endsWith('/src/fondo.js'));
if (!fondo) throw new Error(`No encontré Locky en el navegador del puerto ${PUERTO}.`);
const EXT = new URL(fondo.url).host;
const TABLERO = `chrome-extension://${EXT}/tablero.html`;

const llenar = `(() => { const f = document.getElementById('registro'); f.nombre.value = 'Ana Inventada Pérez'; f.rut.value = '11.111.111-1'; f.email.value = 'ana@ejemplo.invalid'; f.fono.value = '+56 9 0000 0000'; f.clave.value = 'x'; f.acepto.checked = true; f.querySelector('button').click(); })()`;
// Espera la tarjeta que dice «texto»: la anterior puede estar todavía despidiéndose.
const tarjeta = (pg, texto) => hasta(async () => { const s = await pg.sombra(); return s.some((n) => n.texto.includes(texto)) ? s : null; }, 5000);
const sinTarjeta = async (pg) => { await pausa(1800); return !(await pg.sombra()).some((n) => n.tag === 'P'); };

async function vuelta(numero) {
  const pasos = [];
  const paso = async (nombre, hacer) => { const t0 = Date.now(); try { await hacer(); pasos.push({ nombre, bien: true, ms: Date.now() - t0 }); } catch (e) { pasos.push({ nombre, bien: false, ms: Date.now() - t0, error: String(e.message).split('\n')[0].slice(0, 200) }); } };
  const abiertas = [];
  const pestana = async (url) => { const p = await abrir(url); abiertas.push(p); return p; };

  const ext = await pestana(TABLERO);
  const boveda = (codigo) => ext.js(`(async () => { const b = await import(chrome.runtime.getURL('src/boveda.js')); ${codigo} })()`);
  const globo = () => ext.js(`(async () => { await chrome.runtime.sendMessage({ tipo: 'formulario-globo' }); return chrome.action.getBadgeText({}); })()`);
  await boveda(`await b.borrarTodo(); await b.ponerPlan(null); await b.ponerNivel('preguntar'); await b.ponerActivo(true);`);

  // --- Chatbot ---
  const chat = await pestana(CHAT);
  const escribir = async (texto) => { await chat.js(`(() => { const t = document.getElementById('texto'); t.focus(); t.value = ${JSON.stringify(texto)}; t.dispatchEvent(new Event('input', { bubbles: true })); })()`); await pausa(900); };
  const llegados = () => chat.js(`[...document.querySelectorAll('#llegado .mensaje')].map((m) => m.textContent)`);
  const avisoAbierto = async () => (await chat.sombra()).some((n) => n.clase.startsWith('aviso') && !n.oculto && n.texto.length > 20);

  await paso('chat: un mensaje sin riesgo pasa sin aviso', async () => {
    await escribir('Soy profesora y quiero ideas para una clase de fracciones.');
    await chat.enter();
    assert.ok(await hasta(async () => (await llegados()).length === 1), 'el mensaje no llegó');
    assert.equal(await avisoAbierto(), false, 'salió un aviso que no debía');
  });
  await paso('chat: la pastilla avisa mientras se escribe y el envío se frena', async () => {
    await escribir('Soy el único médico de Quilaco, tengo 52 años y creo que tengo depresión.');
    assert.ok((await chat.sombra()).some((n) => n.clase.includes('pastilla ver')), 'no se vio la pastilla');
    await chat.enter();
    assert.ok(await hasta(avisoAbierto), 'no salió el aviso');
    assert.equal((await llegados()).length, 1, 'el mensaje salió sin esperar la decisión');
  });
  await paso('chat: "Volver a escribir" no envía nada y queda anotado', async () => {
    await chat.boton('Volver a escribir');
    await pausa(500);
    assert.equal((await llegados()).length, 1);
    assert.equal((await boveda(`return (await b.leerBitacora()).map((x) => x.accion);`)).at(-1), 'cancelar');
  });
  await paso('chat: la versión general sale sin el RUT ni el nombre', async () => {
    await escribir('Paciente Ana Soto, RUT 12.345.678-5, 34 años, vive en la comuna de Florida. Consulta por epilepsia. Resume la ficha.');
    await chat.enter();
    assert.ok(await hasta(avisoAbierto), 'no salió el aviso');
    await chat.boton('Enviar la versión general');
    const todos = await hasta(async () => { const l = await llegados(); return l.length === 2 ? l : null; });
    assert.ok(todos, 'la versión general no llegó');
    assert.ok(!todos[1].includes('12.345.678-5') && !todos[1].includes('Ana Soto'), `salió el dato original: ${todos[1]}`);
    assert.match(todos[1], /\[RUT_[0-9a-f]{3}\]/);
    const ultima = (await boveda(`return await b.leerBitacora();`)).at(-1);
    assert.equal(ultima.accion, 'general');
    assert.ok(!JSON.stringify(ultima).includes('12.345.678'), 'la bitácora guardó el valor');
  });

  // --- Formularios, por nivel ---
  const tienda = await pestana(TIENDA);
  const registro = () => boveda(`return await b.leerRegistro();`);
  await paso('formulario, nivel Preguntar: pregunta la primera vez y anota al aceptar', async () => {
    await tienda.js(llenar);
    assert.ok(await tarjeta(tienda, '¿Lo agrego a tu registro?'), 'no salió la pregunta');
    assert.equal(await globo(), '1', 'el ícono no marcó el formulario por revisar');
    await tienda.boton('Agregar al registro');
    assert.ok(await hasta(async () => (await registro()).localhost?.veces === 1), 'no quedó anotado');
    assert.deepEqual((await registro()).localhost.clases.sort(), ['consentimiento', 'correo', 'cuenta', 'nombre', 'rut', 'telefono']);
    assert.ok(!JSON.stringify(await registro()).includes('ana@'), 'el registro guardó un valor');
    assert.equal(await globo(), '');
    assert.ok(await hasta(() => sinTarjeta(tienda), 6000), 'la tarjeta no se fue sola');
  });
  await paso('formulario, sitio conocido: anota solo y "Deshacer" lo revierte', async () => {
    await tienda.js(llenar);
    assert.ok(await tarjeta(tienda, 'Anotado en tu registro'), 'no salió la confirmación corta');
    assert.equal((await registro()).localhost.veces, 2);
    await tienda.boton('Deshacer');
    assert.ok(await hasta(async () => (await registro()).localhost.veces === 1), 'no se deshizo');
  });
  await paso('formulario, nivel Solo avisar: no anota, no se repite y queda por revisar', async () => {
    await boveda(`await b.borrarTodo(); await b.ponerNivel('avisar');`);
    await tienda.js(llenar);
    const s = await tarjeta(tienda, 'Este sitio se llevó');
    assert.ok(s?.some((n) => n.tag === 'BUTTON' && n.texto === 'Anotar'), 'no salió el aviso corto');
    assert.deepEqual(await registro(), {});
    await pausa(2500);
    await tienda.cdp('Page.reload');
    await pausa(1200);
    assert.ok(await sinTarjeta(tienda), 'la tarjeta se repitió al recargar');
    assert.equal(await globo(), '1');
  });
  await paso('ventana: lo pendiente se resuelve desde "por revisar" y el nivel se cambia ahí', async () => {
    const v = await pestana(`chrome-extension://${EXT}/ventana.html`);
    assert.ok(await hasta(() => v.js(`document.getElementById('por-revisar')?.innerText.includes('localhost')`)), 'no salió por revisar');
    await v.js(`document.querySelector('#por-revisar button').click()`);
    assert.ok(await hasta(async () => (await registro()).localhost?.veces === 1), 'Anotar no anotó');
    assert.equal(await globo(), '');
    await v.js(`document.querySelector('#nivel input[value=automatico]').click()`);
    assert.ok(await hasta(async () => (await boveda(`return await b.leerNivel();`)) === 'automatico'), 'no cambió el nivel');
  });
  await paso('formulario, nivel Automático: anota solo en un sitio nuevo', async () => {
    const otra = await pestana(OTRA_TIENDA);
    await otra.js(llenar);
    assert.ok(await tarjeta(otra, 'Anotado en tu registro'), 'no salió la confirmación corta');
    assert.equal(Object.keys(await registro()).length, 2);
  });
  await paso('"No preguntar más aquí" calla el sitio', async () => {
    await boveda(`await b.borrarTodo(); await b.ponerNivel('preguntar');`);
    await tienda.cdp('Page.reload');
    await pausa(1000);
    await tienda.js(llenar);
    await tienda.boton('No preguntar más aquí');
    await pausa(3200);
    await tienda.js(llenar);
    assert.ok(await sinTarjeta(tienda), 'volvió a preguntar');
    assert.deepEqual(await registro(), {});
    assert.deepEqual(await boveda(`return await b.leerCallados();`), { localhost: true });
  });
  await paso('una página que parece política enciende el "?" en su pestaña', async () => {
    await pestana(`${TIENDA}#/politica-de-privacidad`);
    const marcas = await hasta(async () => { const m = await ext.js(`(async () => { const salida = []; for (const t of await chrome.tabs.query({})) salida.push(await chrome.action.getBadgeText({ tabId: t.id })); return salida; })()`); return m.includes('?') ? m : null; });
    assert.ok(marcas, 'no apareció el "?"');
  });

  // --- Locky Plus: muro, pago simulado, carta y plazo ---
  await boveda(`await b.borrarTodo(); await b.agregarAlRegistro('tienda.example', ['correo', 'rut']);`);
  const tablero = await pestana(TABLERO);
  const apretar = (texto) => tablero.js(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.includes(${JSON.stringify(texto)})); if (!b) throw new Error('no está el botón ${texto}'); b.click(); })()`);
  const cerrado = () => tablero.js(`document.querySelector('main').style.display === 'none'`);
  const plazo = () => tablero.js(`document.querySelector('#por-sitio .plazo')?.innerText ?? ''`);
  await paso('sin plan, el tablero está cerrado y no dice qué empresas hay', async () => {
    assert.equal(await cerrado(), true);
    const muro = await tablero.js(`document.getElementById('muro').innerText`);
    assert.match(muro, /una empresa que tiene datos tuyos/);
    assert.ok(!muro.includes('tienda.example'), 'el muro mostró la empresa');
  });
  await paso('pago simulado: deja comprobante y abre el tablero', async () => {
    await apretar('Activar');
    assert.match(await tablero.js(`document.getElementById('muro').innerText`), /no se cobra nada/);
    assert.equal(await tablero.js(`document.querySelectorAll('#muro input:not([type=radio])').length`), 0, 'el pago pide datos');
    await apretar('Pagar');
    assert.ok(await hasta(() => tablero.js(`/SIM-[0-9A-F]{8}/.test(document.getElementById('muro').innerText)`)), 'no salió el comprobante');
    await apretar('Entrar al tablero');
    assert.ok(await hasta(async () => !(await cerrado())), 'el tablero no se abrió');
    assert.match(await tablero.js(`document.getElementById('por-sitio').innerText`), /tienda\.example/);
  });
  await paso('carta de eliminación con la ley vigente y plazo corriendo', async () => {
    await apretar('Pedir que eliminen mis datos');
    assert.match(await tablero.js(`document.getElementById('solicitud-texto').value`), /artículo 12 de la Ley N° 19\.628[\s\S]*tienda\.example/);
    await apretar('Ya la envié');
    assert.ok(await hasta(async () => /La empresa tiene 2 días hábiles/.test(await plazo())), 'no empezó el plazo');
    assert.equal(await globo(), '');
  });
  await paso('plazo vencido: el ícono lo cuenta y el tablero dice ante quién reclamar', async () => {
    await boveda(`await b.ponerSolicitud('tienda.example', { fecha: Date.now() - 7 * 24 * 60 * 60 * 1000 });`);
    await tablero.cdp('Page.reload');
    assert.ok(await hasta(async () => /venció[\s\S]*reclamar/.test(await plazo())), 'no se vio el vencimiento');
    assert.equal(await globo(), '1');
  });
  await paso('"Ya respondió" cierra el caso', async () => {
    await apretar('Ya respondió');
    assert.ok(await hasta(async () => /Respondió el/.test(await plazo())), 'no se cerró');
    assert.equal(await globo(), '');
  });
  await paso('cancelar el plan cierra el tablero, no borra nada y apaga el conteo de plazos', async () => {
    await boveda(`await b.ponerSolicitud('tienda.example', { fecha: Date.now() - 7 * 24 * 60 * 60 * 1000 });`);
    await tablero.js(`window.confirm = () => true`);
    await apretar('Cancelar el plan');
    assert.ok(await hasta(cerrado), 'el tablero no se cerró');
    assert.equal(Object.keys(await registro()).length, 1);
    assert.equal(await globo(), '', 'el ícono contó un plazo sin plan');
  });

  for (const p of abiertas) await p.cerrar();
  const mal = pasos.filter((p) => !p.bien);
  console.log(`Vuelta ${numero}: ${pasos.length - mal.length} de ${pasos.length} pasos bien (${Math.round(pasos.reduce((s, p) => s + p.ms, 0) / 1000)} s)`);
  for (const p of mal) console.log(`  FALLÓ · ${p.nombre}\n         ${p.error}`);
  return pasos;
}

const todas = [];
for (let n = 1; n <= VUELTAS; n++) todas.push(await vuelta(n));
const nombres = todas[0].map((p) => p.nombre);
console.log('\nResumen por paso:');
for (const nombre of nombres) {
  const bien = todas.filter((v) => v.find((p) => p.nombre === nombre)?.bien).length;
  console.log(`  ${bien === VUELTAS ? 'bien ' : 'FALLA'} ${bien}/${VUELTAS} · ${nombre}`);
}
const fallas = todas.flat().filter((p) => !p.bien).length;
console.log(`\n${fallas ? `${fallas} pasos fallaron` : 'Todo bien'} en ${VUELTAS} vueltas.`);
process.exit(fallas ? 1 : 0);
