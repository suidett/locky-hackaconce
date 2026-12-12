// Atiende lo que pide la página (contenido.js). Lo usan igual la extensión (fondo.js) y la página de prueba.
import { analizar } from './analizar.js';
import { abrirFichas, anotar, estaActivo, guardarFichas } from './boveda.js';
import { PATRON_FICHA } from './proponer.js';

const TIPOS = ['rut', 'correo', 'telefono', 'nombre', 'edad', 'comuna', 'oficio', 'sexo', 'salud', 'religion', 'politica', 'origen', 'sexualidad', 'economica', 'unico', 'rol', 'fecha', 'direccion', 'documento', 'tarjeta'];
const ACCIONES = ['general', 'igual', 'cancelar', 'paso'];

// cargarDatos: de dónde sale datos/comunas.json (cambia entre la extensión y la página de prueba).
export function crearManejador(cargarDatos) {
  let datos = null;
  return async function manejar(m) {
    if (m?.tipo === 'analizar') {
      if (!(await estaActivo())) return { activo: false };
      datos ??= await cargarDatos();
      return { activo: true, ...analizar(String(m.texto ?? '').slice(0, 20_000), datos) };
    }
    if (m?.tipo === 'decidir') {
      if (!ACCIONES.includes(m.accion)) return {};
      if (m.accion === 'general') {
        // Solo se guardan fichas con forma de ficha: la página no puede meter cualquier cosa en la bóveda.
        const limpias = Object.fromEntries(Object.entries(m.fichas ?? {}).filter(([f]) => new RegExp(`^${PATRON_FICHA.source}$`).test(f)).slice(0, 50));
        await guardarFichas(limpias);
      }
      // Lo que se anota: clases de dato, sitio, fecha y qué se hizo. Ningún valor.
      await anotar({
        fecha: Date.now(),
        sitio: String(m.sitio ?? '').slice(0, 100),
        tipos: (Array.isArray(m.tipos) ? m.tipos : []).filter((t) => TIPOS.includes(t)),
        nivel: ['alto', 'medio', 'bajo'].includes(m.nivel) ? m.nivel : 'bajo',
        apunta: String(m.apunta ?? '').slice(0, 60),
        accion: m.accion,
      });
      return {};
    }
    if (m?.tipo === 'reponer') {
      return { originales: await abrirFichas((Array.isArray(m.fichas) ? m.fichas : []).map(String)) };
    }
    return {};
  };
}
