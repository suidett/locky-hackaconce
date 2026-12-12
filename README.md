# Locky · Hackaconce 2026 · Track 01 · Camino Construir

**Una extensión de navegador que te avisa, antes de enviar algo a un chatbot, si las pistas juntas apuntan a pocas personas, aunque no pongas tu nombre ni tu RUT.** Te propone una versión más general y tú decides qué se envía. Después, te ayuda a saber a qué empresas les diste datos y a pedir que los eliminen.

> «Aunque un mensaje no tenga mi nombre ni mi RUT, una IA podría adivinar quién soy… ¿Cómo detecta eso su solución y cómo me avisa antes de que envíe el mensaje?»

Equipo Locky, mesa 01. Prototipo hecho el 12-12-2026 con datos inventados; no hay datos reales de personas en ningún lado.

## Qué es

Locky tiene dos partes, las dos dentro de la extensión [`extension/`](extension/):

| | Qué hace |
|---|---|
| **Locky Aviso** (antes de enviar) | Busca datos directos (RUT, correo, teléfono, nombre, dirección) y pistas (edad, comuna, oficio, sexo), más los datos sensibles de la Ley 21.719 (salud, religión, política o sindicato, origen, sexualidad o género, situación económica). **Cuenta a cuántas personas apuntan las pistas juntas**, con datos públicos de las 346 comunas (INE y Censo 2024). Avisa antes de enviar, propone una versión general (la edad pasa a su decena, la comuna a su región, lo directo a una ficha como `[RUT_a3f]`) y tú decides. El original queda cifrado en tu equipo y se repone en la respuesta, solo en tu pantalla. |
| **Locky Registro** (lo que ya entregaste) | Anota qué clase de dato le diste a qué sitio y cuándo (nunca el valor), lee políticas de privacidad con ocho preguntas, muestra quién te sigue en la página y arma la carta de eliminación con la ley que rige ese día. Abre Gmail u Outlook con la carta redactada; la envías tú. La carta y su seguimiento van en un plan de pago que hoy es simulado. |

**El filtro no es una IA.** Son reglas, listas y una cuenta; corre en el navegador y no envía nada. La única parte que puede usar una IA es el resumen opcional de políticas con Claude, y solo si la persona pone su propia clave y aprieta el botón.

## Qué se entrega

| Pieza | Dónde |
|---|---|
| Extensión (código, pruebas, mediciones) | [`extension/`](extension/) y su [README](extension/README.md) |
| Láminas (5, con "Dónde falla nuestra solución") | [`extension/entrega/laminas.pdf`](extension/entrega/laminas.pdf) |
| Hoja de riesgos (plantilla del evento, una página) | [`extension/entrega/hoja-de-riesgos.docx`](extension/entrega/hoja-de-riesgos.docx). El detalle, con los 16 riesgos en una tabla: [`hoja-de-riesgos.md`](extension/entrega/hoja-de-riesgos.md) y su [PDF](extension/entrega/hoja-de-riesgos.pdf) |
| Descripción de 100 palabras | [`extension/entrega/descripcion-100-palabras.md`](extension/entrega/descripcion-100-palabras.md) |
| Uso de IA | [`extension/entrega/uso-de-ia.md`](extension/entrega/uso-de-ia.md) |

## Cómo se mide

Con mensajes inventados, en dos sets (`npm run medir` y `npm run control`, dentro de `extension/`):

| Set | Resultado |
|---|---|
| `control.json` (20 mensajes que no se miraron al ajustar el filtro) | **16 de 20.** Se le pasaron 4 de 12 que debían avisar, y 0 falsas alarmas en 8. Antes de ajustar: 10 de 20. |
| `casos.json` (46 mensajes, con los que se ajustó) | 46 de 46. No cuenta: el filtro aprendió esos casos. |
| MEDDOCAN test (250 casos clínicos de terceros) | 95 %. Son fichas ordenadas: en un chat será menos. |
| ai4privacy-es (15.427 mensajes de España y México) | 57 %. Con este set se ajustó. |

## Dónde falla

La lista completa está en la sección "Dónde falla" del [README de la extensión](extension/README.md) y la hoja de riesgos tiene 16 riesgos. Lo principal:

- Se le pasan mensajes: en el control, 4 de 12. Y los casos los escribimos nosotros mismos.
- Solo ve lo que está en sus listas y patrones. Un cuento ("novela", "ficción") pasa sin aviso.
- Mira un mensaje a la vez: varios mensajes juntos delatan más.
- La cuenta es una estimación (supone que edad, sexo y oficio no dependen entre sí). Sin comuna no puede contar.
- Probado solo en un chat de mentira: falta probar que frene el envío en ChatGPT, Claude y Gemini.
- Seudonimizar no es anonimizar: el texto que sale al chatbot sigue siendo dato personal (Ley 21.719, art. 2 k y l).
- Pide un permiso amplio (correr en todas las páginas https para ver formularios) y la carta viaja en el enlace hacia Gmail u Outlook.
- El pago del plan es simulado, y "Borrar todo" quedó detrás del plan: debería ser gratis.
- La carta de eliminación no la revisó un abogado, y Locky no puede comprobar que borraron.

## La ley

Hoy rige la **Ley 19.628**: se pide la eliminación según su art. 12, la empresa tiene 2 días hábiles (art. 16) y, si no responde, se reclama ante el juez de letras en lo civil o, en una relación de consumo, ante el SERNAC (art. 15 bis de la Ley 19.496). La **Ley 21.719** rige desde el **15-10-2027**: 30 días corridos prorrogables, una Agencia que fiscaliza, y deroga ese art. 15 bis. La carta de Locky cita la ley que rige el día en que se arma. Detalle verificado en [`docs/legal/guia-ley-21719.md`](docs/legal/guia-ley-21719.md).

## Probarlo

Dentro de `extension/` (hace falta Node):

```bash
npm test
npm run medir
```

Para instalarla: `brave://extensions` (o `chrome://extensions`), activar "Modo de desarrollador", "Cargar descomprimida" y elegir la carpeta `extension/`. Para probarla sin datos reales hay un chat de mentira (`prueba/chat.html`) y una tienda de mentira (`prueba/formulario.html`).

## Estructura del repositorio

| Carpeta | Qué hay |
|---|---|
| [`extension/`](extension/) | **La entrega**: la extensión, sus pruebas y mediciones, y los textos de entrega en `entrega/` |
| [`docs/`](docs/README.md) | Enfoque del ecosistema, material comercial, guía legal, investigación con fuentes y branding |
| [`huella/`](huella/README.md), `servidor.py`, `evaluar.py`, `static/`, `detector/`, `datos/` | Prototipos anteriores (uno en Python con un atacante de IA local, y `detector/`, un detector en el navegador que se rehízo en la extensión). No son la entrega |

## Uso de IA y material previo

- **Herramientas de IA:** Claude (Claude Code) para escribir el código, investigar, redactar los textos de entrega y hacer el branding y el video. El producto no usa IA para revisar lo que escribes. Detalle en [`extension/entrega/uso-de-ia.md`](extension/entrega/uso-de-ia.md).
- **Material previo (permitido por las bases, sección 9.2):** investigación sobre el problema hecha antes del evento (informe de Claude Duet, PDF de investigación del equipo, notas de la Ley 21.719). No se reutilizó código previo.
- **Datos:** solo mensajes y personas inventados, datos públicos agregados (INE, Censo 2024) y datasets sintéticos de terceros. Ningún dato personal real.
