// Corre en cualquier página. Cuando envías un formulario, mira QUÉ pedía (el tipo y la etiqueta de cada campo que
// llenaste), nunca lo que escribiste. Según el nivel elegido en la ventana de Locky, lo anota solo y avisa corto,
// pregunta, o solo avisa. No frena el envío ni cambia nada en la página. Cada tarjeta sale una vez y se va sola.
// La clasificación y la decisión se toman en el trabajo de fondo de la extensión (src/flujo.js), no en internet.
(() => {
  if (window.top !== window || document.documentElement.dataset.lockyFormularios) return;
  document.documentElement.dataset.lockyFormularios = '1';

  const NOMBRES = { rut: 'RUT', correo: 'correo', telefono: 'teléfono', nombre: 'nombre', fecha: 'fecha de nacimiento', direccion: 'dirección', tarjeta: 'tarjeta', cuenta: 'una contraseña (creaste o usaste una cuenta)', consentimiento: 'tu aceptación de sus condiciones' };
  const pedir = (mensaje) => chrome.runtime.sendMessage(mensaje).catch(() => ({}));

  const etiquetaDe = (campo) => {
    const propia = campo.labels?.[0]?.textContent ?? campo.closest('label')?.textContent ?? '';
    return `${campo.name} ${campo.id} ${campo.placeholder ?? ''} ${campo.getAttribute('aria-label') ?? ''} ${propia}`.replace(/\s+/g, ' ').slice(0, 200);
  };
  // Lo que sale de la página hacia la extensión: la forma del formulario. El valor se usa solo para saber si hay algo.
  const describir = (formulario) => [...formulario.querySelectorAll('input, textarea, select')].slice(0, 200).map((campo) => ({
    type: campo.type ?? campo.tagName.toLowerCase(),
    autocomplete: campo.autocomplete ?? '',
    pistas: etiquetaDe(campo),
    lleno: campo.type === 'checkbox' ? false : Boolean(String(campo.value ?? '').trim()),
    marcado: campo.type === 'checkbox' && campo.checked,
  }));

  let tarjeta = null;
  function preguntar({ sitio, clases, modo = 'preguntar' }) {
    if (!clases?.length) return;
    tarjeta?.remove();
    tarjeta = document.createElement('div');
    // Cada tarjeta se cierra a sí misma: el reloj de una vieja no puede llevarse a la nueva.
    const esta = tarjeta;
    const sombra = tarjeta.attachShadow({ mode: 'closed' });
    const estilo = document.createElement('style');
    estilo.textContent = `
      :host { all: initial; }
      * { box-sizing: border-box; letter-spacing: -.011em; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
      .caja { position: fixed; right: 16px; top: 16px; z-index: 2147483647; width: min(360px, calc(100vw - 32px)); background: #fff; color: #18181b;
        border: 1px solid #e4e4e7; border-radius: 16px; box-shadow: 0 12px 40px rgba(24,24,27,.12); padding: 16px; font-size: 14px; line-height: 1.45; }
      b { display: flex; align-items: center; gap: 6px; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 15px; margin-bottom: 6px; }
      b::before { content: ""; width: 10px; height: 10px; border-radius: 3px; background: #34d399; box-shadow: 0 0 0 3px #18181b; margin: 3px; flex: none; }
      p { margin: 0 0 12px; }
      button { font-size: 14px; font-weight: 500; border-radius: 12px; padding: 8px 12px; border: 1px solid #e4e4e7; background: #fff; color: #18181b; cursor: pointer; margin-right: 6px; }
      button.si { background: #18181b; color: #fff; border-color: #18181b; }
      small { display: block; margin-top: 10px; color: #71717a; font-size: 12px; }
      button:hover { background: #f4f4f5; }
      button.si:hover { background: #18181b; opacity: .9; }
      button.enlace { border-color: transparent; background: none; color: #71717a; padding: 8px 4px; font-size: 13px; }
      button.enlace:hover { color: #18181b; background: none; text-decoration: underline; }
      button.deshacer { margin: 0; }
      button.cerrar { position: absolute; top: 8px; right: 8px; margin: 0; width: 28px; height: 28px; padding: 0; border-color: transparent; background: none; color: #a1a1aa; font-size: 18px; line-height: 1; }
      button.cerrar:hover { background: #f4f4f5; color: #18181b; }
      button:focus-visible { outline: 2px solid #3b82f6; outline-offset: 2px; }
      .caja.breve { padding: 12px 14px; font-size: 13px; }
      .caja.breve b { font-size: 13.5px; font-weight: 500; padding-right: 28px; }
      .caja.breve p { margin: 0 0 8px; color: #52525b; }
      .caja.breve.agregado b::before { background: #34d399; }
      .caja.breve.avisar b::before { background: #fbbf24; }`;
    // modo: 'preguntar' (tarjeta con la pregunta), 'agregado' (ya se anotó: confirmación corta con Deshacer) o
    // 'avisar' (aviso corto con Anotar). Las cortas llevan la clase "breve" y van abajo, donde tapan menos.
    const breve = modo !== 'preguntar';
    // En las cortas, nombres cortos.
    const CORTOS = { cuenta: 'contraseña', consentimiento: 'aceptación de condiciones' };
    const lista = clases.map((c) => (breve && CORTOS[c]) || NOMBRES[c] || c).join(', ');
    const crear = (etiqueta, texto, clase) => { const el = document.createElement(etiqueta); el.textContent = texto; if (clase) el.className = clase; return el; };
    const caja = crear('div', '', breve ? `caja breve ${modo}` : 'caja');
    if (breve) caja.style.cssText = 'top: auto; bottom: 16px; width: min(320px, calc(100vw - 32px));';
    caja.setAttribute('role', breve ? 'status' : 'dialog');
    caja.setAttribute('aria-label', 'Locky: tu registro de empresas');
    const titulo = crear('b', breve ? `Locky · ${sitio}` : `Locky · le diste datos a ${sitio}`);
    const texto = crear('p', modo === 'agregado' ? `Anotado en tu registro: ${lista}.` : modo === 'avisar' ? `Este sitio se llevó: ${lista}.` : `Este sitio se llevó: ${lista}. ¿Lo agrego a tu registro?`);
    const botones = [];

    // Se va sola: 7 segundos las cortas, 20 la pregunta. Con el mouse encima espera. Si la pregunta se va sin
    // respuesta, queda en la ventana de Locky (y en el número del ícono), no vuelve a salir en la página.
    let reloj = 0;
    let despidiendose = false;
    const cerrar = () => { clearTimeout(reloj); esta.remove(); if (tarjeta === esta) tarjeta = null; };
    const irse = (ms) => { clearTimeout(reloj); reloj = setTimeout(cerrar, ms); };
    const despedir = (frase) => { despidiendose = true; botones.forEach((b) => b.remove()); nota?.remove(); texto.textContent = frase; irse(2500); };
    const boton = (rotulo, clase, alApretar) => { const b = crear('button', rotulo, clase); b.addEventListener('click', alApretar); botones.push(b); return b; };
    let nota = null;

    if (modo === 'agregado') {
      boton('Deshacer', 'deshacer', async () => { await pedir({ tipo: 'formulario-respuesta', deshacer: true }); despedir('Listo, deshecho: no quedó anotado.'); });
    } else {
      boton(breve ? 'Anotar' : 'Agregar al registro', 'si', async () => {
        const r = await pedir({ tipo: 'formulario-respuesta', agregar: true });
        despedir(r.empresas > 1 ? `Anotado. Ya hay ${r.empresas} empresas en tu registro.` : 'Anotado. Desde el tablero de Locky puedes pedirle que elimine tus datos.');
      });
      if (!breve) {
        boton('No', 'no', () => { pedir({ tipo: 'formulario-respuesta', agregar: false }); cerrar(); });
        boton('No preguntar más aquí', 'enlace', () => { pedir({ tipo: 'formulario-respuesta', agregar: false, callar: true }); despedir('Hecho: no pregunto más en este sitio. Se cambia en la ventana de Locky.'); });
        nota = crear('small', 'Locky anota qué clase de dato fue y la fecha, nunca el dato. Queda solo en este equipo.');
      }
    }
    const equis = crear('button', '×', 'cerrar');
    equis.setAttribute('aria-label', 'Cerrar');
    equis.addEventListener('click', cerrar);
    if (breve) botones.push(equis);
    caja.append(titulo, texto, ...botones, ...(nota ? [nota] : []));
    caja.addEventListener('mouseenter', () => { if (!despidiendose) clearTimeout(reloj); });
    caja.addEventListener('mouseleave', () => { if (!despidiendose) irse(breve ? 4000 : 10000); });
    irse(breve ? 7000 : 20000);
    // Se da por vista si alcanzó a estar un rato en pantalla; si la página cambió antes, sale en la siguiente.
    setTimeout(() => { if (tarjeta === esta) pedir({ tipo: 'formulario-visto' }); }, 2000);
    sombra.append(estilo, caja);
    document.documentElement.append(tarjeta);
  }

  // Al enviar: se avisa al fondo y, si la página sigue aquí (formularios que no recargan), la tarjeta sale enseguida.
  // Si la página cambia, sale en la página siguiente del mismo sitio. El título va para que el fondo pueda ofrecer
  // leer la política cuando la página es una (marca el ícono; no se guarda).
  document.addEventListener('submit', (evento) => {
    if (!(evento.target instanceof HTMLFormElement)) return;
    pedir({ tipo: 'formulario', campos: describir(evento.target) }).then((r) => {
      if (r.clases?.length) setTimeout(() => pedir({ tipo: 'formulario-hay' }).then(preguntar), 900);
    });
  }, true);
  pedir({ tipo: 'formulario-hay', titulo: document.title.slice(0, 200) }).then(preguntar);
})();
