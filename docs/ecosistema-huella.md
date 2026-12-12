# Ecosistema Locky: antes y después de enviar

Decisión del equipo del 12-12-2026: Locky pasa a ser un **ecosistema de dos módulos** que cubre los cuatro puntos que pide el Track 01: *cuidar lo que revelan, darse cuenta antes de enviar, entender qué se guarda y poder pedir que lo borren*.

| | Módulo 1: **Locky Aviso** (antes de enviar) | Módulo 2: **Locky Registro** (lo que ya entregaste) |
|---|---|---|
| Qué es | Harness entre tu mensaje y cualquier chatbot | Rastreador de dónde están tus datos y quién te pidió consentimiento |
| Problema | Una IA puede saber quién eres aunque no pongas tu nombre ni tu RUT | No sabes qué empresas tienen tus datos ni cómo pedir que los borren |
| Qué hace | Detecta, seudonimiza, propone una versión segura y restaura tus datos en la respuesta | Arma tu mapa de empresas, avisa cuando un sitio te pide datos y gestiona solicitudes de borrado |
| Estado hoy | **Construido** (ver README principal) | **Flujo para la demo** con un perfil ficticio |
| Precedentes | CUBIG LLM Capsule (Corea), Acompany Secure Chat (Japón), Prompt Security (Israel) | Mine (Israel, su app la compró McAfee en 2025), Incogni (Europa) |

**Frase del ecosistema:** «Antes de enviar, Locky te protege. Después, te ayuda a recuperar lo que ya entregaste.»

---

## Módulo 1: Locky Aviso (harness de privacidad)

### Decisiones

1. **Seudonimizar, no "encriptar" el mensaje.** Un modelo no puede leer texto cifrado. Locky cambia los datos por etiquetas (`[NOMBRE_1]`, `[RUT_1]`), el chatbot responde sobre las etiquetas y Locky repone los datos reales en la respuesta. El cifrado (AES-256-GCM) se usa para guardar la tabla de equivalencias en la bóveda local.
2. **Detector de lo que te identifica, no solo de nombres y RUT.** Detecta comuna, ciudad, profesión, edad, salud, familia, migración y otras pistas indirectas, y sugiere una versión más anónima **que mantiene la intención de la pregunta**: solo generaliza lo que la pregunta no necesita.
3. **Dos tipos de aviso, alineados con la Ley 21.719** (texto ya publicado; rige desde el 15-10-2027):

   | Aviso | Qué incluye | Base legal |
   |---|---|---|
   | 🔴 **Dato sensible** | Lista cerrada: origen étnico o racial; afiliación política, sindical o gremial; situación socioeconómica; convicciones ideológicas o filosóficas; creencias religiosas; salud; perfil biológico; datos biométricos; vida sexual, orientación sexual e identidad de género | Art. 2 g: datos sensibles |
   | 🟡/🔴 **Te hace identificable** | Combinación de comuna + profesión + edad + otras pistas, con su puntaje de riesgo | Art. 2 f: persona identificable "directa o indirectamente" |

   Ojo con el lenguaje: **la comuna, la profesión o la edad no son "datos sensibles"** en la ley. Son datos que, combinados, te hacen identificable. Decirlo bien suma en el criterio de seguridad y ética.
4. **No se guarda nada en nuestros servidores.** La bóveda vive en memoria y se borra al terminar la sesión o con «Borrar todo» (borrado criptográfico: se destruye la llave).
5. **El trabajo sensible ocurre en el equipo del usuario.** Detección, etiquetas y restauración son locales. Solo sale el texto que el usuario elige, ya sin identificadores directos.

**Lo que no prometemos:** el texto ya tapado sí llega al proveedor del chatbot y Locky no controla su política de retención. Por eso sale sin datos que identifiquen directamente y con las pistas generalizadas.

---

## Módulo 2: Locky Registro (dónde están tus datos y cómo borrarlos)

### Cómo funciona

1. **Mapa inicial desde tu correo**, como hacía Mine: Locky lee **solo remitente y asunto** (bienvenidas, boletas, newsletters, "confirma tu cuenta") y arma la lista de empresas que probablemente tienen tus datos. Nunca abre el contenido, procesa en local y se puede desconectar.
2. **Protección en tiempo real desde la instalación:** cuando entras a un sitio que te pide correo, RUT o teléfono, o que tiene una casilla de consentimiento, Locky avisa: *«Este sitio pide tu correo y tu RUT. ¿Lo agrego a tu registro?»*. Si aceptas, queda registrado con fecha y qué datos entregaste.
   - Requiere una **extensión de navegador**: una página web no puede ver los formularios de otros sitios.
3. **Borrado con un botón:** para cada empresa, Locky redacta la solicitud de eliminación con su fundamento legal y la envía **desde el correo del propio usuario**, o con un mandato firmado, para que la empresa no la rechace por no poder verificar la identidad.
4. **Seguimiento:** Locky cuenta el plazo y, si la empresa no responde, te avisa y te prepara el reclamo listo para presentar.

### Base legal (hoy y desde octubre de 2027)

| | Hoy: Ley 19.628 (vigente) | Desde el 15-10-2027: Ley 21.719 |
|---|---|---|
| Derecho | Pedir información, modificación, eliminación o bloqueo (art. 12). Eliminación si el dato carece de fundamento legal, está caduco, o lo entregaste voluntariamente o se usa para comunicaciones comerciales | Acceso, rectificación, supresión, oposición y portabilidad (ARCO-P). La solicitud de supresión debe indicar una causal del art. 7 y se puede presentar mediante mandatario (art. 4) |
| Plazo de la empresa | **2 días hábiles** para pronunciarse (art. 16) | **30 días corridos**, prorrogables por otros 30 (art. 11) |
| Si no responde | Acción ante el **juez de letras en lo civil** del domicilio del responsable (art. 16) | Reclamo ante la **Agencia de Protección de Datos Personales** dentro de 30 días hábiles (arts. 11 y 41) |
| Vía alternativa | **SERNAC**, cuando hay relación de consumo (art. 15 bis de la Ley 19.496, agregado por la Ley 21.398 en 2021) | **Se elimina:** la Ley 21.719 deroga el art. 15 bis de la Ley 19.496; la Agencia pasa a ser la vía |

**Frase para el pitch:** «Hoy la ley le da a la empresa 2 días hábiles para responder; desde octubre de 2027 serán 30 días y habrá una Agencia que fiscalice. Locky funciona con las dos.»

**Lo que no podemos hacer por el usuario:** demandar en su nombre sin mandato y sin abogado. Lo realista es preparar el reclamo (SERNAC o tribunal) para que el usuario lo presente, o derivarlo a una red de abogados en una fase posterior.

### Datos que guarda Locky Registro

El seguimiento de plazos obliga a recordar a qué empresas les pediste el borrado y cuándo. Ese registro se guarda **cifrado en el dispositivo del usuario**, nunca en servidores de Locky. Frase correcta: «no guardamos nada en nuestros servidores», no «no se guarda nada».

---

## Qué se muestra hoy en la demo

| Parte | Hoy | Cómo se presenta |
|---|---|---|
| Locky Aviso: detector, seudonimización, versión segura y restauración | Funciona | Demo en vivo con un perfil ficticio del kit |
| Locky Registro: mapa desde el correo | Flujo con una **bandeja ficticia** del mismo perfil | «Así se ve el flujo» |
| Locky Registro: aviso en tiempo real | Un **formulario ficticio** | «Así se ve el flujo» |
| Locky Registro: solicitud de borrado | Carta generada con fundamento legal y estado "enviada" | Flujo, sin envío real |

Reglas: nada de datos reales (ni bandejas reales ni Gmail conectado). Lo simulado se dice en voz alta: «esto es la fase 2; lo que ven es el flujo». Reconocer los límites suma puntos según la organización.

## Una sola historia para la demo

Un mismo perfil ficticio recorre las dos pantallas:

1. **Locky Aviso:** escribe a un chatbot una pregunta con su comuna, su trabajo y un diagnóstico. Locky muestra qué deduce una IA, marca el dato sensible, propone la versión segura y restaura los datos en la respuesta.
2. **Locky Registro:** abre su mapa con las empresas que tienen sus datos. Locky marca dos que no usa hace años, genera la solicitud de borrado con un botón y muestra el plazo corriendo.

## Verificado contra el texto oficial (BCN)

- Art. 12 y art. 16 de la Ley 19.628 vigente: eliminación y plazo de 2 días hábiles con juez civil.
- Art. 11 de la Ley 21.719: 30 días corridos, prorrogables una vez por 30 (los "2 días hábiles" de esa ley son solo para el bloqueo temporal).
- La guía completa de la ley está en [legal/guia-ley-21719.md](legal/guia-ley-21719.md).

## Fuentes

- Art. 16 de la Ley 19.628 (2 días hábiles y juez de letras): [iura.cl](https://iura.cl/19628/16) · [LeyChile](https://www.bcn.cl/leychile/navegar?idNorma=141599)
- Solicitud de derechos ARCO: [ChileAtiende](https://www.chileatiende.gob.cl/fichas/112661-solicitud-de-derechos-arco-proteccion-de-la-vida-privada)
- Art. 15 bis de la Ley 19.496 y SERNAC: [Carey](https://www.carey.cl/sernac-define-nuevos-lineamientos-sobre-datos-personales-de-consumidores) · [SERNAC](https://sernac.cl/portal/604/w3-propertyvalue-66795.html)
- Ley 21.719 y su postergación al 15-10-2027 por la Ley 21.855: ver [investigacion/notas/ley_21719_pymes.md](investigacion/notas/ley_21719_pymes.md)
- Mine, CUBIG, Acompany y Prompt Security: investigación comercial de Martín del 12-12-2026, disponible si el equipo la necesita.
