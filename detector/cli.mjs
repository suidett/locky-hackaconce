// Puente para Python: lee {"textos": [...]} por stdin y devuelve el análisis y el texto protegido de cada uno.
// Uso: echo '{"textos":["hola"]}' | node cli.mjs [base.json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analizar, aplicar } from "./detector.js";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const base = JSON.parse(fs.readFileSync(process.argv[2] || path.join(aqui, "base.json"), "utf8"));
const entrada = JSON.parse(fs.readFileSync(0, "utf8"));
const salida = entrada.textos.map((texto) => {
  const t0 = performance.now();
  const r = analizar(texto, base);
  const ms = performance.now() - t0;
  return { ...r, protegido: aplicar(texto, r.hallazgos).texto, ms };
});
process.stdout.write(JSON.stringify(salida));
