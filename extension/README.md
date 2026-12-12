# Locky · Antes de enviar

Extensión de navegador. Antes de que le mandes algo a un chatbot, te avisa si las pistas juntas apuntan a pocas personas, aunque el texto no lleve nombre ni RUT. Te propone una versión general y tú decides.

Hecho en Hackaconce 2026 (equipo Locky, desafío 1: privacidad y datos personales).

## Qué hace

1. **Busca** en lo que escribes: datos directos (RUT, correo, teléfono, nombre, dirección, documento, tarjeta) y pistas (edad, comuna, oficio, sexo) y datos sensibles de la Ley 21.719: salud, religión, política o sindicato, origen, sexualidad o género y situación económica.
2. **Cuenta** a cuántas personas apuntan las pistas juntas, con datos públicos de las 346 comunas. Es una cuenta, no la opinión de una IA.
3. **Avisa antes de enviar** y muestra por qué.
4. **Propone una versión general**: la edad pasa a su decena, la comuna a su región, una fecha completa a solo el año y lo directo a una ficha como `[RUT_a3f]`.
5. **Guarda el original cifrado** en tu equipo (AES-256-GCM, llave que no se puede sacar del navegador) y lo repone en la respuesta, solo en tu pantalla.
6. **Anota** qué clase de dato iba a qué sitio y qué decidiste. Nunca el valor ni el texto.
7. **Arma la solicitud de eliminación** para cada sitio, con lo que le entregaste y la ley vigente (hoy la Ley 19.628, artículos 12 y 16; desde el 15-10-2027, la Ley 21.719), y abre tu correo con ella. La envías tú. Es parte de Locky Plus.

Todo corre en el navegador. La única llamada a internet es opcional: el resumen de políticas con Claude, si la persona pone su clave, y ahí viaja el texto de la página abierta, solo si Locky la reconoce como una política. Permisos que pide: leer la pestaña abierta cuando abres la ventana de Locky o aprietas un botón (`activeTab`, `scripting`), ver los nombres de las cookies (`cookies`), correr en las páginas https para avisar de formularios, y llamar a `api.anthropic.com` (solo se usa con tu clave). En ChatGPT, Claude, Gemini, Copilot y DeepSeek lee lo que escribes mientras lo escribes, para revisarlo dentro de la extensión.

## Qué hace solo y qué te pregunta

La idea es que Locky moleste lo menos posible. Lo único que te frena es el aviso antes de enviar a un chatbot, cuando el riesgo es medio o alto, o cuando Locky no logra revisar el mensaje (ahí prefiere no enviar y lo dice). Todo lo demás no detiene nada: sale una vez y se va solo (los avisos cortos, abajo a la derecha).

En la ventana eliges cuánto hace por su cuenta con los formularios que envías:

| Nivel | La primera vez en un sitio | Si el sitio ya está en tu registro |
|---|---|---|
| **Solo avisar** | Aviso corto con un botón "Anotar". No anota nada si no lo pides. | Igual. |
| **Preguntar** (por defecto) | Tarjeta con la pregunta: "Agregar al registro", "No" o "No preguntar más aquí". | Lo anota solo y muestra una confirmación corta con "Deshacer". |
| **Automático** | Lo anota solo y muestra la confirmación corta con "Deshacer". | Igual. |

Además, sin que hagas nada:

- **Las tarjetas se van solas** (7 segundos las cortas, 20 la pregunta; con el mouse encima esperan) y **no se repiten**: si la pregunta se fue sin respuesta, queda en la ventana de Locky como "por revisar" durante un día; después se olvida sin anotarse. Se guarda uno por sitio: el último formulario reemplaza al anterior.
- **El ícono lleva un número** con lo que te espera: plazos de eliminación vencidos sin respuesta y formularios por revisar. Al pasar el mouse dice cuáles.
- **Si la página abierta parece una política de privacidad** (por su dirección o su título), el ícono muestra un "?" en esa pestaña. Locky no la lee hasta que abres la ventana.
- **Al abrir la ventana** ves de una lo que Locky ya sabe del sitio abierto (qué le diste, su política, quién te sigue, si pediste eliminar), mira solo quién te sigue en la página y, si es una política, la resume con reglas. Los botones quedan para repetir.
- **"No preguntar más aquí"** se recuerda por sitio y se deshace desde la ventana.

Lo que nunca pasa solo: llamar a Claude (cuesta plata y envía el texto de la página: solo con el botón), enviar una carta, o cambiar algo en la página. Nada de lo automático sale del navegador.

## Qué es gratis y qué es Locky Plus

| Gratis | Locky Plus ($1.990 al mes, precio de ejemplo) |
|---|---|
| El aviso antes de enviar a un chatbot | El tablero: una tarjeta por empresa, con su riesgo |
| Los avisos de formularios y el registro, que se llena igual | La carta de eliminación con la ley vigente |
| Leer políticas y ver quién te sigue, desde la ventana | El seguimiento de cada carta: plazo, vencimiento y ante quién reclamar |
| | El número en el ícono cuando un plazo vence |

Sin plan, el tablero muestra cuántas empresas tienen datos tuyos, no cuáles, y ofrece activar el plan. **El pago es simulado**: sirve para mostrar el recorrido completo. No hay proveedor de pagos, no se pide ninguna tarjeta, no se cobra y nada sale del navegador. Al "pagar" queda un comprobante `SIM-…` y el plan vale 30 días; se puede cancelar desde la barra del tablero para repetir la demostración. Lo anotado no se borra al cancelar. Ojo: el botón "Borrar todo", agregar una empresa a mano y la lista de políticas y rastreos están dentro del tablero, así que hoy también quedan detrás del plan (ver "Dónde falla").

## Leer la política de privacidad de un sitio

En la ventana de Locky hay un botón, "Leer la política de privacidad de esta página". Lee la página que tienes abierta cuando lo aprietas, o sola al abrir la ventana si la página parece una política (ahí siempre con reglas, nunca con Claude), y responde ocho preguntas: si vende tus datos, si los comparte, si entrena IA con ellos, si los usa para publicidad, si trata datos sensibles, si los manda a otros países, cuánto tiempo los guarda y si puedes pedir que los eliminen. Cada respuesta va con la frase de la política donde lo leyó. El resumen queda guardado por sitio y se ve en el tablero.

Tiene dos modos:

- **Con reglas (por defecto).** Busca frases por palabras clave, en español e inglés. No envía nada a ninguna parte.
- **Con Claude (opcional).** Si pones tu clave de la API de Anthropic en la ventana, el resumen lo hace `claude-opus-5-5`. A Anthropic se le envía el texto de la página abierta, y solo si las reglas de Locky, su dirección o su título dicen que es una política; si no lo parece, no se envía nada y resumen las reglas. Nunca viajan tus mensajes, la bitácora ni las fichas. Cada cita que da Claude se comprueba contra la página y se saca si no está. Si Claude falla, Locky resume con reglas y lo dice.

## El registro de empresas: lo que ya entregaste

Cuando envías un formulario con tu correo, RUT, teléfono, nombre, dirección, tarjeta o fecha de nacimiento en cualquier sitio (también anota si pusiste una contraseña y si aceptaste condiciones), Locky lo agrega a tu registro o te pregunta, según el nivel que elegiste (ver "Qué hace solo y qué te pregunta"). Mira qué pedía el formulario (el tipo y la etiqueta de cada campo), y si cada campo iba lleno o vacío; lo que escribiste no sale de la página. Anota la clase de dato y la fecha. No frena el envío.

El tablero junta en una tarjeta por empresa lo que le diste en formularios y lo que le escribiste a su chatbot, con un nivel de riesgo que dice sus razones (qué clase de datos tiene, qué dice su política, si carga rastreadores de publicidad). Desde ahí:

- **Pedir que eliminen tus datos.** La carta cita la ley que rige el día en que se arma: hoy la Ley 19.628 (artículo 12, plazo de 2 días hábiles del artículo 16); desde el 15-10-2027, la Ley 21.719 (artículo 7°, 30 días corridos). Un botón abre tu programa de correo con la carta escrita y dirigida al correo de privacidad que Locky leyó en la política del sitio, si traía uno. Revisa el destinatario antes de enviar. La envías tú, desde tu correo.
- **La carta lista para enviar.** En el cajón de la carta escribes tu nombre, tu RUT y tu correo, y Locky completa el texto y la fecha. "Abrir en Gmail" o "Abrir en Outlook" abre el mensaje ya redactado (destinatario, asunto y cuerpo): solo queda apretar enviar. Esos datos no se guardan: viven mientras el tablero está abierto. Locky no envía el correo ni entra a tu cuenta.
- **Seguir el plazo.** Al marcar "Ya la envié" empieza a correr; si vence sin respuesta, el tablero dice ante quién reclamar.
- **Agregar una empresa a mano.**

La idea del registro y del borrado con un botón viene del estudio del equipo sobre Mine (Israel), que hacía el mapa leyendo el correo de la persona. Locky no toca el correo: arma el mapa hacia adelante, desde el navegador.

Para probarlo sin datos reales: `prueba/formulario.html` es una tienda de mentira.

## Ver quién te sigue en un sitio

El otro botón de la ventana, "Ver quién te sigue en esta página", mira la página abierta y dice cuántas cookies dejó el sitio, cuáles son de rastreo conocido y a qué empresas ajenas llama la página (Google, Meta, TikTok, Hotjar y otras, de una lista de 27). De las cookies mira solo el nombre, nunca el valor. Si ya leíste la política de ese sitio, cruza las dos cosas: avisa cuando la política no dice que comparte datos o que hace publicidad y la página igual llama a esas empresas. Queda guardado por sitio en el tablero. No bloquea nada: muestra.

## Probarlo

```bash
npm test
```

```bash
python3 -m http.server 4391
```

```bash
npm run medir
```

`npm run medir` pasa el filtro por los mensajes inventados de `medicion/casos.json` y dice cuántos acertó, cuáles se le pasaron y cuáles fueron falsas alarmas. Para agregar un caso se copia una línea y se cambia el texto; el grupo dice lo que una persona esperaría, no lo que el filtro hace.

Con el servidor andando, abre http://localhost:4391/prueba/chat.html: es un chat de mentira que muestra, al lado, lo que le llegaría al servidor.

Para instalar la extensión: `brave://extensions` (o `chrome://extensions`), activar "Modo de desarrollador", "Cargar descomprimida" y elegir esta carpeta.

## Cómo está armado

| Archivo | Qué hace |
|---|---|
| `src/detectar.js` | Encuentra datos directos y pistas |
| `src/contar.js` | Cuenta personas con los datos de comunas y decide el nivel |
| `src/proponer.js` | Arma la versión general y las fichas |
| `src/cifrado.js`, `src/boveda.js` | Candado y lo que se guarda en el equipo |
| `src/contenido.js` | Lo que corre en la página: pastilla, aviso, freno del envío, reposición |
| `src/fondo.js`, `src/manejar.js` | El trabajo de fondo de la extensión |
| `src/plan.js`, `src/muro.js` | Locky Plus: qué es de pago, el muro del tablero y el pago simulado |
| `src/flujo.js` | Qué hace Locky solo y qué pregunta, según el nivel; el número del ícono |
| `src/analizar.js` | Junta todo lo anterior y decide si avisa |
| `src/formularios.js`, `src/registro.js` | El aviso de formularios, el registro de empresas, el riesgo, la carta y el plazo |
| `src/politica.js`, `src/claude.js` | El lector de políticas: con reglas y con Claude |
| `src/rastreo.js` | Quién te sigue en una página |
| `ventana.html`, `ventana.js`, `locky.css` | La ventana de Locky |
| `tablero.html`, `tablero.js`, `tablero.css` | El tablero (Locky Plus) |
| `pruebas/`, `medicion/`, `prueba/` | Pruebas, sets de medición y páginas de mentira para probar |

## Usarlo desde otro programa

La revisión no depende del navegador. Un harness en Node puede usarla como filtro antes de llamar a una IA:

```js
import { readFileSync } from 'node:fs';
import { analizar } from './src/analizar.js';

const leer = (f) => JSON.parse(readFileSync(f, 'utf8'));
const datos = { ...leer('./datos/comunas.json'), nombres: leer('./datos/nombres.json'), palabras: leer('./datos/palabras.json') };
const a = analizar(texto, datos);
// a.nivel: 'bajo' | 'medio' | 'alto' · a.tipos: clases de dato · a.propuesta.texto: la versión general
// a.propuesta.fichas: lo original de cada ficha, que no debe salir del equipo
```

## Los datos

`datos/comunas.json`: población por edad y sexo (proyecciones comunales del INE), y personas ocupadas por rama y ocupación (Censo 2024). Son cifras agregadas y públicas; no hay datos de personas.

`datos/nombres.json`: 1.754 nombres de pila inscritos en Chile entre 1920 y 2021 (Registro Civil, tomados del paquete [guaguas](https://github.com/rivaquiroga/guaguas), licencia CC0). Son solo los nombres con 500 o más inscripciones; se sacaron los que también son palabras corrientes ("Rosa", "Santiago").

`datos/palabras.json`: 15.930 palabras corrientes, sacadas de los textos del corpus [MEDDOCAN](https://zenodo.org/records/4279323) (BSC, licencia CC BY 4.0). Sirven para no tomar por nombre de persona dos palabras comunes escritas con mayúscula.

## Dónde falla

Medido el 12-12-2026 con mensajes inventados, en dos sets:

| Set | Antes de ajustar | Después |
|---|---|---|
| `casos.json` (46, con este se ajustó el filtro) | 33 | 46 |
| `control.json` (20, no se miró al ajustar) | 10 | 16 |

La cifra que vale es la del control: 16 de 20. Ahí se le pasaron 4 de 12 que debían avisar y no dio falsas alarmas en 8. El 46 de 46 solo dice que el filtro aprendió los casos con que se ajustó. Los dos sets los escribió el mismo equipo que hizo el filtro; falta medir con casos escritos por otra persona. Se corre con `npm run medir` y `npm run control`.


- **Contra datasets de terceros** (textos sintéticos con cada dato ya marcado por sus autores; se corre con `npm run externo -- <set>`):

  | Set | Antes | Después | Para qué se usó |
  |---|---|---|---|
  | `meddocan-test` (250 casos clínicos, BSC, España) | 49 % | 95 % | Medida limpia: no se miró al ajustar |
  | `meddocan-dev` (otros 250) | 47 % | 94 % | Con este se ajustó |
  | `ai4privacy-es` (15.427 mensajes, España y México) | 33 % | 57 % | Con este se ajustó |

  El "antes" de MEDDOCAN no contaba los documentos, que Locky no buscaba. MEDDOCAN son fichas con encabezados ("Nombre:", "Apellidos:", "NHC:"), el formato más fácil para un filtro de reglas: en un chat escrito a mano la cifra será menor. En ai4privacy encuentra el 36 % de los nombres de pila y el 56 % de los apellidos (muchos son extranjeros y no están en la lista chilena), el 40 % de las direcciones y el 40 % de las edades. No busca ciudades fuera de Chile, países, hospitales ni parentescos. Los datasets no vienen en el repositorio: `datos-externos/LEEME.txt` dice de dónde se bajan.
- **El lector de políticas con reglas no entiende, busca palabras.** Si la política lo dice con otras palabras, queda como "no lo encontré"; y una frase rebuscada la puede leer al revés. Solo lee la página abierta.
- **El lector con Claude se probó con una sola política real** (el centro de privacidad de Mercado Libre Chile: respondió en 10 segundos, con las ocho preguntas y sin citas inventadas). Falta probarlo con políticas largas y en inglés, y desde el botón de la ventana. La clave queda guardada sin cifrar en el navegador de la persona; se quita con "Quitar" o con "Borrar todo".
- **Con Claude puede viajar una página que no era una política.** Antes de llamar a Claude, Locky comprueba con reglas, dirección y título que la página sea una política. Esa comprobación se equivoca: una página cualquiera con "privacidad" en el título pasaría, y su texto visible viajaría a Anthropic.
- **Sin plan no puedes ver ni borrar lo anotado.** Locky sigue anotando, pero el botón "Borrar todo", la lista y "agregar a mano" quedaron dentro del tablero de pago. Borrar los datos propios debería ser gratis: es lo primero que hay que sacar del plan. "Borrar todo" tampoco quita el plan ni el nivel elegido.
- **El destinatario de la carta puede estar mal.** Si la política no trae un correo de privacidad, el lector con reglas usa el primero que encuentre (puede ser ventas o soporte). Si el contacto es un enlace a un formulario, Locky lo muestra y deja el destinatario vacío.
- **Las fichas son cortas y no tienen dueño.** Son 3 caracteres: con mucho uso, dos datos distintos pueden recibir la misma ficha y una conversación vieja mostraría el dato equivocado. Una ficha creada en un chatbot se repone también en otro, y un sitio donde corre Locky podría escribir fichas en su página para pedir los originales. La llave no se puede exportar, pero vive en la misma base que los datos: el cifrado protege el archivo en el disco, no de alguien que use tu navegador.
- **Cuando frena y luego deja pasar, reenvía con un clic simulado.** En los chatbots reales eso no está probado y el mensaje puede quedar sin salir.
- **"Santa Juana" se lee como un nombre.** Locky toma "Juana" por nombre de persona y no reconoce la comuna. Puede pasar con otras comunas que llevan nombre de pila.
- **El aviso de formularios pide un permiso amplio.** Para ver los formularios, Locky corre en todas las páginas https. No lee lo escrito y no envía nada, pero es un permiso que hay que justificar y que la persona tiene que creernos; el código es corto y está en `src/formularios.js`.
- **El aviso de formularios no ve todo.** Solo ve formularios que se envían como formulario. No ve formularios dentro de marcos (muchos pagos van así) ni en páginas http. Un campo que el sitio traía relleno cuenta como entregado. Los sitios que mandan los datos por otra vía (muchas aplicaciones modernas), los que piden datos en varios pasos y los campos sin nombre ni etiqueta reconocible se le escapan. Tampoco sabe si el envío llegó.
- **El pago es de mentira y el candado también.** No hay proveedor de pagos ni servidor: el plan es un dato guardado en el navegador, y quien sepa abrir las herramientas del navegador lo activa sin pagar. Para cobrar de verdad hace falta un proveedor (Mercado Pago, Payku, Stripe) y comprobar el pago en un servidor, y eso rompe el "todo queda en tu equipo": habría una cuenta y un correo. El precio es un ejemplo, no está validado con nadie.
- **Cobrar por la carta es discutible.** Pedir que eliminen tus datos es un derecho y es gratis por ley; Locky Plus cobra por la comodidad (armarla, dirigirla, seguir el plazo), no por el derecho. El equipo decidió dejarla dentro del plan; la alternativa era dejar la carta gratis y cobrar solo el seguimiento. Quien no pague puede escribir la solicitud por su cuenta, pero sin plan Locky no le muestra a qué empresas escribirle.
- **Lo automático puede anotar de más.** En "Automático", y en "Preguntar" para sitios ya conocidos, Locky anota sin preguntar: si el formulario era de otra persona (le compraste algo a tu mamá con sus datos) o el envío falló, igual queda anotado. Está "Deshacer", pero dura lo que dura la tarjeta; después hay que borrar todo desde el tablero, porque todavía no se puede quitar una empresa sola.
- **El número del ícono no tiene reloj.** Para no pedir otro permiso (`alarms`), se recalcula cuando navegas o abres la ventana o el tablero. Un plazo que vence con el navegador quieto aparece recién en la página siguiente.
- **El "?" de política se guía por la dirección y el título.** Una política en `/legal` con título genérico no lo enciende, y una página que solo menciona "privacidad" en el título sí. Para eso el título de cada página pasa por el trabajo de fondo de la extensión; no se guarda.
- **Al abrir la ventana Locky mira la página sin que aprietes un botón** (rastreadores, y la política si parece una). Queda anotado por sitio. Es más cómodo, pero es Locky decidiendo por ti: no hay un interruptor aparte: la única forma de evitarlo hoy es apagar Locky entero.
- **"No preguntar más aquí" deja de anotar ese sitio**, no solo de preguntar. La lista de sitios callados queda en el equipo y se borra con "Borrar todo".
- **El recorrido completo se prueba solo, pero en páginas de mentira.** `npm run recorrido` (`pruebas/recorrido.mjs`) hace 17 pasos en un Chromium aparte con la extensión cargada: chat, formularios en los tres niveles, ventana, "?" de política, pago simulado, carta, plazo y cierre. Pasó 5 vueltas seguidas. No cubre sitios reales ni el clic real en el ícono (la ventana se abre como pestaña), y el plazo vencido se fabrica cambiando la fecha a mano.
- **El registro parte vacío.** No sabe a quién le diste datos antes de instalarlo, salvo que lo agregues a mano.
- **El plazo no conoce los feriados** y corre desde que la persona marca "Ya la envié", no desde que el correo salió. Locky no lee la respuesta de la empresa: hay que marcarla.
- **La carta no es asesoría legal.** Los artículos se tomaron del texto de las leyes, pero no la revisó un abogado.
- **La carta lista para enviar depende de tu correo web.** Solo hay botón para Gmail y Outlook personal; para el resto queda el programa de correo o copiar el texto. Se abre en la cuenta que tengas iniciada, que puede no ser la que quieres. La carta viaja en la dirección del enlace hacia Google o Microsoft, que igual la reciben al enviarla, y puede quedar en el historial del navegador con tu nombre y RUT. Como Locky no guarda tus datos, hay que escribirlos de nuevo cada vez que abres el tablero. Y Locky no sabe si de verdad apretaste enviar: "Ya la envié" lo marcas tú. Probado armando el enlace, no enviando un correo real.
- **El riesgo por empresa es una suma simple** con pesos puestos a mano, no una medición.
- **El rastreo se compara con una lista corta.** Son 27 empresas escritas a mano; las listas serias tienen decenas de miles de reglas. Lo que no está en la lista aparece solo como "sitios ajenos", sin decir qué hace. En Brave, que ya bloquea rastreadores, se ven menos de los que el sitio intenta cargar. Locky muestra, no bloquea.
- **El cruce con la política compara palabras con hechos.** Si el lector de políticas se equivocó, el cruce también. Por eso dice "no encontré" y no acusa al sitio.
- **Marca cosas que no son personas.** Dos palabras con mayúscula que no conoce las toma por un nombre ("Scotland Yard", "Ziehl Nielsen"). En los datasets fue el 1 % de sus marcas.
- **Un nombre suelto no avisa por sí solo.** "Camila Rojas" sin nada delicado al lado pasa, para no alarmar con cada persona conocida que se nombra.
- **Solo ve lo que está en sus listas y patrones.** En el control se le pasaron: un teléfono dictado en palabras, un nombre dicho con otra frase ("mi nombre completo es"), un oficio que no está en la lista (pastor) y una descripción que apunta a una sola persona sin decir un cargo ("la señora que vende sopaipillas al lado de la comisaría").
- **Un cuento pasa sin aviso.** Las palabras "novela", "personaje", "ficción", "inventado" o "un cuento" apagan el aviso de pistas: quien disfraza su propio caso de cuento pasa. Avisa igual si lleva RUT, correo, teléfono, dirección, documento o tarjeta. El "te cuento que…" de todos los días ya no lo apaga, pero la regla es una lista de frases y se le escaparán otras.
- **El cargo único no se generaliza.** Locky lo marca y pide a la persona que lo cambie; no sabe reescribirlo.
- **La cuenta es una estimación.** Supone que la edad, el sexo y el oficio no dependen entre sí, y el Censo cuenta a quien vive en la comuna, no a quien trabaja ahí. Por eso se muestra en rangos.
- **Sin comuna no puede contar.** Avisa igual si hay varias pistas, pero sin número.
- **Los datos sensibles no entran en la cuenta.** Salud, religión y los demás suben el nivel del aviso, pero no hay cifras por comuna para achicar el número.
- **No ve biométricos ni perfil biológico,** que la ley también llama sensibles: casi nunca van escritos en un chat.
- **Mira un mensaje a la vez.** Varios mensajes juntos delatan más que uno.
- **Lo repuesto queda en la página.** El dato original que se repone en la respuesta lo podría leer el código del propio sitio.
- **Generalizar puede empeorar la respuesta** del chatbot.
- **Probado solo en el chat de mentira.** En ChatGPT, Claude y Gemini falta probar que frene el envío y cambie el texto.
- **Locky no envía la solicitud ni puede comprobar que borraron.** Solo conoce el correo del sitio si leíste su política y traía uno. Los derechos de la Ley 21.719 todavía no rigen.
- **Si avisa demasiado, la gente deja de leer.** No está medido.

## Uso de IA

El código se escribió durante el evento con Claude Code. Locky no usa ninguna IA para revisar lo que escribes: el filtro antes de enviar son reglas y cuentas, y corre en el navegador. La única parte que puede usar una IA es el lector de políticas de privacidad, y solo si la persona pone su propia clave de Anthropic; ahí se envía el texto de la página que Locky reconoció como política. Los textos de entrega también se redactaron con Claude Code y los revisó el equipo.
