> **Nota:** este es el contexto de la sesión de preparación de Martín (área comercial), escrito la noche del 11-dic. Ahí la idea se llamaba "Velo", su nombre de trabajo; **el equipo eligió "Locky"** (ver el README principal), que es la misma idea con un diseño técnico más riguroso. Donde este archivo y el README difieran en lo técnico, manda el README.

# Hackaconce 2026: contexto completo del equipo

Actualizado el 11 de diciembre de 2026, la noche antes del evento. Este archivo reúne todo lo que se investigó y decidió en la sesión de preparación: el evento y sus reglas, el marco legal, la competencia, la propuesta Velo, el plan del día, el pitch y lo que falta verificar.

---

## 1. El evento

| Dato | Detalle |
|---|---|
| Nombre | Hackaconce 2026: IA segura para las personas |
| Fecha y hora | Sábado 12 de diciembre de 2026. Llegada 08:30, inicio 09:00, **cierre de entregas 15:20** |
| Lugar | UDD Concepción, sede Pedro de Valdivia, Facultad de Ingeniería, Gimnasio 204, Av. Sanhueza 1750 |
| Organizan | Carrera de Informática UDD y EdEm (Rodolfo Baquedano, Paula Vásquez-Henríquez, Sebastián Aguilar) |
| Formato | Equipos de 4, 60 cupos, 4 tracks |
| Premios | CLP 300.000 / 200.000 / 100.000 por equipo y US$100 en créditos de la API de Claude para cada equipo |
| Llevar | Computador, cargador y carnet. Se entra con el QR del carnet y luego hay que seguir las flechas hasta la sala |
| Dudas | Discord del evento |

Fuentes: [ficha en andresospina.co](https://andresospina.co/eventos-ia/evento/hackaconce-ia-segura-concepcion-2026/), [Luma](https://luma.com/05xxh1an) y los dos videos oficiales del Discord (transcripción en `hackaconce_videos/transcripciones.txt`).

### Reglas clave (videos oficiales del Discord)

- **Tracks:** Privacidad y datos personales · Desinformación y deepfakes · IA justa e inclusiva · Cuidado de personas vulnerables.
- **Elección de track:** el sábado en la mañana, en la web, durante unos pocos minutos. **4 equipos por track, por orden de llegada.** Un track lleno queda cerrado, así que el equipo debe llevar un **track de respaldo** y tener a alguien listo para inscribirse apenas se abra.
- **Caminos** (ninguno tiene ventaja):
  - **Explorar:** analizar o auditar una IA que ya existe.
  - **Construir:** un prototipo con código.
  - **Proponer:** una política o protocolo aplicado a un caso real.
- **Criterios del jurado:** impacto, seguridad y ética, la solución, creatividad y presentación. **El modelo de negocio no figura como criterio.**
- **"Reconocer dónde falla su solución no resta. Suma."**
- **Regla del track:** nada de datos reales, ni propios ni ajenos.
- **Lema general:** "No buscamos la IA más potente. Buscamos soluciones que protejan a personas reales, aquí, en Chile."

### El track 1: Privacidad y datos personales

Lo que dice el video del track:

- Según Cadem, el **28% de los chilenos** le ha contado a una IA algo que le da vergüenza contarle a otra persona.
- Un estudio de 2024 mostró que **GPT-4 adivinaba ubicación, ingresos o sexo con 85% de acierto** solo leyendo comentarios, sin ningún dato personal. Probablemente es *Beyond Memorization: Violating Privacy via Inference with Large Language Models* (Staab y otros, ETH Zúrich, 2024). Hay que confirmarlo antes de citarlo.
- "Borrar nombres y RUT no basta: lo que se cuela es el contexto."
- La nueva ley de datos recién rige en octubre de 2027.
- Qué busca el track: soluciones que ayuden a las personas a **cuidar lo que revelan**, **darse cuenta antes de enviar**, **entender qué se guarda** y **poder pedir que lo borren**.
- Ideas que sugiere la organización:
  - **Explorar:** auditar qué deducen distintos chatbots a partir de **3 perfiles ficticios que vienen en el kit**.
  - **Construir:** **una extensión que lee tu mensaje y te avisa qué revela antes de enviarlo.**
  - **Proponer:** un protocolo para que una universidad o un CESFAM use chatbots sin pedir datos de más.

**La pregunta del jurado** (publicada por la organización):

> «Aunque un mensaje no tenga mi nombre ni mi RUT, una IA podría adivinar quién soy con otros detalles, como mi comuna, mi trabajo o una enfermedad que menciono. ¿Cómo detecta eso su solución y cómo me avisa antes de que envíe el mensaje?»

Lecturas que recomienda la organización: Ley 21.719 (Academia Judicial), "Los desafíos de la nueva ley" (CIPER, 2025), el caso Samsung y ChatGPT (CPO Magazine, 2023) y "Extracting Training Data from Large Language Models" (Carlini y otros, 2021).

---

## 2. El equipo y las decisiones tomadas

- **Martín:** rol 100% comercial. Se encarga del problema, la validación, el impacto, el modelo y el pitch.
- **Resto del equipo:** mayoría desarrolladores (Danilo, Matías y un tercer integrante).
- **Track elegido:** Privacidad y datos personales. Respaldo recomendado: Cuidado de personas vulnerables.
- **Objetivo:** ganar este hackatón, no armar una empresa a largo plazo.
- **Cliente preferido al inicio:** B2B (pymes). Como el jurado no evalúa negocio y el track habla de personas, el foco pasa a las personas y el B2B queda como la vía de llegada (ver sección 5).

### Ideas que se discutieron en el grupo y su evaluación

| Idea | Quién | Evaluación |
|---|---|---|
| Gestionar el consentimiento y borrar personas de la base de datos | Matías | Es real y tedioso, pero ya lo venden 9 plataformas chilenas y no responde la pregunta del jurado. Lo que sí rescata el track es que **la persona** pueda pedir el borrado: sirve como extra de Velo (generar la solicitud de borrado). |
| Devtool agéntica en Go que audita código en busca de datos personales | Danilo | Entretenida de construir, pero su usuario es un desarrollador y no "las personas", la demo es una terminal y no responde la pregunta. Se reubica como **Velo SDK** en los próximos pasos. |
| "Modelo de encriptación" | Matías | Cifrar protege datos guardados o en tránsito, pero no evita que una IA deduzca quién eres por el contexto. |
| Paper DSI (*Transformer Memory as a Differentiable Search Index*, Tay y otros, Google, 2022, [arXiv](https://arxiv.org/abs/2202.06991)) | Matías | Un transformer que memoriza un corpus completo en sus parámetros. No sirve como base: no se puede entrenar en un día y guardar datos personales en pesos es lo contrario de la privacidad (no se pueden borrar). **Sirve como argumento del pitch:** "una vez que un dato entra a un modelo, no hay botón de borrar; por eso Velo actúa antes". |

---

## 3. Marco legal chileno (verificado)

- **La Ley 21.719 todavía no rige.** Se publicó el 13-dic-2024 y debía regir el 1-dic-2026, pero la **Ley 21.855** (DO 23-nov-2026) la postergó al **15 de octubre de 2027**. Hasta entonces rige la Ley 19.628. Fuentes: [Garrigues](https://www.garrigues.com/es_ES/noticia/chile-aplaza-octubre-2027-entrada-vigencia-nueva-ley-proteccion-datos-personales-modifica), [Ley Chile 21.855](https://www.bcn.cl/leychile/navegar?idNorma=1230520) y [Diario Constitucional](https://www.diarioconstitucional.cl/estudios-juridicos/se-publica-ley-que-posterga-la-entrada-en-vigencia-de-la-ley-de-proteccion-de-datos-personales-al-15).
- Varias plataformas (datOK, iDataSeguro, Helper) dicen erróneamente que rige desde el 1-dic-2026. **No hay que repetirlo.**
- **La ley no fija "72 horas"** para notificar brechas: dice "sin dilaciones indebidas" (art. 14 sexies). Las 72 horas vienen del RGPD o de la Ley 21.663.
- **Obligaciones:** base de licitud (arts. 12 y 13); derechos ARCO-P con respuesta en 30 días corridos, prorrogables por otros 30 (art. 11); seguridad proporcional, donde **la ley nombra la seudonimización** (art. 14 quinquies), que es la base legal de Velo; aviso de brechas; proveedores sujetos al art. 15 bis; biometría como dato sensible; transferencias internacionales sin lista de países adecuados ni cláusulas tipo todavía.
- **Multas:** leves hasta 5.000 UTM, graves hasta 10.000 y gravísimas hasta 20.000. Durante el primer año de vigencia la Agencia **puede** limitarse a amonestar a las pymes, pero la amonestación queda en un registro público.
- **Agencia de Protección de Datos:** aún no tiene consejeros. El plazo para designarlos vence el 15-ene-2027.
- **Preparación de las empresas:** el 72% no está preparado; **entre las pequeñas, el 90%** (LemonTech/ACEC, 127 organizaciones, sept-2026, [Emol](https://www.emol.com/noticias/Economia/2026/09/23/1212212/pymes-ley-proteccion-datos-personales.html)).
- **Gancho correcto:** "quedan 10 meses y el 90% de las pequeñas empresas no está lista".

---

## 4. Competencia

### Las 9 plataformas chilenas (cumplimiento de la ley, no "protección simple")

| # | Plataforma | Qué hace |
|---|---|---|
| 1 | [datOK](https://datok.cl/) | Cumplimiento integral. Asistente sobre la API de Claude. CLP 49.990 o 99.990 al mes |
| 2 | [iDataSeguro](https://idataseguro.cl/) | Registro de tratamiento, portal ARCO, brechas y consentimiento |
| 3 | [Confirmer360](https://primaris.cl/servicios/software-ley-datos-personales/) | SaaS modular con consultoría, para medianas y grandes |
| 4 | [SmartDPO](https://www.smartdpo.cl/) | SaaS guiado con plantillas para pymes |
| 5 | [Datta360](https://www.datta360.cl/) | Delegado de datos externo, registro y capacitación |
| 6 | [PDP Suite](https://pdpsuite.com/software-ley-21719) | Consentimientos, solicitudes, registro y riesgos |
| 7 | [Datos al Día](https://datosaldia.cl/) | Plataforma con estudio jurídico |
| 8 | [Helper](http://www.helper.cl/helper/) | Plataforma con portal de solicitudes |
| 9 | [Askesis](https://cumplimiento.askesis.cl/) | Asesor legal con IA y simulación de phishing |

También existe Ley de Datos Fácil, que arma el registro y responde reclamos con IA.

### Quienes sí hacen "protección simple" (todos extranjeros)

Ocultia (España, anonimiza en el navegador), Private AI (Canadá), Skyflow, Nightfall y Harmonic (EE. UU.), Lakera (comprada por Check Point) y Microsoft Presidio (open source). **Ninguno reconoce el RUT ni estima el riesgo de reidentificación por contexto chileno.**

### Riesgo competitivo dentro del hackatón

La organización sugiere construir una extensión que avisa antes de enviar, así que es probable que **otros equipos del track hagan algo parecido**. La diferencia tiene que venir del enfoque chileno, del indicador "1 de N", de la reescritura segura y de reconocer los límites con honestidad.

---

## 5. La propuesta: Velo

> Nota: Velo es el nombre que propusimos para **nuestro producto**. No es una startup que exista. El nombre es provisorio.

### Qué es

Una capa que revisa tu mensaje **antes** de que lo envíes a un chatbot o a una IA. Detecta lo que revela de ti (o de otra persona), te muestra el riesgo de que te identifiquen y te propone una versión segura.

### El problema

- La gente le cuenta a la IA cosas íntimas: el 28% de los chilenos, según Cadem.
- No basta con borrar el nombre y el RUT. La IA deduce quién eres por el contexto: GPT-4 acierta 85% en ubicación, ingresos o sexo (estudio de 2024).
- En el trabajo, el 22% de lo que se pega en IA contiene datos personales o de pago y el 82% se hace desde cuentas personales ([Emol/LayerX](https://www.emol.com/noticias/Economia/2026/07/22/1206409/mal-uso-ia-proteccion-datos.html)).
- Una vez que un dato entra a un modelo, borrarlo es casi imposible (DSI, Carlini 2021).

### Cómo funciona (3 capas)

1. **Datos directos, detectados en el navegador del usuario:** RUT con dígito verificador (módulo 11), nombres, teléfonos +56 9, correos y cuentas bancarias. Son reglas y listas en JavaScript (ver "Arquitectura").
2. **Datos que juntos te delatan, también en el navegador del usuario:** comuna (lista de las 346), profesión o cargo, enfermedad, empleador, edad y fechas. Con la población de cada comuna (INE) se calcula un indicador fácil de entender: **"con este mensaje eres 1 de unas 12 personas"**. Es una estimación y en la demo se dice así.
3. **Claude, sobre el texto ya tapado:** detecta el contexto que las listas no ven ("la única profesora de música del liceo"), explica **qué se puede deducir** y **reescribe** el mensaje de forma más general ("Tomé" pasa a "Región del Biobío", "diabetes" a "condición de salud"). Así se pasa de "1 de 12" a "1 de 40.000".

**El aviso antes de enviar:** un semáforo verde, amarillo o rojo en la caja de texto mientras escribes, con dos botones: **"Enviar versión segura"** y "Enviar igual".

**Extra opcional:** generar la solicitud de borrado para enviar a una empresa, que responde a la parte del track de "poder pedir que lo borren".

### La respuesta literal a la pregunta del jurado

"Lo detectamos en dos niveles. Primero, reglas locales que reconocen comuna, profesión y enfermedad y calculan entre cuántas personas te escondes. Segundo, Claude revisa el contexto que las reglas no ven. Te avisamos con un semáforo en la caja de texto antes de enviar, y te ofrecemos una versión que dice lo mismo sin delatarte."

### Cómo lo usa una persona: formato del producto

**Velo no es una skill de Claude.** Una skill corre dentro de Claude, así que el mensaje ya habría llegado a la IA antes de revisarlo, que es justo lo que se quiere evitar.

| Formato | Para quién | Rol |
|---|---|---|
| **Extensión de Chrome** sobre ChatGPT, Gemini o Claude web | Personas | **El producto real** |
| **Velo SDK**: widget para el chatbot propio de una institución | CESFAM, universidades, pymes con chatbot o WhatsApp de atención | Vía de llegada (pitch, próximos pasos). Ahí entra la idea de devtool de Danilo |
| **Página web con chat simulado** | Jurado | **Lo que se construye y se muestra el sábado** |

**Recorrido de usuario (perfil ficticio, Camila):**

1. Instala "Velo" desde la Chrome Web Store.
2. Abre chatgpt.com y escribe: *"Soy dentista en Tomé, tengo diabetes y no sé si pedir licencia…"*
3. Mientras escribe, un **circulito junto al botón de enviar** pasa de verde a amarillo y luego a rojo.
4. Si hace clic, se abre un panel: *"Tu mensaje revela tu comuna (Tomé), tu profesión (dentista) y tu salud (diabetes). Con eso eres 1 de unas 12 personas."*
5. Tiene dos botones: **"Usar versión segura"**, que reemplaza el texto por *"Soy profesional de la salud en el Biobío y tengo una condición crónica…"*, o **"Enviar igual"**.
6. Camila decide y envía. **Velo avisa, nunca bloquea.** No cambia de página ni copia y pega nada: Velo aparece donde ya escribe.

### Arquitectura

| Parte | Dónde corre | Qué hace |
|---|---|---|
| **Motor de detección** (capas 1 y 2) | **En el navegador**, en JavaScript, el mismo código en la página web y en la extensión | Valida el RUT (módulo 11) y detecta nombres, teléfonos +56 9, correos y cuentas. Usa listas de las 346 comunas con su población (INE), profesiones y enfermedades frecuentes. Calcula el "1 de N". Tapa los datos con marcadores ([RUT_1], [COMUNA_1]) y guarda la relación en memoria del navegador. **Nada de esto sale del computador.** |
| **Backend pequeño** (FastAPI u otro) | Servidor local para la demo | Guarda la clave de la API de Claude, que **nunca va dentro de la extensión**. Recibe solo el texto **ya tapado** |
| **Claude** (Messages API) | Llamada desde el backend | Pasada "auditor" en JSON: el contexto que las listas no ven y qué se puede deducir. Pasada de reescritura: la versión segura, conservando los marcadores |
| **Restauración** | En el navegador | Si corresponde, repone los datos reales en la respuesta |

- **Corrección respecto del plan inicial:** antes se proponía Presidio (Python) para la capa 1. Para que el mismo motor sirva en la extensión, las capas 1 y 2 van en JavaScript dentro del navegador. Son reglas y listas, así que no hace falta Presidio, y esto refuerza el argumento de que los datos no salen del equipo.
- No usar Files API ni Batch de Anthropic, que tienen retención propia.

### Qué construir el sábado

1. **Página web con chat simulado (prioridad):** caja de texto con semáforo, panel "qué revela", botón de versión segura y panel "Lo que se envía", que muestra que solo salen marcadores (también visible en la pestaña de red). No depende del diseño de ChatGPT, así que no se rompe en vivo.
2. **Extensión mínima sobre chatgpt.com (solo si sobra tiempo):** reutiliza el mismo motor JavaScript. Muestra el semáforo y el panel sobre la caja real de ChatGPT **sin interceptar el botón de enviar**, que es la parte frágil. Son unas 1 a 2 horas extra. En el pitch serían 20 segundos: *"y así se ve en el ChatGPT de verdad"*. Si no alcanza, se muestra como captura o video.

Además:

- Medición de cuántos datos detecta Velo sobre los **3 perfiles ficticios del kit** más documentos sintéticos generados al inicio del día.
- Límite de gasto fijado en la consola de Anthropic desde el principio.
- **No construir:** login, pagos ni gestión de consentimientos de empresas.

### Seguridad, ética y límites (el jurado los valora)

- Ninguna detección es perfecta: se muestra la métrica real ("detectamos X de Y") y cuándo falla.
- El indicador "1 de N" es una estimación con datos públicos agregados (INE).
- Claude sí ve el texto tapado. Según la documentación de Anthropic, la API comercial no entrena con esos datos ni los retiene por defecto. En producción, la capa 3 podría correr con un modelo local.
- Los falsos positivos molestan, así que el usuario decide siempre: Velo avisa, no bloquea.
- Las listas pueden tener sesgos, por ejemplo comunas o profesiones poco representadas.
- Toda la demo usa datos ficticios, como exige la regla del track.

### Cómo llega a las personas (una frase en el pitch, no el centro)

CESFAM, universidades y pymes con chatbot o WhatsApp de atención instalan Velo para que sus usuarios no entreguen datos de más. Eso aplica el principio de minimización de la ley que viene. Próximo paso: **Velo SDK**, que nace de la idea de devtool de Danilo. Si preguntan por precio: plan pyme CLP 7.990 por usuario al mes, plan institución desde CLP 29.990 al mes.

### Pieza complementaria para Martín (camino "Proponer")

Un **protocolo de una página** para que un CESFAM o una universidad use chatbots sin pedir datos de más: qué no preguntar, qué avisar al usuario y dónde va Velo. Suma impacto y ética sin quitarle tiempo a los desarrolladores.

---

## 6. Plan del sábado

| Hora | Desarrolladores | Martín |
|---|---|---|
| 08:30 | Llegar e instalar entorno | **Inscribir el track apenas abra la web** (respaldo: Cuidado de personas vulnerables) |
| 09:00–11:30 | Motor JavaScript capa 1 (RUT y datos directos); backend con la llamada a Claude de punta a punta; esqueleto de la página con chat simulado y semáforo | Validación: 10 conversaciones (mentores, organizadores, participantes) |
| 11:30–13:30 | Capa 2 (comunas, profesiones, enfermedades, "1 de N") y reescritura con Claude | Consolidar evidencia y escribir el protocolo de una página |
| 13:30–14:30 | Medición sobre los perfiles del kit y pulido visual; extensión mínima sobre chatgpt.com solo si todo lo anterior funciona | Diapositivas y guion, cronometrado |
| 14:30 | **Congelar el código** y grabar el video de respaldo de la demo | Ensayo 1 |
| 14:30–15:20 | Ensayos y entrega antes de las 15:20 | Entrega |

### Validación (preguntas, en orden, sin vender antes)

1. "¿Usas ChatGPT, Gemini o Claude? ¿Para qué fue la última vez?"
2. "¿Alguna vez le contaste algo personal o pegaste datos de otra persona (nombres, RUT, una enfermedad)?"
3. "¿Desde una cuenta personal o de tu trabajo?"
4. "¿Sabes desde cuándo rige la nueva ley de datos personales?"
5. "Si antes de enviar te avisara qué revela tu mensaje y te propusiera una versión segura, ¿lo usarías? ¿Qué te frenaría?"
6. "¿Quién debería ofrecértelo: tu trabajo, tu CESFAM, tu universidad o el propio chatbot?"

Para el pitch hay que llevar una cifra ("de 10 personas, 7…"), una cita anonimizada y, si se puede, un compromiso de alguien que quiera probarlo.

---

## 7. Pitch (3 minutos 30 segundos)

Ver el guion completo en la respuesta del chat y en la sección siguiente.

**[0:00 – Gancho]** "¿Le has contado a un chatbot algo que no le contarías a nadie? No eres el único: el 28% de los chilenos lo ha hecho. Hoy le preguntamos a [N] personas y [cita real anonimizada de la validación]."

**[0:20 – El problema real]** "Y no basta con no poner tu nombre ni tu RUT. Un estudio de 2024 mostró que GPT-4 adivina tu ubicación, tus ingresos o tu sexo con 85% de acierto, solo leyendo lo que escribes. Tu comuna, tu trabajo, una enfermedad… y la IA ya sabe quién eres. Y una vez que un dato entra a un modelo, no hay botón de borrar."

**[0:45 – La solución]** "Por eso creamos Velo: una capa que lee tu mensaje antes de que lo envíes, te dice qué revela y te propone una versión segura."

**[1:00 – Demo en vivo]** "Este es uno de los perfiles ficticios del kit. Escribe: 'Soy dentista en Tomé, tengo diabetes y no sé si pedir licencia'. No hay nombre ni RUT, y la mayoría de las herramientas lo dejaría pasar. Velo lo marca en rojo: con estos tres datos eres 1 de unas 12 personas. Claude explica qué se puede deducir y propone esta versión: 'Soy profesional de la salud en el Biobío y tengo una condición crónica'. Ahora eres 1 de 40.000. Mismo mensaje, misma ayuda, sin delatarte. Y aquí, en la pestaña de red, se ve lo único que sale del computador: marcadores, no datos."

**[2:15 – Cómo funciona y por qué es chileno]** "Tres capas: reglas locales para RUT, nombres y teléfonos; una estimación de riesgo con las 346 comunas de Chile y datos del INE; y Claude para el contexto que las reglas no ven. Ninguna herramienta que encontramos reconoce un RUT ni estima el riesgo con datos chilenos."

**[2:40 – Límites, con honestidad]** "Velo no es perfecto: en nuestras pruebas detectó [X de Y] datos, el '1 de N' es una estimación y Claude ve el texto ya tapado, bajo una política sin entrenamiento ni retención. Por eso Velo avisa, no bloquea: la decisión siempre es tuya."

**[3:00 – Impacto y cierre]** "La ley de datos llega en octubre de 2027. Las personas necesitan protegerse hoy. Velo puede instalarse en el chatbot de un CESFAM, de una universidad o de una pyme, y dejamos un protocolo para que esas instituciones dejen de pedir datos de más. Velo: IA segura para las personas, antes de que aprieten enviar."

### Preguntas probables del jurado

| Pregunta | Respuesta corta |
|---|---|
| La pregunta oficial del track | Ver la sección 5, "La respuesta literal a la pregunta del jurado". |
| "¿Anthropic ve los datos?" | "No ve los identificadores, porque los tapamos antes. El texto tapado va por la API comercial, que por política no entrena ni retiene por defecto. En producción se puede usar un modelo local." |
| "¿Y si falla la detección?" | "Mostramos cuánto detecta y cuándo falla. Por eso hay una segunda revisión con Claude y la decisión final es del usuario." |
| "¿De dónde sale el '1 de 12'?" | "De la población de cada comuna (INE) combinada con la frecuencia aproximada de la profesión y la condición. Es una estimación para que el riesgo se entienda, no un cálculo exacto." |
| "¿En qué se diferencian de otros equipos o de Ocultia?" | "Reconocemos el RUT y el contexto chileno, estimamos el riesgo de reidentificación y reescribimos el mensaje, no solo lo tapamos." |
| "¿Quién lo usaría?" | "Cualquier persona que use chatbots. Llega a ellas a través de CESFAM, universidades y pymes con chatbot." |

### Errores que hay que evitar

- Decir que la ley ya rige, citar las "72 horas" o usar el mito de que "el 60% de las pymes cierra tras un ataque".
- Usar datos reales en la demo, ni propios ni ajenos.
- Enviar datos personales a Claude en la propia demo, aunque sea al depurar.
- Prometer detección perfecta.
- No tener el video de respaldo.
- Pasarse del tiempo.

---

## 8. Verificar antes del pitch

- [ ] La duración del pitch y cuándo se presenta (preguntar a las 08:30).
- [ ] El estudio del 85%: confirmar que es Staab y otros (2024) y conseguir el enlace.
- [ ] El dato de Cadem (28%): conseguir la fuente original.
- [ ] Qué traen exactamente los 3 perfiles ficticios del kit.
- [ ] El valor de la UTM en sii.cl, si se mencionan montos de multas.
- [ ] Que datOK, iDataSeguro y Helper sigan diciendo que la ley rige desde diciembre, antes de mencionarlo (mejor sin nombrar a nadie).
- [ ] Si Presidio trae un reconocedor de RUT. Si no, es un diferenciador.

---

## 9. Archivos de la sesión

- Informe original: `reports/Hackaconce privacidad pymes.md`. Su enfoque era B2B y en estudios contables, anterior a las reglas del Discord.
- Todas las fuentes (71 del informe y ~250 de las notas): `reports/Fuentes Hackaconce privacidad pymes.md`.
- Notas de investigación: `research_notes/Hackaconce privacidad pymes/` (ley, problemas de las pymes, startups de cumplimiento, IA privada y hackatones).
- Transcripción de los videos del Discord: `hackaconce_videos/transcripciones.txt`.
- Documento compartible con el equipo: [Hackaconce: privacidad y datos en pymes](https://claude.ai/artifact/TKG1Wo4Thrw6ZxMPV8HHvM). Aún no tiene el reenfoque de este archivo.
