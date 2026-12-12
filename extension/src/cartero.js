// La carta lista para enviar, dentro del cajón de la solicitud del tablero. Agrega cuatro campos (para quién, tu
// nombre, tu RUT, tu correo) y dos botones que abren Gmail u Outlook con el mensaje ya redactado: solo queda apretar
// enviar. Lo que se escribe aquí NO se guarda: vive mientras el tablero está abierto y se usa solo para armar la
// carta. Locky no envía el correo ni entra a la cuenta: abre la ventana de redacción del servicio.
// Todo se crea desde este archivo: #mis-datos y los botones .a-gmail y .a-outlook (el diseño los viste).
import { CORREOS, completarCarta, enlaceRedactar, loQueFalta, pareceCorreo } from './correo.js';

const crear = (etiqueta, texto, clase) => {
  const el = document.createElement(etiqueta);
  if (texto !== undefined) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
};

export function ponerCartero() {
  const cajon = document.getElementById('solicitud');
  const cuadro = document.getElementById('solicitud-texto');
  const porCorreo = document.getElementById('por-correo');
  const estado = document.getElementById('copiado');
  if (!cajon || !cuadro || !porCorreo) return;

  const datos = { para: '', nombre: '', rut: '', correo: '' };
  let plantilla = '';
  const CAMPOS = [
    ['para', 'Para (correo de la empresa)', 'email', 'privacidad@empresa.cl', 'off'],
    ['nombre', 'Tu nombre completo', 'text', '', 'name'],
    ['rut', 'Tu RUT', 'text', '12.345.678-5', 'off'],
    ['correo', 'Tu correo, para la respuesta', 'email', '', 'email'],
  ];
  const caja = crear('div', undefined, 'mis-datos');
  caja.id = 'mis-datos';
  // Mínimo para que se lea bien mientras el diseño no lo vista.
  caja.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; margin: 0 0 12px;';
  const entradas = {};
  for (const [clave, rotulo, tipo, ejemplo, autocompletar] of CAMPOS) {
    const etiqueta = crear('label', rotulo, 'dato');
    etiqueta.style.cssText = 'display: grid; gap: 4px; font-size: 13px;';
    const entrada = crear('input');
    entrada.type = tipo; entrada.placeholder = ejemplo; entrada.autocomplete = autocompletar; entrada.dataset.clave = clave;
    entrada.addEventListener('input', () => { datos[clave] = entrada.value; if (clave === 'para') porCorreo.dataset.para = pareceCorreo(entrada.value) ? entrada.value.trim() : ''; else aplicar(); });
    etiqueta.append(entrada);
    entradas[clave] = entrada;
    caja.append(etiqueta);
  }
  const nota = crear('p', 'Locky no guarda estos datos: se usan solo para armar esta carta y se van al cerrar el tablero.', 'chico');
  nota.style.gridColumn = '1 / -1';
  caja.append(nota);
  cuadro.before(caja);

  // La carta siempre se arma desde la plantilla con corchetes, para poder corregir un dato sin escribir todo de nuevo.
  const aplicar = () => { cuadro.value = completarCarta(plantilla, datos); };
  // Si la persona corrige la carta a mano, lo corregido pasa a ser la base.
  cuadro.addEventListener('input', () => { plantilla = cuadro.value; });
  // Cada vez que el tablero abre el cajón con una carta nueva: se toma como plantilla y se completa con lo ya escrito.
  const alAbrir = () => {
    if (cajon.hidden) return;
    plantilla = cuadro.value;
    datos.para = porCorreo.dataset.para ?? '';
    entradas.para.value = datos.para;
    aplicar();
  };
  new MutationObserver(alAbrir).observe(cajon, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(alAbrir).observe(document.getElementById('solicitud-titulo'), { childList: true, characterData: true, subtree: true });

  const cartaEscrita = () => {
    const m = cuadro.value.match(/^Asunto: (.*)\n+([\s\S]*)$/);
    return m ? { asunto: m[1], cuerpo: m[2] } : { asunto: 'Solicitud de eliminación de datos personales', cuerpo: cuadro.value };
  };
  const abrirEn = (servicio) => {
    const falta = loQueFalta(cuadro.value);
    if (falta.length) {
      estado.textContent = `Falta completar: ${falta.join(', ')}.`;
      (Object.values(entradas).find((e) => e.dataset.clave !== 'para' && !e.value.trim()) ?? cuadro).focus();
      return;
    }
    if (!pareceCorreo(datos.para)) {
      estado.textContent = 'Falta el correo de la empresa. Suele estar al final de su política de privacidad.';
      entradas.para.focus();
      return;
    }
    window.open(enlaceRedactar(servicio, datos.para, cartaEscrita()), '_blank', 'noopener');
    estado.textContent = `Se abrió ${CORREOS[servicio].nombre} con la carta escrita. Revísala, aprieta enviar y vuelve a marcar «Ya la envié».`;
  };
  const botones = [];
  for (const servicio of ['gmail', 'outlook']) {
    const b = crear('button', `Abrir en ${CORREOS[servicio].nombre}`, `a-${servicio}${servicio === 'gmail' ? ' fuerte' : ''}`);
    b.type = 'button';
    b.addEventListener('click', () => abrirEn(servicio));
    botones.push(b);
  }
  // Gmail pasa a ser el botón principal; el de siempre queda para quien usa un programa de correo.
  porCorreo.before(...botones);
  porCorreo.classList.remove('fuerte');
  porCorreo.textContent = 'Abrir en otro programa';
}
