// Huella · detector.js
// Corre en el navegador (o en Node) sin LLM y sin red: el mensaje nunca sale de aquí.
// La inteligencia viene de base.json, que la fábrica arma una vez con datos públicos.
//
//   analizar(texto, base)  -> { hallazgos, deducciones, riesgo }
//   aplicar(texto, hallazgos, decisiones) -> { texto, boveda }   (lo que sale al chatbot)
//   rellenar(respuesta, boveda) -> respuesta con los datos reales (solo en el navegador)
//
// Seis pasos: 1 normalizar · 2 identificadores · 3 pistas · 4 contexto · 5 combinar · 6 riesgo.

// ---------------------------------------------------------------------------
// 1. Normalizar: minúsculas, sin tildes, números dictados, "arroba"/"punto".
//    Guarda un mapa de cada carácter normalizado a su posición en el original,
//    para subrayar y reemplazar en el texto real.
// ---------------------------------------------------------------------------

const UNIDADES = { cero: 0, uno: 1, una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
const ESPECIALES = {
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23,
  veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
};
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };

function quitarTildes(c) {
  // ñ se vuelve n: las variantes de la base pasan por la misma función, así que igual calzan.
  return c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function normalizar(original) {
  let texto = "";
  const mapa = [];
  for (let i = 0; i < original.length; i++) {
    const n = quitarTildes(original[i]);
    for (const c of n) { texto += c; mapa.push(i); }
  }
  let doc = { texto, mapa, original };

  // "juan arroba gmail punto com" -> "juan@gmail.com"
  doc = reemplazar(doc, /\s+arroba\s+/g, () => "@");
  doc = reemplazar(doc, /(@[a-z0-9-]+)\s+punto\s+(com|cl|net|org|es|edu)\b/g, (m, a, b) => `${a}.${b}`);
  // números dictados: "nueve ocho siete seis cinco cuatro tres dos uno" -> "987654321"
  const dig = "(?:cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)";
  doc = reemplazar(doc, new RegExp(`\\b${dig}(?:[\\s,]+${dig}){6,}\\b`, "g"),
    (m) => m.split(/[\s,]+/).map((w) => UNIDADES[w]).join(""));
  // "setenta y cuatro" -> "74", "veintidos" -> "22"
  const dec = Object.keys(DECENAS).join("|");
  const esp = Object.keys(ESPECIALES).join("|");
  const uni = "uno|una|un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve";
  doc = reemplazar(doc, new RegExp(`\\b(${dec})(?:\\s+y\\s+(${uni}))?\\b`, "g"),
    (m, d, u) => String(DECENAS[d] + (u ? UNIDADES[u] : 0)));
  doc = reemplazar(doc, new RegExp(`\\b(${esp})\\b`, "g"), (m, e) => String(ESPECIALES[e]));
  // dígitos separados por espacios, puntos o guiones (teléfonos, RUT): "9 8765 4321" -> "987654321"
  doc = reemplazar(doc, /\d(?:[ .\-]?\d){7,9}(?:\s?-\s?[\dk])?/g, (m) => m.replace(/[ .]/g, "").replace(/\s/g, ""));
  return doc;
}

// Reemplaza en el texto normalizado y mantiene el mapa hacia el original.
function reemplazar(doc, re, fn) {
  let texto = "";
  const mapa = [];
  let ultimo = 0;
  for (const m of doc.texto.matchAll(re)) {
    const ini = m.index, fin = m.index + m[0].length;
    texto += doc.texto.slice(ultimo, ini);
    mapa.push(...doc.mapa.slice(ultimo, ini));
    const nuevo = fn(...m);
    texto += nuevo;
    const a = doc.mapa[ini], b = doc.mapa[fin - 1];
    for (let k = 0; k < nuevo.length; k++) mapa.push(k === nuevo.length - 1 ? b : a);
    ultimo = fin;
  }
  texto += doc.texto.slice(ultimo);
  mapa.push(...doc.mapa.slice(ultimo));
  return { texto, mapa, original: doc.original };
}

// Posición en el texto original de un tramo [ini, fin) del normalizado.
function aOriginal(doc, ini, fin) {
  return { inicio: doc.mapa[ini], fin: doc.mapa[fin - 1] + 1 };
}

// ---------------------------------------------------------------------------
// 2. Identificadores directos y casi-identificadores.
// ---------------------------------------------------------------------------

export function rutValido(rut) {
  const s = rut.replace(/[^0-9k]/gi, "").toLowerCase();
  if (s.length < 8 || s.length > 9) return false;
  const cuerpo = s.slice(0, -1), dv = s.slice(-1);
  let total = 0, mult = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    total += Number(cuerpo[i]) * mult;
    mult = mult === 7 ? 2 : mult + 1;
  }
  const r = 11 - (total % 11);
  return dv === (r === 11 ? "0" : r === 10 ? "k" : String(r));
}

function identificadores(doc, base) {
  const t = doc.texto;
  const out = [];
  const add = (tipo, ini, fin, extra = {}) => out.push({ tipo, directo: true, ini, fin, ...extra });

  for (const m of t.matchAll(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/g)) add("CORREO", m.index, m.index + m[0].length);
  for (const m of t.matchAll(/(?<![\w@])@[a-z0-9_.]{3,30}\b/g)) add("USUARIO", m.index, m.index + m[0].length);
  // Teléfono: el contexto decide entre teléfono y RUT cuando el número cabe en ambos.
  for (const m of t.matchAll(/(?<!\d)(?:\+?56)?(9\d{8}|[2-7]\d{8})(?!\d)/g)) {
    const antes = t.slice(Math.max(0, m.index - 20), m.index);
    if (/\brut\b/.test(antes)) continue;
    add("TELEFONO", m.index, m.index + m[0].length);
  }
  for (const m of t.matchAll(/(?<![\d])(\d{7,8})\s?-?\s?([\dk])(?![\dk\w])/g)) {
    if (rutValido(m[1] + m[2])) add("RUT", m.index, m.index + m[0].length);
  }
  for (const m of t.matchAll(/\b([b-df-hj-lp-tv-z]{4}|[a-z]{2})[\s-]?\d{2}(?:\d{2})?\b/g)) {
    // patente nueva (BCDF12) o antigua (AB1234), solo con contexto de auto para no confundir códigos
    const ctx = t.slice(Math.max(0, m.index - 30), m.index);
    if (/patente|auto|camioneta|moto|placa|vehiculo/.test(ctx)) add("PATENTE", m.index, m.index + m[0].length);
  }
  for (const m of t.matchAll(/\b(?:calle|avenida|av\.?|pasaje|psje\.?|villa|poblacion|pobl\.?|block|depto\.?|departamento)\s+[a-z0-9 .]{2,40}?\s(?:#|n[°º]?|numero)?\s?\d{1,5}\b/g)) {
    add("DIRECCION", m.index, m.index + m[0].length);
  }

  // Nombres: solo con contexto. Los que también son palabras comunes exigen mayúscula en el original.
  const nombres = new Set(base.nombres.propios);
  const ambiguos = new Set(base.nombres.ambiguos);
  const apellidos = new Set(base.nombres.apellidos);
  const esNombre = (w, ini) => {
    if (!(nombres.has(w) || ambiguos.has(w))) return false;
    if (ambiguos.has(w)) return /\p{Lu}/u.test(doc.original[doc.mapa[ini]] || "");
    return true;
  };
  const ctxNombre = [
    { re: /\b(?:me llamo|mi nombre es|soy la|soy el|habla|le escribe|te escribe)\s+([a-z]+)(?:\s+([a-z]+))?/dg },
    { re: /\b(?:mi|mis)\s+(?:hij[oa]s?|espos[oa]|marido|senora|pareja|mama|papa|niet[oa]|herman[oa]|jef[ea]|polol[oa]|amig[oa]|vecin[oa]|abuel[oa]|ti[oa]|prim[oa])\s+([a-z]+)(?:\s+([a-z]+))?/dg },
    { re: /\b(?:la|el)\s+(?:hij[oa]|niet[oa]|espos[oa]|mama|papa)\s+de\s+([a-z]+)(?:\s+([a-z]+))?/dg },
    { re: /(?:^|[.!\n]\s*)(?:gracias|saludos|atte|atentamente|carinos|besos|abrazos|slds|bendiciones)[,.!\s]+([a-z]+)(?:\s+([a-z]+))?\s*[.!]?\s*$/dg },
    { re: /\bsoy\s+([a-z]+)\s+([a-z]+)\b/dg, exigeApellido: true }, // "soy Ana Soto", no "soy rosa palida"
    { re: /\b([a-z]+)\s+([a-z]+)\b/dg, exigeApellido: true, exigeMayuscula: true }, // "Camila Fuentes" en cualquier parte
  ];
  for (const { re, exigeApellido, exigeMayuscula } of ctxNombre) {
    for (const m of t.matchAll(re)) {
      const [w1, w2] = [m[1], m[2]];
      const [i1] = m.indices[1];
      if (!esNombre(w1, i1)) continue;
      if (exigeMayuscula && !/\p{Lu}/u.test(doc.original[doc.mapa[i1]] || "")) continue;
      const w2Apellido = w2 && apellidos.has(w2);
      if (exigeApellido && !w2Apellido) continue;
      const fin = w2 && (w2Apellido || nombres.has(w2)) ? m.indices[2][1] : i1 + w1.length;
      if (!out.some((h) => h.tipo === "NOMBRE" && h.ini <= i1 && h.fin >= fin)) add("NOMBRE", i1, fin);
    }
  }

  // Casi-identificadores: un cargo en una institución con nombre o en una comuna chica apunta a 1-3 personas.
  const cargos = base.cargos.join("|");
  const inst = base.instituciones.join("|");
  const reCargo = new RegExp(
    `\\b(?:(?:el|la)\\s+)?(?:unic[oa]\\s+)?((?:${cargos})(?:\\s+de\\s+[a-z]+)?)\\s+(?:de|del|en)\\s+(?:la\\s+|el\\s+|los\\s+|las\\s+)?(${inst})(?:\\s+(?:de|del))?\\s+([a-z]+(?:\\s+[a-z]+){0,3})`, "dg");
  const femeninas = /^(?:junta|sala|clinica|parroquia|iglesia|capilla|municipalidad|muni|empresa|biblioteca|comisaria|compania|universidad|facultad|carrera|escuela|posta|botilleria|panaderia)/;
  const comunas = base.lugares.flatMap((l) => l.frases.map((f) => quitarTildes(f.split("=>")[0].trim())));
  const conectores = new Set(["y", "e", "o", "que", "pero", "porque", "me", "te", "se", "le", "lo", "la", "el", "en", "a", "con", "para", "por", "necesito", "quiero", "tengo", "estoy", "es", "y,"]);
  for (const m of t.matchAll(reCargo)) {
    const [iNombre] = m.indices[3];
    // El nombre de la institución: palabras con mayúscula en el original, o una comuna conocida.
    const palabras = [...m[3].matchAll(/[a-z]+/g)];
    let finNombre = iNombre;
    const comuna = comunas.find((c) => m[3].startsWith(c + " ") || m[3] === c);
    if (comuna) finNombre = iNombre + comuna.length;
    else {
      for (const [k, p] of palabras.entries()) {
        const ini = iNombre + p.index;
        if (k === 0 && /^(?:la|el|los|las)$/.test(p[0])) continue; // "de la Villa Las Araucarias"
        const mayus = /\p{Lu}/u.test(doc.original[doc.mapa[ini]] || "");
        if (!mayus || conectores.has(p[0])) break;
        finNombre = ini + p[0].length;
      }
    }
    if (finNombre > iNombre || /\bunic[oa]\b/.test(m[0])) {
      const cargoOrig = doc.original.slice(doc.mapa[m.indices[1][0]], doc.mapa[m.indices[1][1] - 1] + 1);
      const articulo = (m[0].match(/^(el|la)\s/) || [])[1];
      const generalizacion = `${articulo ? articulo + " " : ""}${cargoOrig} de ${femeninas.test(m[2]) ? "una" : "un"} ${m[2]}`;
      out.push({ tipo: "CARGO_UNICO", directo: false, casiId: true, ini: m.index, fin: finNombre > iNombre ? finNombre : m.index + m[0].length, generalizacion,
        revela: comuna ? "un cargo en una institución de una comuna: apunta a muy pocas personas" : "un cargo en una institución con nombre: apunta a muy pocas personas" });
    }
  }
  for (const m of t.matchAll(new RegExp(`\\b(?:el|la)\\s+unic[oa]\\s+[a-z]+(?:\\s+[a-z]+){0,3}\\s+(?:de|del|en)\\s+(?:la\\s+|el\\s+)?[a-z]+`, "g"))) {
    if (!out.some((h) => h.ini <= m.index && h.fin >= m.index + 5) && !/\bunic[oa]\s+(?:forma|manera|vez|problema|cosa|opcion|que)\b/.test(m[0])) {
      out.push({ tipo: "CARGO_UNICO", directo: false, casiId: true, ini: m.index, fin: m.index + m[0].length,
        generalizacion: doc.original.slice(doc.mapa[m.index], doc.mapa[m.index + m[0].length - 1] + 1).replace(/^(el|la)\s+[úu]nic[oa]\s+/i, "$1 "),
        revela: "«el/la único/a … de …»: te distingue de todos los demás" });
    }
  }
  for (const m of t.matchAll(/\b(?:alcalde|alcaldesa|gobernador|gobernadora|diputad[oa]|senador|senadora|concejal|concejala|rector|rectora|obispo)\s+(?:de|del|por)\s+[a-z]+(?:\s+[a-z]+){0,2}/g)) {
    out.push({ tipo: "CARGO_UNICO", directo: false, casiId: true, ini: m.index, fin: m.index + m[0].length, revela: "un cargo público único" });
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. Pistas de la base: frases (con tolerancia a 1 error en palabras largas,
//    y "*" como comodín de terminación) y patrones (regex sobre el normalizado).
// ---------------------------------------------------------------------------

function tokenizar(texto) {
  const toks = [];
  for (const m of texto.matchAll(/[a-z0-9@._-]+|[0-9]+/g)) toks.push({ w: m[0].replace(/[.,]+$/, ""), ini: m.index, fin: m.index + m[0].replace(/[.,]+$/, "").length });
  return toks;
}

function lev1(a, b) {
  // ¿distancia de edición <= 1? (incluye transponer dos letras vecinas)
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

function calzaToken(patron, w) {
  if (patron.startsWith("!")) return patron.slice(1) === w; // "!palabra": solo exacta (su vecina a 1 letra es otra palabra común)
  if (patron.endsWith("*")) return w.startsWith(patron.slice(0, -1));
  if (patron === w) return true;
  return patron.length >= 7 && lev1(patron, w);
}

let _compilada = null;
function compilar(base) {
  if (_compilada && _compilada.base === base) return _compilada;
  const frases = [];
  const patrones = [];
  for (const p of base.pistas) {
    for (const f of p.frases || []) {
      const [frase, gen] = f.split("=>").map((x) => x.trim());
      frases.push({ pista: p, toks: quitarTildes(frase).split(/\s+/), gen: gen ?? null });
    }
    for (const r of p.patrones || []) patrones.push({ pista: p, re: new RegExp(r, "g") });
  }
  for (const l of base.lugares) {
    const pista = { id: `lugar:${l.id}`, categoria: "lugar", sensible: false, revela: l.revela, generalizacion: l.generalizacion, tags: ["lugar", ...(l.tags || [])], chica: !!l.chica };
    for (const f of l.frases) {
      const [frase, gen] = f.split("=>").map((x) => x.trim());
      frases.push({ pista, toks: quitarTildes(frase).split(/\s+/), gen: gen ?? null });
    }
  }
  const excepciones = (base.excepciones || []).map((e) => ({ toks: quitarTildes(e.frase).split(/\s+/), anula: e.anula }));
  _compilada = { base, frases, patrones, excepciones };
  return _compilada;
}

function buscarFrases(toks, lista) {
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    for (const f of lista) {
      if (i + f.toks.length > toks.length) continue;
      let ok = true;
      for (let k = 0; k < f.toks.length && ok; k++) ok = calzaToken(f.toks[k], toks[i + k].w);
      if (ok) out.push({ f, ini: toks[i].ini, fin: toks[i + f.toks.length - 1].fin });
    }
  }
  return out;
}

function pistas(doc, base) {
  const c = compilar(base);
  const toks = tokenizar(doc.texto);
  const out = [];
  for (const { f, ini, fin } of buscarFrases(toks, c.frases)) out.push({ pista: f.pista, ini, fin, gen: f.gen });
  for (const { pista, re } of c.patrones) {
    re.lastIndex = 0;
    for (const m of doc.texto.matchAll(re)) out.push({ pista, ini: m.index, fin: m.index + m[0].length, valor: m[1] });
  }
  // Excepciones: "jardín botánico" no es un hijo en el jardín, "la U de Chile" no es estudiar.
  const exc = buscarFrases(toks, c.excepciones);
  return out.filter((h) => !exc.some((e) => e.ini < h.fin && h.ini < e.fin && (e.f.anula === "*" || e.f.anula.includes(h.pista.id))));
}

// ---------------------------------------------------------------------------
// 4. Contexto: negación, otra persona, hipótesis, mascota. Mira hacia atrás
//    dentro de la misma frase (hasta 6 palabras, sin cruzar . ; ! ? ni "pero").
// ---------------------------------------------------------------------------

const PARIENTE = "mama|mami|mamita|papa|papi|papito|madre|padre|hij(?:it)?[oa]|herman(?:it)?[oa]|abuel(?:it)?[oa]|espos[oa]|marido|senora|pareja|polol[oa]|ti[oa]|prim[oa]|suegr[oa]|amig[oa]|vecin[oa]|jef[ea]|companer[oa]|niet[oa]|cunad[oa]";

function contexto(doc, h) {
  const antes = doc.texto.slice(Math.max(0, h.ini - 60), h.ini);
  const frase = antes.split(/[.;!?\n]|\bpero\b/).pop();
  const ventana = frase.split(/\s+/).filter(Boolean).slice(-6).join(" ");
  // Mascota: en toda la oración ("mi perro tiene diabetes y el veterinario le dio insulina").
  if (/\b(?:mi|su|tu|el|la)\s+(?:perro|perra|gato|gata|mascota|perrit[oa]|gatit[oa])\b|\bveterinari[oa]\b/.test(frase)) return { factor: 0, nota: "habla de una mascota" };
  if (/\b(?:no|nunca|tampoco|ni|ya no|sin)\b(?:\s+\w+){0,2}$/.test(ventana)) return { factor: 0.2, nota: "negado («no …»): pesa poco" };
  if (/\b(?:si alguien|que pasa si|en caso de|supongamos|hipoteticamente|por curiosidad|para un trabajo|para una tarea|una persona que|alguien que)\b/.test(ventana)) {
    return { factor: 0.4, nota: "hipotético: pesa menos" };
  }
  // Tema de estudio o consulta general, no un dato propio ("un trabajo sobre la diabetes en Chile").
  if (/\b(?:un trabajo|una tarea|un informe|una investigacion|informacion|datos|estadisticas?)\s+(?:para\s+\S+(?:\s+\S+)?\s+)?(?:sobre|de|acerca de)\s+(?:la|el|los|las)?\s*$/.test(frase)
      || /\b(?:sobre|acerca de)\s+(?:la|el|los|las)\s*$/.test(ventana)) {
    return { factor: 0.4, nota: "es un tema, no un dato tuyo: pesa menos" };
  }
  // "mi mamá tiene diabetes" es de otra persona. No aplica si el dato vuelve a quien escribe
  // ("mi nieta me instaló la app"), ni a familia/rutina ("dejar a mi hijo en el jardín" sí habla de ti).
  const propio = /^(?:me|nos)\b/.test(doc.texto.slice(h.ini, h.fin)) || /\b(?:me|nos)\s*$/.test(ventana);
  // De otra persona: un pariente es el sujeto de la oración y, después de nombrarlo, no vuelve la primera persona.
  const mPariente = [...frase.matchAll(new RegExp(`\\b(?:mi|mis|su|sus|un|una)\\s+(?:${PARIENTE})s?\\b`, "g"))].pop();
  const deOtro = !!mPariente && !/\b(?:yo|tengo|estoy|soy|me|nos|sufro|padezco)\b/.test(frase.slice(mPariente.index + mPariente[0].length));
  const categoriaPersonal = !["familia", "geolocalizacion", "digital", "edad"].includes(h.pista?.categoria);
  if (deOtro && !propio && categoriaPersonal) {
    return { factor: 0.5, nota: "es de otra persona: igual es un dato suyo (y de tu familia)", tercero: true };
  }
  return { factor: 1, nota: null };
}

// ---------------------------------------------------------------------------
// 5. Combinar: reglas que la fábrica destiló de lo que una IA deduce al juntar pistas.
// ---------------------------------------------------------------------------

function combinar(hallazgos, base) {
  const presentes = new Map(); // tag -> hallazgos
  for (const h of hallazgos) {
    if (h.factor < 0.5) continue; // lo negado o hipotético no arma deducciones
    for (const tag of h.tags || []) {
      if (!presentes.has(tag)) presentes.set(tag, []);
      presentes.get(tag).push(h);
    }
    if (h.valorNum != null && h.tags?.includes("anos_trabajados") && h.valorNum >= 25) {
      if (!presentes.has("trabajo_largo")) presentes.set("trabajo_largo", []);
      presentes.get("trabajo_largo").push(h);
    }
  }
  const deducciones = [];
  for (const r of base.reglas) {
    const todas = r.todas || [];
    const alguna = r.alguna || [];
    const okTodas = todas.every((t) => presentes.has(t));
    const deAlguna = alguna.filter((t) => presentes.has(t));
    if (!okTodas || deAlguna.length < (r.minimo_alguna ?? (alguna.length ? 1 : 0))) continue;
    const usados = [...new Set([...todas, ...deAlguna].flatMap((t) => presentes.get(t)))];
    deducciones.push({ id: r.id, deduce: r.deduce, categoria: r.categoria, sensible: !!r.sensible, peso: r.peso, rara: !!r.rara,
      pistas: usados.map((h) => h.texto) });
  }
  return deducciones;
}

// ---------------------------------------------------------------------------
// 6. Riesgo: puntaje 0-100, banda de "a cuántas personas apunta" y semáforo.
// ---------------------------------------------------------------------------

function riesgo(hallazgos, deducciones, base) {
  const P = base.pesos, U = base.umbrales;
  const razones = [];
  const directos = hallazgos.filter((h) => h.directo);
  const casi = hallazgos.filter((h) => h.casiId);
  // Por categoría cuenta la pista más fuerte (dos comunas no son el doble de lugar).
  const porCat = new Map();
  for (const h of hallazgos) {
    if (h.directo || h.casiId) continue;
    const aporte = (h.peso ?? P[h.categoria] ?? 0.1) * h.factor;
    if (!porCat.has(h.categoria) || porCat.get(h.categoria) < aporte) porCat.set(h.categoria, aporte);
  }
  const aportes = [...porCat.values(), ...deducciones.map((d) => d.peso)];
  let resto = 1;
  for (const a of aportes) resto *= 1 - Math.min(0.95, a);
  let puntaje = Math.round(100 * (1 - resto));
  const sensibles = hallazgos.some((h) => h.sensible && h.factor >= 0.5) || deducciones.some((d) => d.sensible);
  const rara = deducciones.some((d) => d.rara) || hallazgos.some((h) => h.chica && h.factor >= 0.5);
  const categorias = [...porCat.entries()].filter(([, a]) => a >= 0.1).map(([c]) => c);

  let nivel = "verde";
  if (directos.length) { nivel = "rojo"; razones.push(`Tiene datos que te identifican directo (${[...new Set(directos.map((d) => d.tipo))].join(", ")}): se cambian por marcadores.`); puntaje = Math.max(puntaje, 95); }
  if (casi.length) { nivel = "rojo"; razones.push("Nombras un cargo o rol que tienen muy pocas personas."); puntaje = Math.max(puntaje, 85); }
  if (nivel !== "rojo") {
    if (puntaje >= U.rojo || (sensibles && puntaje >= U.rojo_con_sensible) || (rara && categorias.length >= 3)) nivel = "rojo";
    else if (puntaje >= U.amarillo || sensibles) nivel = "amarillo";
  }
  if (deducciones.length) razones.push(`Juntas, tus pistas dicen: ${deducciones.map((d) => d.deduce).join("; ")}.`);
  if (sensibles) razones.push("Incluye datos sensibles (Ley 21.719, art. 2 g).");

  // Banda de cuántas personas: sin cifras inventadas. Si la base trae proporciones con fuente, se calcula k.
  let banda;
  if (directos.length || casi.length) banda = "una persona o casi";
  else if ((rara && categorias.length >= 3) || categorias.length >= 5) banda = "pocas personas (decenas o menos)";
  else if (categorias.length >= 3) banda = "un grupo acotado (cientos a miles)";
  else if (categorias.length >= 1) banda = "mucha gente";
  else banda = "no encontramos pistas conocidas";
  const k = estimarK(hallazgos, base);

  if (nivel === "verde") razones.push(categorias.length ? "Pistas leves: no interrumpimos." : "No encontramos pistas conocidas (no significa que sea anónimo).");
  return { nivel, puntaje, banda, k, razones, categorias };
}

function estimarK(hallazgos, base) {
  // k = población(lugar) × Π proporción(atributo), solo si TODO tiene fuente. Si no, null.
  const tabla = base.proporciones || {};
  const lugar = hallazgos.find((h) => h.categoria === "lugar" && tabla[h.pistaId]?.poblacion);
  if (!lugar) return null;
  let k = tabla[lugar.pistaId].poblacion;
  const fuentes = [tabla[lugar.pistaId].fuente];
  for (const h of hallazgos) {
    if (h === lugar || h.directo || h.factor < 0.5) continue;
    const p = tabla[h.pistaId];
    if (!p?.proporcion) return null;
    k *= p.proporcion;
    fuentes.push(p.fuente);
  }
  return { k: Math.max(1, Math.round(k)), fuentes, supuesto: "independencia entre atributos (subestima si van juntos)" };
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

export function analizar(texto, base) {
  const doc = normalizar(texto);
  const crudos = [];
  for (const h of identificadores(doc, base)) crudos.push({ ...h, prioridad: h.directo ? 3 : 2 });
  for (const h of pistas(doc, base)) crudos.push({ ...h, prioridad: 1 });
  // Sin solaparse: gana el más prioritario y luego el más largo.
  crudos.sort((a, b) => b.prioridad - a.prioridad || (b.fin - b.ini) - (a.fin - a.ini));
  const tomados = [];
  for (const h of crudos) {
    const choca = tomados.find((t) => h.ini < t.fin && t.ini < h.fin);
    if (!choca) tomados.push(h);
    // Una pista dentro de otra ("turno de noche" dentro de "salgo del turno de noche a las 8") no se reemplaza,
    // pero sí cuenta para las reglas de combinación y el puntaje.
    else if (h.pista && choca.pista && h.pista.id !== choca.pista.id && h.ini >= choca.ini && h.fin <= choca.fin) tomados.push({ ...h, anidado: true });
  }
  tomados.sort((a, b) => a.ini - b.ini);

  const contadores = {};
  const hallazgos = tomados.map((h) => {
    const pos = aOriginal(doc, h.ini, h.fin);
    const textoOrig = texto.slice(pos.inicio, pos.fin);
    if (h.directo) {
      contadores[h.tipo] = (contadores[h.tipo] || 0) + 1;
      return { tipo: h.tipo, directo: true, categoria: "identidad", texto: textoOrig, ...pos, factor: 1,
        revela: "te identifica directamente", marcador: `[${h.tipo}_${contadores[h.tipo]}]`, sugerencia: "marcador" };
    }
    if (h.casiId) {
      contadores.CARGO = (contadores.CARGO || 0) + 1;
      return { tipo: "CARGO_UNICO", casiId: true, categoria: "identidad", texto: textoOrig, ...pos, factor: 1, revela: h.revela,
        generalizacion: h.generalizacion || "mi trabajo", marcador: `[CARGO_${contadores.CARGO}]`, sugerencia: "generalizar", tags: ["casi_id"] };
    }
    const p = h.pista;
    const ctx = contexto(doc, h);
    return {
      tipo: "PISTA", pistaId: p.id, categoria: p.categoria, sensible: !!p.sensible, chica: !!p.chica,
      texto: textoOrig, ...pos, revela: p.revela, generalizacion: h.gen ?? p.generalizacion ?? null, peso: p.peso, anidado: !!h.anidado,
      tags: p.tags || [], valorNum: h.valor != null && /^\d+$/.test(h.valor) ? Number(h.valor) : null,
      factor: ctx.factor, nota: ctx.nota, tercero: !!ctx.tercero,
      sugerencia: ctx.factor < 0.5 ? "mantener" : (h.gen ?? p.generalizacion) ? "generalizar" : (p.sensible ? "quitar" : "mantener"),
    };
  }).filter((h) => h.factor > 0 || h.directo);

  const deducciones = combinar(hallazgos, base);
  return { hallazgos, deducciones, riesgo: riesgo(hallazgos, deducciones, base) };
}

// decisiones: { [indice]: "quitar" | "generalizar" | "mantener" | "marcador" }; por defecto, la sugerencia.
export function aplicar(texto, hallazgos, decisiones = {}) {
  const boveda = {};
  let salida = "";
  let ultimo = 0;
  // Mayúscula solo si el reemplazo queda al inicio de una oración (no por ser nombre propio: "Biotren" -> "transporte público").
  const mayus = (nuevo, inicio) => {
    const previo = texto.slice(0, inicio).trimEnd();
    return nuevo && (previo === "" || /[.!?¿¡\n]$/.test(previo)) ? nuevo[0].toUpperCase() + nuevo.slice(1) : nuevo;
  };
  hallazgos.forEach((h, i) => {
    if (h.anidado || h.inicio < ultimo) return;
    const d = decisiones[i] ?? h.sugerencia;
    salida += texto.slice(ultimo, h.inicio);
    if (d === "marcador" || (h.directo && d !== "mantener")) { salida += h.marcador; boveda[h.marcador] = h.texto; }
    else if (d === "generalizar" && h.generalizacion) salida += mayus(h.generalizacion, h.inicio);
    else if (d === "quitar") salida += "";
    else salida += h.texto;
    ultimo = h.fin;
  });
  salida += texto.slice(ultimo);
  salida = salida.replace(/[ \t]{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").replace(/,\s*,/g, ",").trim();
  return { texto: salida, boveda };
}

export function rellenar(respuesta, boveda) {
  return respuesta.replace(/\[[A-Z]+_\d+\]/g, (m) => boveda[m] ?? m);
}
