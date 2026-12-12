// Busca en un texto lo que puede delatar a una persona. Todo corre en el navegador: aquí no hay ninguna llamada a internet.
// Hay dos clases de hallazgo:
//   directo: identifica solo (RUT, correo, teléfono, nombre). Se cambia por una ficha como [RUT_a3f].
//   pista:   sola no dice nada (edad, comuna, oficio, sexo, salud), pero varias juntas apuntan a pocas personas.

// Mismo largo que el original, sin tildes y en minúsculas: así las posiciones calzan con el texto de la persona.
export const plano = (texto) => texto.split('').map((c) => (c.normalize('NFD')[0] ?? c).toLowerCase()).join('');

export const REGIONES = {
  1: 'de Tarapacá', 2: 'de Antofagasta', 3: 'de Atacama', 4: 'de Coquimbo', 5: 'de Valparaíso', 6: "de O'Higgins", 7: 'del Maule',
  8: 'del Biobío', 9: 'de La Araucanía', 10: 'de Los Lagos', 11: 'de Aysén', 12: 'de Magallanes', 13: 'Metropolitana',
  14: 'de Los Ríos', 15: 'de Arica y Parinacota', 16: 'de Ñuble',
};
export const regionDe = (codigo) => Math.floor(Number(codigo) / 1000);

// Oficios que se reconocen, con la rama del Censo a la que pertenecen (el número es la posición en datos.ramas).
// La forma femenina o masculina de la palabra también es una pista del sexo.
const OFICIOS = [
  [13, 'profesora|educadora|maestra de escuela|parvularia', 'm'], [13, 'profesor|docente|educador', 'h'],
  [2, 'enfermera|doctora|matrona|medica|kinesiologa|psicologa|odontologa', 'm'], [2, 'enfermero|doctor|medico|matron|kinesiologo|psicologo|dentista|paramedico|tens', 'h'],
  [14, 'minera', 'm'], [14, 'minero', 'h'],
  [9, 'funcionaria municipal|funcionaria publica|carabinera|concejala|alcaldesa', 'm'], [9, 'funcionario municipal|funcionario publico|carabinero|concejal|alcalde|militar', 'h'],
  [10, 'temporera|agricultora', 'm'], [10, 'temporero|agricultor|pescador|ganadero', 'h'],
  [11, 'vendedora|comerciante|almacenera|cajera', 'm'], [11, 'vendedor|almacenero|cajero', 'h'],
  [12, 'albanil|maestro constructor|electricista|gasfiter|carpintero', 'h'],
  [22, 'chofer|camionero|taxista|conductor de micro', 'h'],
  [1, 'garzona|cocinera', 'm'], [1, 'garzon|cocinero', 'h'],
  [8, 'abogada|contadora|arquitecta|veterinaria', 'm'], [8, 'abogado|contador|arquitecto|veterinario', 'h'],
  [16, 'periodista|programadora', 'm'], [16, 'programador', 'h'],
  // El oficio dicho con otras palabras. Aquí la palabra no dice el sexo.
  [13, 'hago clases|doy clases|jef[ae] de utp|profes?'],
  [2, 'trabajo en (?:la |el |un |una )?(?:posta|hospital|consultorio|cesfam|clinica)'],
  [9, 'trabajo en la municipalidad|funcionari[ao]s?'],
  [11, 'duen[ao] de (?:la |el |un |una )?(?:farmacia|almacen|botilleria|ferreteria|panaderia|negocio)|atiendo (?:el |la |un |una )?(?:almacen|negocio|kiosco|farmacia)'],
];

// Un cargo, parentesco o hecho que tiene una sola persona: "soy la jefa de…", "mi marido es el dueño de…".
// La marca va solo sobre el comienzo de la frase (lo demás se mira adelante), para no tapar el oficio que venga después.
const ROLES = [
  /\b(?:soy|fui|era) (?:el|la)(?= (?!unic)[a-z]+ (?:de|del)\b)/g,
  /\b(?:mi|su) (?:marido|esposo|esposa|senora|hijo|hija|mama|papa|madre|padre|hermano|hermana|pareja|jefe|jefa) es (?:el|la)(?= (?!unic)[a-z]+ (?:de|del)\b)/g,
  /\bjuego de [a-z]+ en\b/g,
  /\bsomos (?:dos|tres|cuatro|2|3|4|poc[ao]s)\b/g,
];

// Edades escritas con letras, de 10 a 99. Bajo 10 no: "hace dos años" no es una edad.
const SUELTOS = { diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 };
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const UNIDADES = { un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
const edadEnLetras = (a, b) => SUELTOS[a] ?? (DECENAS[a] ? DECENAS[a] + (b ? UNIDADES[b] ?? NaN : 0) : NaN);

const SALUD = 'epilepsia|diabetes|vih|sida|cancer|tumor|leucemia|quimioterapia|depresion|esquizofrenia|bipolar|ansiedad|embarazo|embarazada|aborto|hepatitis|tuberculosis|alzheimer|parkinson|autismo|lupus|hipertension|esclerosis|dialisis|trasplante|adiccion|alcoholismo|sifilis|suicid\\w*|anorexia|bulimia|demencia|psiquiatric[ao]|psiquiatra|me internaron|hospitalizad[ao]|diagnostic(?:aron|ada|ado)';

// Las demás categorías que la Ley 21.719 (art. 2, letra g) llama datos sensibles. Igual que la salud, no achican la cuenta
// (no hay cifras por comuna), pero suben el nivel del aviso cuando van junto a otras pistas.
// Biométricos y perfil biológico no están: casi nunca aparecen escritos en un chat.
export const SENSIBLES = ['salud', 'religion', 'politica', 'origen', 'sexualidad', 'economica'];
const OTROS_SENSIBLES = {
  religion: 'catolic[ao]s?|evangelic[ao]s?|cristian[ao]s?|musulman(?:a|es)?|judi[ao]s?|testigo de jehova|mormon(?:a|es)?|ate[ao]|agnostic[ao]|budista|pentecostal|adventista|voy a misa|mi iglesia|voy al culto',
  politica: 'militante|sindicato|sindicalizad[ao]|dirigent[ea] sindical|comunista|socialista|partido politico|vote por',
  origen: 'mapuche|aymara|aimara|rapa ?nui|diaguita|quechua|atacamen[ao]|kawesqar|pehuenche|huilliche|afrodescendiente|haitian[ao]|venezolan[ao]|peruan[ao]|colombian[ao]|bolivian[ao]|inmigrante|migrante',
  sexualidad: 'gay|lesbiana|bisexual|homosexual|transgenero|transexual|trans|no binari[aoe]|orientacion sexual|identidad de genero|vida sexual|mi pareja es (?:mujer|hombre)|pareja del mismo sexo|salir del closet|no binari[oa]|genero fluido',
  economica: 'deudas?|dicom|cesante|desemplead[ao]|embargo|quiebra|subsidio|pension basica|registro social de hogares|sueldo minimo',
};

const dvRut = (cuerpo) => {
  let suma = 0;
  let factor = 2;
  for (const d of cuerpo.split('').reverse()) { suma += Number(d) * factor; factor = factor === 7 ? 2 : factor + 1; }
  const resto = 11 - (suma % 11);
  return resto === 11 ? '0' : resto === 10 ? 'k' : String(resto);
};
export const rutValido = (cuerpo, dv) => dvRut(cuerpo.replace(/\D/g, '')) === dv.toLowerCase();

const todos = (patron, texto) => Array.from(texto.matchAll(patron));

// datos: el archivo datos/comunas.json. Sin él igual encuentra todo menos las comunas.
export function detectar(texto, datos) {
  const t = plano(texto);
  const todoEnMinusculas = texto === texto.toLowerCase();
  const encontrados = [];
  const ocupado = (inicio, fin) => encontrados.some((h) => inicio < h.fin && fin > h.inicio);
  const agregar = (clase, tipo, inicio, fin, extra = {}) => {
    if (inicio < 0 || ocupado(inicio, fin)) return;
    encontrados.push({ clase, tipo, inicio, fin, texto: texto.slice(inicio, fin), ...extra });
  };

  // ---------- Directos ----------
  for (const m of todos(/\b(\d{1,2}\.?\d{3}\.?\d{3})-?([\dk])\b/g, t)) {
    if (rutValido(m[1], m[2])) agregar('directo', 'rut', m.index, m.index + m[0].length);
  }
  // Dictados: "12345678 guion 5", "anasoto arroba ejemplo punto cl".
  for (const m of todos(/\b(\d{7,8})\s*guion\s*([\dk])\b/g, t)) {
    if (rutValido(m[1], m[2])) agregar('directo', 'rut', m.index, m.index + m[0].length);
  }
  for (const m of todos(/\b[a-z0-9._]+ arroba [a-z0-9]+(?: punto [a-z]{2,10}){1,2}\b/g, t)) agregar('directo', 'correo', m.index, m.index + m[0].length);
  for (const m of todos(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g, t)) agregar('directo', 'correo', m.index, m.index + m[0].length);
  for (const m of todos(/(?:\+?56[\s-]?)?\b9[\s-]?\d{4}[\s-]?\d{4}\b/g, t)) agregar('directo', 'telefono', m.index, m.index + m[0].length);
  // Fechas completas. Van antes que teléfonos y documentos para que nadie más se quede con esos números.
  // Si es una fecha de nacimiento, además dice la edad.
  const MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
  for (const m of todos(new RegExp(`\\b\\d{1,2}[/.-]\\d{1,2}[/.-](?:\\d{4}|\\d{2})\\b|\\b\\d{1,2}(?: de |[/-])(?:${MESES})(?: del? |[/-])(?:\\d{4}|\\d{2})\\b|\\b(?:\\d{1,2}[º°]? )?(?:${MESES})(?: del? |[/-]| )(?:19|20)\\d{2}\\b|\\b(?:${MESES})[/-]\\d{2}\\b|\\b(?:19|20)\\d{2}-\\d{2}-\\d{2}(?:t[\\d:]+)?`, 'g'), t)) {
    if (/^(?:19|20)\d{2}-/.test(m[0])) { agregar('pista', 'fecha', m.index, m.index + m[0].length); continue; }
    const extra = {};
    const anio = Number((/(?:19|20)\d{2}$/.exec(m[0]) ?? [])[0]);
    if (anio && /\bnac(?:i|io|imiento|ida|ido)\b[^.\n]{0,25}$/.test(t.slice(Math.max(0, m.index - 40), m.index))) extra.edad = Math.max(0, new Date().getFullYear() - anio);
    agregar('pista', 'fecha', m.index, m.index + m[0].length, extra);
  }
  // Tarjetas: 13 a 19 dígitos que pasan la suma de control, o que vienen después de la palabra "tarjeta".
  for (const m of todos(/\b\d(?:[ -]?\d){12,18}\b/g, t)) {
    const conPalabra = /\btarjeta[^.\n]{0,30}$/.test(t.slice(Math.max(0, m.index - 45), m.index));
    const largo = m[0].replace(/\D/g, '').length;
    if (conPalabra || largo === 15 || largo === 16 || luhn(m[0].replace(/\D/g, ''))) agregar('directo', 'tarjeta', m.index, m.index + m[0].length);
  }
  // Los 600 y 800 son de empresas, no de personas.
  // Teléfonos con otros formatos: con código de país, con paréntesis, en grupos, o después de "tel", "fono", "fax".
  const digitos = (s) => s.replace(/\D/g, '').length;
  for (const m of todos(/\b(?:tel(?:efono|f)?|tlf|tfno|fono|movil|celular|fax|whatsapp|wsp)\b[^\d\n+(]{0,20}(\+?\s?\(?\d[\d\s().-]{5,18}\d)/g, t)) {
    if (digitos(m[1]) >= 7 && digitos(m[1]) <= 15) agregar('directo', 'telefono', m.index + m[0].length - m[1].length, m.index + m[0].length);
  }
  for (const patron of [
    /\+ ?\d{1,3}(?:[\s.-]{0,2}\(?\d{1,4}\)?){2,6}/g,
    /\(\d{2,4}\)[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g,
    /\b\d{3}[\s.-]\d{3}[\s.-]\d{3,4}\b/g,
    /\b\d{3}[\s.-]\d{2}[\s.-]\d{2}[\s.-]\d{2}\b/g,
    /\b0\d{2,4}[\s.-]\d{2,4}[\s.-]\d{3,4}(?:[\s.-]\d{2,4})?\b/g,
  ]) {
    for (const m of todos(patron, t)) if (digitos(m[0]) >= 8 && digitos(m[0]) <= 15 && !/^[68]00\b/.test(m[0])) agregar('directo', 'telefono', m.index, m.index + m[0].trimEnd().length);
  }
  // Direcciones: calle, avenida o pasaje con su número.
  const LETRAS = "[A-Za-zÁÉÍÓÚÑáéíóúñüç'.]+";
  for (const m of todos(new RegExp(`(?:\\b(?:[Cc]alle|[Aa]v(?:da)?\\.?|[Aa]venida|[Pp]asaje|[Pp]sje\\.?|Paseo|Plaza|Pza\\.?|Camino|Ronda|Carretera|Ctra\\.?)|\\bC\\/)\\s*(?:${LETRAS}\\s){0,5}?${LETRAS},?\\s*(?:[Ss]\\/[Nn]|(?:[Nn][º°o]\\.?\\s*)?\\d{1,5})(?:\\s*[-,]\\s*\\d{1,2}\\s?[ºª]?\\s?[A-Z0-9]{0,2}[ºª]?(?![a-z0-9]))?`, 'g'), texto)) {
    agregar('directo', 'direccion', m.index, m.index + m[0].length);
  }
  // Documentos: lo que viene después de "DNI", "pasaporte", "cédula", "NHC"… y los códigos de letras con muchos números.
  for (const m of todos(/\b(?:dni|nif|nie|pasaporte|cedula|carnet|nhc|nass|cipa|n[º°o]\.? ?col(?:egiad[oa])?|licencia(?: de conducir)?|seguridad social|historia clinica|identificacion|credencial|rfc|curp)\b[^\w\n]{0,3}(?:(?:es|numero|n[º°o]\.?)\s+)?([a-z0-9][a-z0-9 ./-]{3,22}\d[a-z]?)/g, t)) {
    if (digitos(m[1]) >= 5) agregar('directo', 'documento', m.index + m[0].length - m[1].length, m.index + m[0].length);
  }
  // Sin palabra delante es una apuesta: códigos de letras y números mezclados, o números muy largos.
  for (const m of todos(/\b(?=[A-Z0-9-]*\d[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z][A-Z0-9-]*[A-Z]|[A-Z0-9-]*\d{5})(?=[A-Z0-9-]*[A-Z])[A-Z0-9][A-Z0-9-]{7,17}\b|\b\d{10,12}\b|\b\d{5}[-. ]\d{5}\b/g, texto)) agregar('directo', 'documento', m.index, m.index + m[0].length, { suelto: true });
  // El nombre se busca en el texto original, porque depende de las mayúsculas.
  // Con "me llamo" basta un nombre. Con "soy", "don" o "doña" tienen que venir nombre y apellido: "Soy Profesora" o
  // "Don Quijote" no son una persona.
  const NOMBRE = '[A-ZÁÉÍÓÚÑ][a-záéíóúñüç]+';
  // Con pista delante se aceptan también iniciales, "de" y apellidos con guion: "Dr. A. Parente Hernández", "De Miguel Rivera".
  const PARTE = `${NOMBRE}(?:-${NOMBRE})?`;
  const COMPLETO = `(?:[A-Z]\\.\\s*)?${PARTE}(?:\\s+(?:(?:de|del|de la|[A-Z]\\.)\\s+)?${PARTE}){0,4}`;
  for (const patron of [
    new RegExp(`(?:[Mm]e llamo|[Mm]i nombre es|[Pp]aciente|[Ss]ra?\\.)\\s+(${NOMBRE}(?:\\s+${NOMBRE}){0,3})`, 'g'),
    new RegExp(`(?:[Nn]ombres?|[Aa]pellidos?|[Mm]édic[oa]|[Rr]emitid[oa] por|[Aa]utora?|[Ff]irmado)\\s*:[ \\t]*(?:Dra?\\.\\s*)?(${COMPLETO})`, 'g'),
    new RegExp(`(?:\\b[Dd]ra?\\.|\\b[Dd]octora?)\\s+(${COMPLETO})`, 'g'),
    new RegExp(`(?:\\b[Ss]oy|\\b[Dd]on|\\b[Dd]oña)\\s+(${NOMBRE}(?:\\s+${NOMBRE}){1,3})`, 'g'),
    // Un apodo también identifica: "me dicen el Chino".
    new RegExp(`[Mm]e dicen\\s+(?:el\\s+|la\\s+)?(${NOMBRE})`, 'g'),
  ]) {
    for (const m of todos(patron, texto)) {
      const inicio = m.index + m[0].length - m[1].length;
      if (/^Dra?$/.test(m[1])) continue;
      // Después de "doctor" puede venir alguien conocido ("el doctor Salvador Allende"): pesa solo con algo delicado al lado.
      agregar('directo', 'nombre', inicio, inicio + m[1].length, /^(?:[Dd]ra?\.|[Dd]octora?)/.test(m[0]) ? { suelto: true } : {});
    }
  }
  // Nombres sin pista delante: dos o más palabras seguidas con mayúscula ("Camila Rojas"). Es una apuesta, así que va
  // marcado como suelto: solo pesa si el mensaje trae además algo delicado (lo decide analizar.js). Se salta la primera
  // palabra de cada frase, que lleva mayúscula por otra razón, y lo que parte como institución o lugar.
  const NO_ES_NOMBRE = /^(?:Hospital|Clínica|Universidad|Instituto|Banco|Mercado|Región|Estados|Buenos|Nueva|Nuevo|San|Santa|Santo|Los|Las|El|La|Un|Una|Liceo|Colegio|Escuela|Municipalidad|Ministerio|Servicio|Ley|Google|Chat|Open|Microsoft|Río|Isla|Lago|Puerto|Villa|Don|Doña|Día|Año|Semana|Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre|Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo|Hola|Gracias|Estimad[oa]s?|Señor[a]?|Sr|Sra|Dr|Dra|América|Unión|Reino|Corea|Costa|Sudáfrica|Cesfam|Sapu)$/;
  // Quien escribe todo en minúsculas: "me llamo danilo". Vale si la palabra es un nombre de pila conocido.
  for (const m of todos(/\b(?:me llamo|mi nombre es|me dicen|soy el|soy la)\s+([a-z]+)(?:\s+([a-z]+))?/g, t)) {
    const inicio = m.index + m[0].indexOf(m[1], m[0].search(/\s[a-z]+(?:\s+[a-z]+)?$/));
    if (!listas(datos).nombres.has(m[1])) continue;
    const conApellido = m[2] && !listas(datos).corrientes.has(m[2]) && m[2].length > 2;
    agregar('directo', 'nombre', inicio, conApellido ? m.index + m[0].length : inicio + m[1].length);
  }
  // Tiene que partir con un nombre de pila conocido (lista del Registro Civil): así "Camila" sola también se ve, y
  // "Cuidados Paliativos" o "Escherichia Coli" no pasan por personas. Lo que sigue con mayúscula se toma como apellido.
  const { nombres, comunas, corrientes } = listas(datos);
  for (const m of todos(new RegExp(`${NOMBRE}(?:\\s+${NOMBRE}){0,3}`, 'g'), texto)) {
    let palabras = m[0].split(/\s+/);
    let inicio = m.index;
    // Sin nombre conocido todavía puede ser una persona ("Noè Matiatos"): vale si son dos o más palabras, no parten la
    // frase y ninguna es una palabra corriente (datos/palabras.json).
    const raras = palabras.length >= 2 && !/(?:^|[.!?¿¡:\n]\s*)$/.test(texto.slice(0, inicio)) && palabras.every((p) => !corrientes.has(plano(p)) && !NO_ES_NOMBRE.test(p));
    while (!raras && palabras.length && !nombres.has(plano(palabras[0]))) { inicio += palabras[0].length; inicio += /^\s*/.exec(texto.slice(inicio))[0].length; palabras = palabras.slice(1); }
    const corte = palabras.findIndex((p) => NO_ES_NOMBRE.test(p));
    if (corte >= 0) palabras = palabras.slice(0, corte);
    if (!palabras.length || comunas.has(plano(palabras.join(' '))) || comunas.has(plano(palabras.slice(0, 2).join(' ')))) continue;
    const fin = inicio + new RegExp(`^${palabras.map(() => NOMBRE).join('\\s+')}`).exec(texto.slice(inicio))[0].length;
    agregar('directo', 'nombre', inicio, fin, { suelto: true });
  }
  // Un nombre ya encontrado se tapa también en las otras partes donde se repite.
  for (const nombre of new Set(encontrados.filter((h) => h.tipo === 'nombre').map((h) => h.texto))) {
    for (let i = texto.indexOf(nombre); i >= 0; i = texto.indexOf(nombre, i + nombre.length)) agregar('directo', 'nombre', i, i + nombre.length);
  }

  // ---------- Pistas ----------
  for (const m of todos(/\b(\d{1,3})\s*anos\b/g, t)) {
    const edad = Number(m[1]);
    if (edad <= 110) agregar('pista', 'edad', m.index, m.index + m[0].length, { edad });
  }
  for (const m of todos(/\b([a-z]+)(?: y ([a-z]+))? anos\b/g, t)) {
    const edad = edadEnLetras(m[1], m[2]);
    if (edad) agregar('pista', 'edad', m.index, m.index + m[0].length, { edad });
  }
  // De ficha: "Edad: 47". Y los lactantes: "de 5 meses", "15 meses de edad".
  for (const m of todos(/\bedad:?\s*(\d{1,3})\b/g, t)) if (Number(m[1]) <= 110) agregar('pista', 'edad', m.index, m.index + m[0].length, { edad: Number(m[1]) });
  for (const m of todos(/(?:\b(?:de|con|edad:?)\s+)\d{1,2}\s*meses\b(?! de (?:embarazo|gestacion|evolucion|tratamiento|seguimiento))|\b\d{1,2}\s*meses de edad\b/g, t)) agregar('pista', 'edad', m.index, m.index + m[0].length, { edad: 0 });
  // "Tengo 23", sin la palabra años. No vale si lo que sigue es otra cosa que se cuenta: hijos, gatos, días, pesos.
  for (const m of todos(/\btengo (\d{2})\b(?!\s*(?:anos|hij|herman|niet|perr|gat|dias|meses|semanas|horas|minutos|mil\b|pesos|lucas|preguntas|dudas|kilos|alumn|%))/g, t)) {
    agregar('pista', 'edad', m.index + 6, m.index + m[0].length, { edad: Number(m[1]) });
  }
  if (datos) {
    for (const [codigo, comuna, patron] of comunasPorLargo(datos)) {
      for (const m of todos(patron, t)) {
        const conPrefijo = m[0].length > comuna.n.length;
        const dondeNombre = m.index + m[0].length - plano(comuna.n).length;
        // Sin "comuna de" delante, el nombre tiene que venir con mayúscula: "florida" sola puede ser cualquier cosa.
        // La excepción es quien escribe todo en minúsculas: ahí vale si viene después de "en" o "de".
        if (!conPrefijo && texto[dondeNombre] === t[dondeNombre]
          && !(todoEnMinusculas && /\b(?:en|de|desde)\s$/.test(t.slice(Math.max(0, m.index - 7), m.index)))) continue;
        agregar('pista', 'comuna', m.index, m.index + m[0].length, { codigo, nombre: comuna.n });
      }
    }
  }
  for (const [rama, palabras, sexo] of OFICIOS) {
    for (const m of todos(new RegExp(`\\b(?:${palabras})\\b`, 'g'), t)) agregar('pista', 'oficio', m.index, m.index + m[0].length, { rama, sexo });
  }
  for (const m of todos(new RegExp(`\\b(?:${SALUD})\\b`, 'g'), t)) agregar('pista', 'salud', m.index, m.index + m[0].length);
  for (const [tipo, palabras] of Object.entries(OTROS_SENSIBLES)) {
    for (const m of todos(new RegExp(`\\b(?:${palabras})\\b`, 'g'), t)) agregar('pista', tipo, m.index, m.index + m[0].length);
  }
  for (const m of todos(/\b(?:mujer|femenina|femenino|senora|la paciente|nina|hembra)\b/g, t)) agregar('pista', 'sexo', m.index, m.index + m[0].length, { sexo: 'm' });
  for (const m of todos(/\b(?:hombre|masculino|varon|el paciente|nino)\b/g, t)) agregar('pista', 'sexo', m.index, m.index + m[0].length, { sexo: 'h' });
  // De ficha: "Sexo: H". La M sola no se sabe si es mujer o masculino, así que se marca sin decir cuál.
  for (const m of todos(/\bsexo:?\s*([hmfv])\b/g, t)) agregar('pista', 'sexo', m.index, m.index + m[0].length, { sexo: { h: 'h', v: 'h', f: 'm' }[m[1]] ?? null });
  for (const patron of ROLES) {
    for (const m of todos(patron, t)) {
      // Lo que se muestra en el aviso es la frase completa, hasta el "de": "Soy la jefa de".
      const frase = /^[a-z]* ?(?:de|del)\b/.exec(t.slice(m.index + m[0].length + 1));
      const fin = m.index + m[0].length + (frase ? 1 + frase[0].length : 0);
      agregar('pista', 'rol', m.index, m.index + m[0].length, { texto: texto.slice(m.index, fin) });
    }
  }
  // "La única escuela", "el único médico": achica el grupo aunque no sepamos cuánto.
  for (const m of todos(/\bunic[ao]s?\s/g, t)) agregar('pista', 'unico', m.index, m.index + m[0].length);

  return encontrados.sort((a, b) => a.inicio - b.inicio);
}

// Suma de control de las tarjetas.
function luhn(numero) {
  let suma = 0;
  for (let i = 0; i < numero.length; i++) {
    let d = Number(numero[numero.length - 1 - i]);
    if (i % 2) { d *= 2; if (d > 9) d -= 9; }
    suma += d;
  }
  return suma % 10 === 0;
}

// Las listas se arman una vez por archivo de datos: nombres de pila (datos/nombres.json), palabras corrientes
// (datos/palabras.json) y nombres de comunas.
let listasDe = null;
let listasHechas = { nombres: new Set(), comunas: new Set(), corrientes: new Set() };
function listas(datos) {
  if (!datos) return listasHechas;
  if (listasDe !== datos) {
    listasHechas = { nombres: new Set(datos.nombres ?? []), corrientes: new Set(datos.palabras ?? []), comunas: new Set(Object.values(datos.c).map((c) => plano(c.n))) };
    listasDe = datos;
  }
  return listasHechas;
}

// Los nombres largos primero: "San Pedro de la Paz" antes que "San Pedro".
let ordenadas = null;
let deQuien = null;
function comunasPorLargo(datos) {
  if (deQuien !== datos) {
    // El patrón de cada comuna se arma una sola vez: son 346 y se usan en cada mensaje.
    ordenadas = Object.entries(datos.c).sort((a, b) => b[1].n.length - a[1].n.length).map(([codigo, comuna]) => {
      const nombre = plano(comuna.n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return [codigo, comuna, new RegExp(`(?:\\b(?:la )?comuna de )?\\b${nombre}\\b`, 'g')];
    });
    deQuien = datos;
  }
  return ordenadas;
}
