// Quién sigue a la persona en una página: las cookies de rastreo que dejó y las empresas ajenas a las que la página
// llama. No usa IA ni envía nada: compara contra una lista corta de rastreadores conocidos. De las cookies se mira
// solo el nombre, nunca el valor.
// para: 'publicidad' (arma perfiles para avisos) o 'medicion' (mide lo que haces en el sitio).

export const RASTREADORES = [
  { empresa: 'Google', para: 'publicidad', dominios: ['doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'googletagservices.com', 'adservice.google.com'], cookies: /^(?:IDE|test_cookie|_gcl_\w+|__gads|__gpi)$/ },
  { empresa: 'Google', para: 'medicion', dominios: ['google-analytics.com', 'googletagmanager.com', 'analytics.google.com'], cookies: /^(?:_ga(?:_\w+)?|_gid|_gat(?:_\w+)?)$/ },
  { empresa: 'Meta (Facebook e Instagram)', para: 'publicidad', dominios: ['facebook.net', 'facebook.com', 'fbcdn.net', 'instagram.com'], cookies: /^(?:_fbp|_fbc|fr)$/ },
  { empresa: 'TikTok', para: 'publicidad', dominios: ['tiktok.com', 'tiktokcdn.com', 'ttwstatic.com', 'byteoversea.com'], cookies: /^(?:_ttp|_tt_\w+|ttwid)$/ },
  { empresa: 'Microsoft', para: 'publicidad', dominios: ['bing.com', 'clarity.ms', 'bat.bing.net'], cookies: /^(?:MUID|_uet\w+|_clck|_clsk)$/ },
  { empresa: 'LinkedIn', para: 'publicidad', dominios: ['linkedin.com', 'licdn.com'], cookies: /^(?:li_\w+|bcookie|lidc|UserMatchHistory|AnalyticsSyncHistory)$/ },
  { empresa: 'X (Twitter)', para: 'publicidad', dominios: ['twitter.com', 'ads-twitter.com', 't.co', 'x.com'], cookies: /^(?:personalization_id|muc_ads)$/ },
  { empresa: 'Pinterest', para: 'publicidad', dominios: ['pinterest.com', 'pinimg.com'], cookies: /^_pin(?:terest)?_\w+$/ },
  { empresa: 'Snapchat', para: 'publicidad', dominios: ['snapchat.com', 'sc-static.net'], cookies: /^_sc(?:id|\w+)$/ },
  { empresa: 'Amazon', para: 'publicidad', dominios: ['amazon-adsystem.com'], cookies: /^ad-id$/ },
  { empresa: 'Criteo', para: 'publicidad', dominios: ['criteo.com', 'criteo.net'], cookies: /^cto_\w+$/ },
  { empresa: 'Taboola', para: 'publicidad', dominios: ['taboola.com'], cookies: /^t_gid$/ },
  { empresa: 'Outbrain', para: 'publicidad', dominios: ['outbrain.com'], cookies: /^obuid$/ },
  { empresa: 'Xandr', para: 'publicidad', dominios: ['adnxs.com'], cookies: /^(?:uuid2|anj)$/ },
  { empresa: 'Magnite', para: 'publicidad', dominios: ['rubiconproject.com'], cookies: /^khaos$/ },
  { empresa: 'PubMatic', para: 'publicidad', dominios: ['pubmatic.com'], cookies: /^KADUSERCOOKIE$/ },
  { empresa: 'Quantcast', para: 'publicidad', dominios: ['quantserve.com', 'quantcount.com'], cookies: /^__qca$/ },
  { empresa: 'Comscore', para: 'medicion', dominios: ['scorecardresearch.com'], cookies: /^UID$/ },
  { empresa: 'Hotjar', para: 'medicion', dominios: ['hotjar.com', 'hotjar.io'], cookies: /^_hj\w+$/ },
  { empresa: 'Segment', para: 'medicion', dominios: ['segment.com', 'segment.io'], cookies: /^ajs_\w+$/ },
  { empresa: 'Mixpanel', para: 'medicion', dominios: ['mixpanel.com'], cookies: /^mp_\w+$/ },
  { empresa: 'Amplitude', para: 'medicion', dominios: ['amplitude.com'], cookies: /^amp_\w+$/i },
  { empresa: 'HubSpot', para: 'medicion', dominios: ['hubspot.com', 'hs-scripts.com', 'hs-analytics.net', 'hsforms.net'], cookies: /^(?:hubspotutk|__hs\w+)$/ },
  { empresa: 'FullStory', para: 'medicion', dominios: ['fullstory.com'], cookies: /^fs_\w+$/ },
  { empresa: 'Optimizely', para: 'medicion', dominios: ['optimizely.com'], cookies: /^optimizely\w+$/ },
  { empresa: 'Yandex', para: 'medicion', dominios: ['yandex.ru', 'yandex.net'], cookies: /^_ym_\w+$/ },
  { empresa: 'Cloudflare', para: 'medicion', dominios: ['cloudflareinsights.com'], cookies: /^$/ },
  { empresa: 'New Relic', para: 'medicion', dominios: ['newrelic.com', 'nr-data.net'], cookies: /^$/ },
];

// "www.tienda.cl" → "tienda.cl"; "sitio.com.ar" → "sitio.com.ar". Aproximado: alcanza para saber si algo es del mismo sitio.
export function dominioBase(host) {
  const partes = String(host ?? '').toLowerCase().split('.').filter(Boolean);
  const doble = partes.length >= 3 && /^(?:com|co|org|net|gob|gov|edu|ac)$/.test(partes[partes.length - 2]) && partes[partes.length - 1].length === 2;
  return partes.slice(doble ? -3 : -2).join('.');
}

const hostDe = (url) => { try { return new URL(url).hostname.toLowerCase(); } catch { return ''; } };
const esDe = (host, dominio) => host === dominio || host.endsWith(`.${dominio}`);

// sitio: el host de la página. cookies: nombres de las cookies. recursos: direcciones que la página carga o enlaza
// como código, imagen o marco. Devuelve { sitio, cookies, deRastreo, empresas, otros }.
export function mirarRastreo({ sitio, cookies = [], recursos = [] }) {
  const base = dominioBase(sitio);
  const deRastreo = [];
  for (const nombre of [...new Set(cookies)]) {
    const r = RASTREADORES.find((x) => x.cookies.test(nombre));
    if (r) deRastreo.push({ nombre, empresa: r.empresa, para: r.para });
  }
  const empresas = new Map();
  const otros = new Set();
  for (const host of new Set(recursos.map(hostDe).filter(Boolean))) {
    if (dominioBase(host) === base) continue;
    const r = RASTREADORES.find((x) => x.dominios.some((d) => esDe(host, d)));
    // La empresa dueña del sitio no cuenta como ajena: Google dentro de google.com no es un tercero.
    if (r && !r.dominios.some((d) => dominioBase(d) === base)) {
      const e = empresas.get(r.empresa) ?? { empresa: r.empresa, para: new Set(), dominios: new Set() };
      e.para.add(r.para); e.dominios.add(dominioBase(host));
      empresas.set(r.empresa, e);
    } else if (!r) otros.add(dominioBase(host));
  }
  // Una cookie de rastreo también delata a la empresa, aunque el navegador haya bloqueado su código.
  for (const c of deRastreo) {
    const e = empresas.get(c.empresa) ?? { empresa: c.empresa, para: new Set(), dominios: new Set() };
    e.para.add(c.para);
    empresas.set(c.empresa, e);
  }
  return {
    sitio,
    cookies: new Set(cookies).size,
    deRastreo,
    empresas: [...empresas.values()].map((e) => ({ empresa: e.empresa, para: [...e.para].sort(), dominios: [...e.dominios].sort() })).sort((a, b) => a.empresa.localeCompare(b.empresa)),
    otros: [...otros].sort(),
  };
}

// Compara lo que se vio en la página con lo que Locky leyó en la política del sitio (o null si no se ha leído).
// Devuelve frases para mostrar. No acusa: dice qué dice la política y qué se vio.
export function cruzar(rastreo, politica) {
  if (!rastreo.empresas.length) return ['No vi rastreadores conocidos en esta página.'];
  if (!politica) return ['Todavía no has leído la política de este sitio: léela para comparar lo que dice con lo que se ve aquí.'];
  const de = (clave) => politica.puntos.find((p) => p.clave === clave)?.respuesta ?? 'nodice';
  const nombres = (lista) => lista.map((e) => e.empresa).join(', ');
  const avisos = [];
  const publicidad = rastreo.empresas.filter((e) => e.para.includes('publicidad'));
  if (de('terceros') === 'no') avisos.push(`La política dice que no comparte tus datos con otras empresas, pero esta página llama a ${nombres(rastreo.empresas)}.`);
  else if (de('terceros') === 'nodice') avisos.push(`En la política no encontré que comparta datos con otras empresas, y esta página llama a ${nombres(rastreo.empresas)}.`);
  if (publicidad.length && de('publicidad') === 'no') avisos.push(`La política dice que no usa tus datos para publicidad, pero aquí hay rastreadores de publicidad de ${nombres(publicidad)}.`);
  else if (publicidad.length && de('publicidad') === 'nodice') avisos.push(`En la política no encontré nada sobre publicidad, y aquí hay rastreadores de publicidad de ${nombres(publicidad)}.`);
  if (!avisos.length) avisos.push('Lo que se ve aquí calza con lo que dice la política: avisa que comparte datos o que los usa para publicidad.');
  return avisos;
}

// Se ejecuta dentro de la página. Tiene que bastarse sola: no puede usar nada de este archivo.
export function recogerEnLaPagina() {
  const recursos = new Set(performance.getEntriesByType('resource').map((r) => r.name));
  for (const el of document.querySelectorAll('script[src], iframe[src], img[src], link[rel="preconnect"][href], link[rel="dns-prefetch"][href]')) recursos.add(el.src || el.href);
  return {
    sitio: location.hostname,
    url: location.href,
    cookies: document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter(Boolean),
    recursos: [...recursos].filter((u) => /^https?:/.test(u)).slice(0, 3000),
  };
}
