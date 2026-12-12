// Carga los datos públicos que usa el filtro, para las pruebas y las mediciones en Node.
import { readFileSync } from 'node:fs';

const leer = (ruta) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), 'utf8'));
export const cargarDatos = () => ({ ...leer('../datos/comunas.json'), nombres: leer('../datos/nombres.json'), palabras: leer('../datos/palabras.json') });
