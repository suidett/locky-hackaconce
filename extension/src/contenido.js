// Lo que corre dentro de la página del chatbot. Hace cuatro cosas:
//   1. Mientras escribes, manda el texto al trabajo de fondo de la extensión (no a internet) y muestra cuánto delata.
//   2. Cuando aprietas enviar, frena el envío si el mensaje apunta a pocas personas y te muestra el aviso.
//   3. Si eliges la versión general, cambia el texto y recién ahí lo deja salir.
//   4. Cuando la respuesta trae fichas como [RUT_a3f], las cambia por el dato original, solo en tu pantalla.
// Regla fija: si la revisión falla o se demora, no sale nada.
(() => {
  if (document.documentElement.dataset.locky) return;
  document.documentElement.dataset.locky = '1';

  const FICHA = /\[(?:RUT|CORREO|TELEFONO|NOMBRE|DIRECCION|DOCUMENTO|TARJETA)_[0-9a-f]{3}\]/g;
  const BOTON_ENVIAR = 'button[type="submit"], [data-testid*="send" i], button[aria-label*="send" i], button[aria-label*="enviar" i], button[aria-label*="submit" i]';
  const NOMBRES = { rut: 'RUT', correo: 'Correo', telefono: 'Teléfono', nombre: 'Nombre', edad: 'Edad', comuna: 'Comuna', oficio: 'Oficio', sexo: 'Sexo', salud: 'Salud', religion: 'Religión', politica: 'Política', origen: 'Origen', sexualidad: 'Sexualidad', economica: 'Economía', unico: 'Único', rol: 'Cargo único', fecha: 'Fecha', direccion: 'Dirección', documento: 'Documento', tarjeta: 'Tarjeta' };

  // ---------- Hablar con el trabajo de fondo ----------
  // En la página de prueba sin extensión, lockyLocal hace de trabajo de fondo.
  const pedir = (mensaje) => Promise.race([
    globalThis.lockyLocal ? globalThis.lockyLocal(mensaje) : chrome.runtime.sendMessage(mensaje),
    new Promise((_, mal) => setTimeout(() => mal(new Error('sin respuesta')), 5000)),
  ]).then((r) => { if (!r || r.error) throw new Error(r?.error ?? 'sin respuesta'); return r; });

  // ---------- El campo donde se escribe ----------
  const campoDe = (el) => el?.closest?.('textarea, [contenteditable="true"], [contenteditable=""]') ?? null;
  const leer = (campo) => (campo.tagName === 'TEXTAREA' ? campo.value : campo.innerText).replace(/ /g, ' ').trim();
  function escribir(campo, texto) {
    campo.focus();
    if (campo.tagName === 'TEXTAREA') {
      // Con el setter del navegador y un evento input, para que las páginas hechas en React se enteren del cambio.
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(campo, texto);
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      document.execCommand('selectAll', false);
      document.execCommand('insertText', false, texto);
    }
  }

  // ---------- Estado ----------
  let activo = true;
  let ultimoCampo = null;
  let ultimo = { texto: '', analisis: null };
  let aprobado = null;      // El texto exacto que la persona ya decidió enviar.
  let abierto = false;      // Hay un aviso en pantalla.
  let reloj = 0;

  // ---------- La caja de Locky: va en una sombra cerrada, la página no puede leerla ni cambiarla ----------
  const anfitrion = document.createElement('div');
  anfitrion.setAttribute('data-locky-sin-reponer', '');
  const sombra = anfitrion.attachShadow({ mode: 'closed' });
  const estilo = document.createElement('style');
  estilo.textContent = `
    :host { all: initial; }
    * { box-sizing: border-box; letter-spacing: -.011em; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
    .pastilla { position: fixed; right: 16px; bottom: 16px; z-index: 2147483646; display: none; align-items: center; gap: 8px;
      padding: 7px 12px; border-radius: 999px; background: #18181b; color: #fafafa; font-size: 13px; line-height: 1.2; box-shadow: 0 2px 10px rgba(0,0,0,.25); }
    .pastilla.ver { display: flex; }
    .punto { width: 9px; height: 9px; border-radius: 50%; background: #34d399; flex: none; }
    .medio .punto { background: #e0a030; } .alto .punto { background: #e2574c; }
    .aviso { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: min(420px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow: auto;
      background: #fff; color: #18181b; border-radius: 16px; border: 1px solid #e4e4e7; box-shadow: 0 16px 48px rgba(24,24,27,.12); padding: 18px; font-size: 14px; line-height: 1.45; }
    .aviso[hidden] { display: none; }
    .marca { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 13px; font-weight: 500; color: #18181b; margin: 0 0 8px; display: flex; align-items: center; gap: 6px; }
    .marca::before { content: ""; width: 10px; height: 10px; border-radius: 3px; background: #34d399; box-shadow: 0 0 0 3px #18181b; margin: 3px; }
    h2 { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 20px; line-height: 1.25; margin: 0 0 10px; font-weight: 500; letter-spacing: -.01em; }
    .alto h2 em { color: #dc2626; font-style: normal; } .medio h2 em { color: #b45309; font-style: normal; }
    p { margin: 0 0 6px; }
    .pistas { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 12px; padding: 0; list-style: none; }
    .pistas li { background: #f4f4f5; border-radius: 6px; padding: 3px 8px; font-size: 12.5px; }
    .pistas li b { font-weight: 500; color: #71717a; margin-right: 4px; }
    .pistas li.directo { background: #fef2f2; } .pistas li.directo b { color: #dc2626; }
    label { display: block; font-size: 12.5px; color: #71717a; margin: 4px 0; }
    textarea { width: 100%; min-height: 84px; resize: vertical; border: 1px solid #e4e4e7; border-radius: 8px; padding: 8px 10px; font-size: 14px; line-height: 1.4; color: #18181b; background: #fafafa; }
    .despues { font-size: 12.5px; color: #059669; margin: 6px 0 0; }
    .botones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
    button { font-size: 14px; font-weight: 500; border-radius: 12px; padding: 9px 12px; border: 1px solid #e4e4e7; background: #fff; color: #18181b; cursor: pointer; }
    button.principal { background: #18181b; color: #fff; border-color: #18181b; flex: 1 1 100%; font-weight: 500; }
    button:focus-visible, textarea:focus-visible { outline: 2px solid #2f6fdb; outline-offset: 2px; }
    .pie { font-size: 12px; color: #71717a; margin: 12px 0 0; }
  `;
  const pastilla = document.createElement('div');
  pastilla.className = 'pastilla';
  pastilla.setAttribute('role', 'status');
  const aviso = document.createElement('div');
  aviso.className = 'aviso';
  aviso.hidden = true;
  aviso.setAttribute('role', 'alertdialog');
  aviso.setAttribute('aria-label', 'Locky: antes de enviar');
  sombra.append(estilo, pastilla, aviso);
  document.documentElement.append(anfitrion);

  const crear = (etiqueta, texto, clase) => {
    const el = document.createElement(etiqueta);
    if (texto) el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  };

  function pintarPastilla(a) {
    pastilla.replaceChildren();
    if (!a || !a.activo || abierto) { pastilla.classList.remove('ver'); return; }
    const pistas = a.hallazgos.length;
    pastilla.className = `pastilla ver ${a.nivel}`;
    const texto = pistas === 0 ? 'Locky · nada que te delate'
      : a.nivel === 'bajo' ? `Locky · ${pistas} ${pistas === 1 ? 'pista' : 'pistas'}, sin riesgo`
        : `Locky · ${a.antes === 'no se puede contar' ? `${pistas} pistas juntas` : `apunta a ${a.antes}`}`;
    pastilla.append(crear('span', '', 'punto'), crear('span', texto));
  }

  function cerrarAviso() {
    abierto = false;
    aviso.hidden = true;
    aviso.replaceChildren();
  }

  function mostrarError(texto) {
    abierto = true;
    aviso.className = 'aviso alto';
    const cerrar = crear('button', 'Entendido', 'principal');
    cerrar.addEventListener('click', cerrarAviso);
    const botones = crear('div', '', 'botones');
    botones.append(cerrar);
    aviso.replaceChildren(crear('p', 'LOCKY', 'marca'), crear('h2', 'No se envió nada'), crear('p', texto), botones);
    aviso.hidden = false;
    pintarPastilla(null);
    cerrar.focus();
  }

  function mostrarAviso(campo, texto, a) {
    abierto = true;
    pintarPastilla(null);
    aviso.className = `aviso ${a.nivel}`;
    const titulo = crear('h2');
    const directos = a.hallazgos.some((h) => h.clase === 'directo');
    if (directos) titulo.append('Esto lleva datos que ', crear('em', 'identifican a una persona'), '.');
    else if (a.antes === 'no se puede contar') titulo.append('Estas pistas juntas ', crear('em', 'achican mucho el grupo'), '.');
    else titulo.append('No lleva nombre, pero esto apunta a ', crear('em', a.antes), '.');

    const pistas = crear('ul', '', 'pistas');
    for (const h of a.hallazgos) {
      const li = crear('li', '', h.clase);
      li.append(crear('b', NOMBRES[h.tipo] ?? h.tipo), h.texto.trim());
      pistas.append(li);
    }

    const partes = [crear('p', 'LOCKY · ANTES DE ENVIAR', 'marca'), titulo, ...a.porque.map((linea) => crear('p', linea)), pistas];
    const botones = crear('div', '', 'botones');
    let caja = null;
    if (a.cambia) {
      const rotulo = crear('label', 'Versión general (la puedes cambiar)');
      caja = crear('textarea');
      caja.value = a.propuesta.texto;
      rotulo.append(caja);
      partes.push(rotulo);
      if (a.despues) partes.push(crear('p', `Con esta versión apunta a ${a.despues}.`, 'despues'));
      const general = crear('button', 'Enviar la versión general', 'principal');
      general.addEventListener('click', () => decidir('general', campo, texto, a, caja.value));
      botones.append(general);
    }
    const igual = crear('button', 'Enviar igual');
    igual.addEventListener('click', () => decidir('igual', campo, texto, a));
    const volver = crear('button', 'Volver a escribir');
    volver.addEventListener('click', () => decidir('cancelar', campo, texto, a));
    botones.append(igual, volver);
    partes.push(botones, crear('p', 'Se revisó en tu navegador. El texto no salió de este equipo.', 'pie'));
    aviso.replaceChildren(...partes);
    aviso.hidden = false;
    (caja ?? volver).focus();
  }

  async function decidir(accion, campo, texto, a, general) {
    cerrarAviso();
    try {
      await pedir({ tipo: 'decidir', accion, sitio: location.hostname, tipos: a.tipos, nivel: a.nivel, apunta: a.antes, fichas: accion === 'general' ? a.propuesta.fichas : undefined });
    } catch {
      // Sin bóveda no se pueden reponer las fichas después: mejor no enviar.
      if (accion === 'general') { mostrarError('No pude guardar los datos originales en tu equipo, así que no envié la versión general.'); return; }
    }
    if (accion === 'cancelar') { campo.focus(); return; }
    if (accion === 'general') escribir(campo, general);
    // Se espera un momento a que la página vea el texto nuevo y habilite su botón.
    await new Promise((r) => setTimeout(r, 150));
    aprobado = leer(campo);
    reenviar(campo);
  }

  function reenviar(campo) {
    const boton = campo.closest('form')?.querySelector('button[type="submit"], button:not([type])') ?? document.querySelector(BOTON_ENVIAR);
    if (boton && !boton.disabled) boton.click();
    else campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  }

  // ---------- 1. Mientras escribes ----------
  document.addEventListener('input', (e) => {
    const campo = campoDe(e.target);
    if (!campo || anfitrion.contains(e.target)) return;
    ultimoCampo = campo;
    clearTimeout(reloj);
    reloj = setTimeout(async () => {
      const texto = leer(campo);
      if (texto !== aprobado) aprobado = null;
      if (!texto) { ultimo = { texto: '', analisis: null }; pintarPastilla(null); return; }
      try {
        const analisis = await pedir({ tipo: 'analizar', texto });
        activo = analisis.activo;
        ultimo = { texto, analisis };
        if (leer(campo) === texto) pintarPastilla(analisis);
      } catch { /* Si no responde, el envío queda frenado más abajo. */ }
    }, 350);
  }, true);

  // ---------- 2. Cuando aprietas enviar ----------
  function verificar(e, campo) {
    if (!campo) return;
    const texto = leer(campo);
    if (!texto) return;
    if (abierto) { frenar(e); return; }
    if (!activo && ultimo.texto === texto) return;
    if (aprobado === texto) return;
    if (ultimo.texto === texto && ultimo.analisis?.nivel === 'bajo') {
      if (ultimo.analisis.tipos.length) pedir({ tipo: 'decidir', accion: 'paso', sitio: location.hostname, tipos: ultimo.analisis.tipos, nivel: 'bajo', apunta: ultimo.analisis.antes }).catch(() => undefined);
      pintarPastilla(null);
      // Enter y el envío del formulario pasan los dos por aquí: con esto se anota una sola vez.
      aprobado = texto;
      return;
    }
    frenar(e);
    revisar(campo, texto);
  }
  const frenar = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };

  async function revisar(campo, texto) {
    abierto = true;
    let a;
    try {
      a = ultimo.texto === texto && ultimo.analisis ? ultimo.analisis : await pedir({ tipo: 'analizar', texto });
    } catch {
      mostrarError('No pude revisar el mensaje, así que lo frené. Vuelve a intentarlo en un momento.');
      return;
    }
    abierto = false;
    activo = a.activo;
    ultimo = { texto, analisis: a };
    if (!a.activo || a.nivel === 'bajo') { aprobado = texto; reenviar(campo); return; }
    mostrarAviso(campo, texto, a);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || anfitrion.contains(e.target)) return;
    verificar(e, campoDe(e.target));
  }, true);
  document.addEventListener('click', (e) => {
    if (anfitrion.contains(e.target) || !e.target.closest?.(BOTON_ENVIAR)) return;
    verificar(e, e.target.closest('form')?.querySelector('textarea, [contenteditable="true"]') ?? ultimoCampo);
  }, true);
  document.addEventListener('submit', (e) => {
    verificar(e, e.target.querySelector?.('textarea, [contenteditable="true"]'));
  }, true);

  // ---------- 4. Reponer las fichas en lo que se ve ----------
  let pendiente = 0;
  async function reponer() {
    const nodos = [];
    const caminante = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = caminante.nextNode(); n; n = caminante.nextNode()) {
      FICHA.lastIndex = 0;
      if (FICHA.test(n.nodeValue) && !n.parentElement?.closest('textarea, [contenteditable], [data-locky-sin-reponer], script, style')) nodos.push(n);
    }
    if (!nodos.length) return;
    const fichas = [...new Set(nodos.flatMap((n) => n.nodeValue.match(FICHA)))];
    let originales;
    try { ({ originales } = await pedir({ tipo: 'reponer', fichas })); } catch { return; }
    for (const n of nodos) {
      const nuevo = n.nodeValue.replace(FICHA, (f) => originales?.[f] ?? f);
      if (nuevo !== n.nodeValue) n.nodeValue = nuevo;
    }
  }
  new MutationObserver(() => {
    clearTimeout(pendiente);
    pendiente = setTimeout(reponer, 400);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
