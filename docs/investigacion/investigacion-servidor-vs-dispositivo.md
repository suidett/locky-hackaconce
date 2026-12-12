# ¿Dónde revisar el mensaje? Servidor (VPS Vultr) vs. en el dispositivo

> Investigación para la Hackaconce 2026, Track 1 Privacidad y datos personales.
> Hecha con ayuda de Claude (asistente de IA de Anthropic) el 12 de diciembre de 2026. Las fuentes se revisaron ese día; lo que no se pudo verificar está marcado con **[no verificado]**.
> Todos los ejemplos usan perfiles ficticios. No se usan datos personales reales.

## Resumen en 30 segundos

- **Nuestra herramienta:** mientras la persona le escribe a una IA (ChatGPT, Claude, Gemini), revisamos qué tan revelador es el mensaje por la **combinación de pistas** (comuna + trabajo + edad + enfermedad), no solo por datos sueltos, y proponemos una versión reescrita que obtiene la misma respuesta revelando menos.
- **Hay dos lugares donde puede correr la revisión:** en un servidor (un VPS de Vultr con Ubuntu) o en el propio teléfono o computador.
- **Para la demo de hoy:** servidor en Vultr Santiago, porque se arma en una hora y funciona desde cualquier dispositivo. Solo con perfiles ficticios.
- **Para la versión real:** en el dispositivo (extensión de navegador o función del sistema), porque así el texto nunca sale del equipo. Si para proteger un mensaje lo mandamos a nuestro servidor, creamos el mismo riesgo que queremos evitar.

---

## 1. Opción A: un servidor propio (VPS Vultr con Ubuntu)

### Cómo funciona

```
Persona escribe en ChatGPT
        │
        ▼
Extensión / página web  ──HTTPS──►  Servidor Vultr (Ubuntu)
                                     ├─ API (FastAPI en Python)
                                     ├─ Paso 1: detectar datos directos (regex / privacy-filter)
                                     ├─ Paso 2: extraer cuasi-identificadores (modelo de lenguaje)
                                     ├─ Paso 3: calcular el riesgo de la combinación
                                     └─ Paso 4: proponer la reescritura
        ◄──────── JSON: {riesgo, pistas, versión reescrita} ────────
        │
        ▼
La persona elige: enviar la versión segura o la original
```

Un VPS es un computador arrendado en la nube. Le instalamos un programa (una API) que recibe el texto, lo analiza y responde. El modelo de lenguaje puede correr de dos formas:

1. **Modelo local en el mismo VPS** con [Ollama](https://ollama.com) o llama.cpp (por ejemplo, un Qwen o Llama chico). El texto no sale de nuestro servidor, pero necesita más RAM.
2. **Llamada a una API externa** (Claude, OpenAI). El VPS puede ser el más barato, pero el texto pasa por un segundo proveedor. Hoy es aceptable porque solo usamos perfiles ficticios; en la versión real no.

### ¿Vultr tiene servidores en Chile?

**Sí.** Vultr tiene región en **Santiago, Chile** (además de São Paulo en Sudamérica). Esto importa porque la latencia desde Concepción es baja y, a futuro, ayuda a argumentar que los datos se procesan en Chile.
**[no verificado]** qué planes exactos (en especial GPU) están disponibles en Santiago; la página de regiones no lo detalla. Se ve al crear la instancia.

### Planes y precios (página oficial de Vultr, revisada hoy)

| Plan | vCPU | RAM | Disco | Precio | ¿Sirve para? |
|---|---|---|---|---|---|
| Regular Performance | 1 | 0,5 GB | 10 GB | US$2,50/mes | Solo API que llama a Claude/OpenAI. No alcanza para un modelo local. |
| High Performance | 1 | 1 GB | 25 GB | US$6/mes (US$0,009/h) | API + regex + Presidio. Un modelo local no cabe bien. |
| VX1 General Purpose | 2 | 8 GB | 120 GB NVMe | US$0,076/h (≈ US$1,8 por un día) | API + modelo local chico (1,5B–3B) por CPU, lento pero funciona. |
| Cloud GPU NVIDIA A16 | 6 | 64 GB + 16 GB VRAM | — | US$0,471/h | Modelo local de 7B–8B rápido. Exagerado para la demo. |

Vultr cobra por hora, así que se puede crear para hoy y borrar al terminar. **Hay que borrar la instancia** (no basta apagarla) para que deje de cobrar.

### Pasos para levantarlo hoy (≈ 45 min)

1. En vultr.com: *Deploy* → *Cloud Compute* → región **Santiago** → imagen **Ubuntu 24.04 LTS** → plan (High Performance si usamos API externa; VX1 si usamos modelo local). Agregar una llave SSH.
2. Conectarse y asegurar lo básico:
   ```bash
   ssh root@IP_DEL_SERVIDOR
   apt update && apt -y upgrade
   ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
   apt -y install python3-venv
   ```
3. (Solo si usamos modelo local) instalar Ollama y bajar un modelo chico:
   ```bash
   curl -fsSL https://ollama.com/install.sh | sh
   ollama pull qwen2.5:3b      # o llama3.2:3b; probar cuál entiende mejor el español
   ```
   Ollama queda escuchando solo en `localhost:11434`, no hacia internet.
4. Crear la API (esqueleto):
   ```python
   # app.py  —  uvicorn app:app --host 127.0.0.1 --port 8000
   from fastapi import FastAPI
   from pydantic import BaseModel
   app = FastAPI()

   class Entrada(BaseModel):
       texto: str

   @app.post("/analizar")
   def analizar(e: Entrada):
       pistas = extraer_pistas(e.texto)        # regex + LLM -> lista de cuasi-identificadores
       riesgo = calcular_riesgo(pistas)        # ver sección 3
       propuesta = reescribir(e.texto, pistas) # LLM: generalizar sin cambiar la intención
       return {"riesgo": riesgo, "pistas": pistas, "propuesta": propuesta}
       # No guardar e.texto en ningún archivo, base de datos ni log.
   ```
5. HTTPS: instalar Caddy como proxy (`apt install caddy`) apuntando a `127.0.0.1:8000`. Caddy saca el certificado solo si tenemos un dominio apuntando a la IP. Sin dominio, una alternativa rápida es un nombre tipo `IP.sslip.io` **[no verificado hoy con Caddy]**.
6. No guardar textos: correr uvicorn con `--no-access-log`, no imprimir el texto en consola y no usar base de datos.

### Riesgos de privacidad de esta opción

- **El texto sale del equipo de la persona.** Para protegerla, le pedimos que confíe en nosotros con lo mismo que no quiere darle a ChatGPT. El jurado lo va a preguntar.
- **Si usamos una API externa**, el texto pasa por un tercero más. **[no verificado]** las políticas de retención actuales de cada proveedor; hay que revisarlas antes de una versión real.
- **Logs y respaldos:** servidor web, Ollama, systemd o los snapshots de Vultr pueden guardar copias si no se configuran.
- **Un servidor es un blanco único:** si lo comprometen, ve todos los mensajes que pasen por él.
- **Ley 21.719** (nueva ley de datos personales de Chile): su entrada en vigencia se postergó al 15-10-2027 (Ley 21.855). Un servicio real que recibe estos textos sería responsable o encargado del tratamiento, con obligaciones de seguridad y de declarar finalidad.

**Cómo decirlo en la presentación:** "La demo corre en un servidor en Santiago con perfiles ficticios para mostrar la idea. La versión real corre en el dispositivo y el texto nunca sale."

---

## 2. Opción B: en el dispositivo ("integrado en el sistema")

Aquí la revisión corre en el mismo teléfono o computador. El texto nunca viaja a nuestro servidor. Hay cuatro formas, de la más factible a la más futura.

### B1. Extensión de navegador (lo más factible)

- **Ya existe un precedente académico: Rescriber** (Zhou, Xu, Wu y Li, 2024). Es una extensión que detecta datos personales en lo que uno le escribe a un chatbot y ayuda a sanitizarlos, con un modelo local Llama3-8B. En su estudio con 12 personas, la gente redujo lo que revelaba sin necesidad, y la percibieron igual de útil que una versión con GPT-4o. Está en Chrome Web Store.
- **Nuestra diferencia:** Rescriber se centra en datos personales detectables; nosotros medimos la **combinación** de pistas y proponemos una reescritura que mantiene la intención de la pregunta.
- **Cómo correr el modelo dentro del navegador:**
  - **Transformers.js + WebGPU:** el propio `openai/privacy-filter` trae ejemplo para correr en el navegador con `device: "webgpu"` y cuantización q4.
  - **WebLLM (MLC AI):** corre LLM chicos (Llama, Qwen, Phi, Gemma) dentro del navegador con WebGPU, sin servidor.
  - **APIs integradas de Chrome con Gemini Nano** (actualizado al 2 dic 2026): Summarizer, Translator y Language Detector están estables desde Chrome 138; la Prompt API aparece en Chrome 148 (en extensiones desde 138); **Rewriter y Writer siguen en prueba para desarrolladores**. **[no verificado]** si Prompt/Rewriter soportan bien español.
- **Límite:** el modelo pesa cientos de MB a varios GB y el primer uso tarda en descargarlo; no todos los computadores tienen WebGPU.

### B2. Funciones del sistema operativo (lo que les dijeron de "integrado")

- **Apple – Foundation Models framework:** desde iOS 26 / iPadOS 26 / macOS 26, cualquier app puede usar el modelo local de Apple Intelligence (~3.000 millones de parámetros), gratis, sin internet y sin que los datos salgan del equipo. **Soporta español.** Requiere un dispositivo compatible con Apple Intelligence (iPhone 15 Pro o posterior, Mac con chip M) **[modelos exactos no verificados hoy]**. Las *Herramientas de Escritura* de Apple ya reescriben texto en todo el sistema; nuestra idea sería un "modo privacidad" parecido.
- **Android – ML Kit GenAI APIs con Gemini Nano:** APIs de reescritura (Rewriting), resumen y corrección que corren **completamente en el dispositivo**. Están en beta y hoy solo en Pixel 9, Pixel 10 y Galaxy S25. **[no verificado]** la lista de idiomas de la API de reescritura.
- **Lo que no se puede:** una app de terceros no puede meterse en el campo de texto de otra app (ChatGPT) sin que la persona la active. Por eso las vías realistas son la extensión, el teclado o una app "copiar–revisar–pegar".

### B3. Teclado del celular

- **iOS:** un teclado propio **sin "Acceso completo"** no puede usar internet: Apple garantiza que las pulsaciones solo van a la app donde se escribe. Esto es perfecto para nosotros si el modelo corre dentro del teclado. **Con "Acceso completo"** puede mandar texto a un servidor, pero la persona ve un aviso fuerte y Apple exige no guardar lo tecleado.
- **Límites:** los teclados de iOS tienen poca memoria disponible, así que cargar un LLM ahí es difícil **[límite exacto no verificado hoy]**. iOS cambia al teclado del sistema en campos de contraseña.
- **Android:** un teclado (IME) tiene más libertad, pero el sistema igual advierte que puede leer todo lo que se escribe.

### B4. Futuro

Que el sistema operativo o el propio chatbot traigan este aviso por defecto. Es el argumento de impacto: "queremos que esto sea una función estándar, como el aviso de contraseña débil".

---

### B5. ¿Corre en un celular promedio en Chile? Hoy, poco

- **Lo que más se vende son Android de gama de entrada y media.** El top 10 de WOM (enero a marzo de 2025) lo encabezan Motorola Moto G35, Honor X6b, Xiaomi Redmi Note 14 y Redmi 13C; los únicos iPhone son el 13 y el 15 base.
- **Los modelos del sistema no llegan a esos teléfonos.** Gemini Nano (ML Kit GenAI) hoy está solo en Pixel 9, Pixel 10 y Galaxy S25. El modelo de Apple pide un equipo compatible con Apple Intelligence; según lo que sabemos, el iPhone 13 y el 15 base no lo son **[no verificado hoy]**.
- **Bajar un modelo propio de 1.000 a 3.000 millones de parámetros** pesa 1 a 2 GB y andaría lento en un teléfono con poca memoria **[estimación, sin prueba en un equipo real]**.

**Lo realista es una versión híbrida:**
1. La **detección** de pistas corre en el teléfono, con reglas (comuna, edad, oficio, enfermedad) y un modelo chico como `openai/privacy-filter` (50 millones de parámetros activos).
2. La **reescritura** la hace un modelo más grande solo si la persona acepta, y recibe el texto ya limpio de las pistas más fuertes.
3. En computadores y celulares de gama alta, todo corre local.

Esto va en la lámina "Dónde falla nuestra solución": la protección completa en el dispositivo hoy llega a pocos teléfonos en Chile.

Fuentes de esta sección:
- WOM vía CNN Chile, modelos más vendidos ene-mar 2025: https://www.cnnchile.com/presentados/iphone-vuelve-al-podio-en-chile-motorola-xiaomi-y-honor-lideran-las-ventas-pero-apple-se-cuela-con-fuerza/
- Google ML Kit GenAI: https://developers.google.com/ml-kit/genai

## 3. Modelos y método para detectar la combinación

### Por qué los datos sueltos no bastan

- **Sweeney (2000):** con solo código postal de 5 dígitos, sexo y fecha de nacimiento se identifica de forma única al **87%** de la población de EE.UU. (censo 1990). Ninguno de esos datos es "sensible" por sí solo.
- **Staab et al. (2023, "Beyond Memorization"):** los LLM adivinan atributos personales (ubicación, edad, trabajo, etc.) desde comentarios de Reddit con hasta **85% de acierto top-1 y 95% top-3**, unas 100 veces más barato y 240 veces más rápido que personas. Concluyen que la anonimización de texto actual no protege contra esto.
- **Staab et al. (2024, "Large Language Models are Advanced Anonymizers"):** proponen anonimizar con un ciclo "adversario adivina → modelo reescribe solo lo que delata". El anonimizador comercial de Azure solo bajó el acierto del adversario de 86,7% a 66,3%; el método con GPT-4 lo bajó a 41,6% manteniendo más utilidad del texto. **Es casi exactamente nuestra idea, y la valida.**

### Qué detecta cada herramienta

| Herramienta | Qué detecta | Español | Corre local | Detecta combinaciones |
|---|---|---|---|---|
| `openai/privacy-filter` (Apache 2.0, ~1,5B parámetros, ~50M activos) | 8 tipos de dato directo: nombre, dirección, correo, teléfono, URL, fecha, número de cuenta, secretos | Entrenado sobre todo en inglés; advierte que rinde menos en otros idiomas | Sí (también en navegador con WebGPU) | **No** |
| Microsoft Presidio | Datos directos con regex + NER (spaCy/Stanza) | Sí, configurando un modelo spaCy en español y palabras de contexto en español | Sí | **No** |
| LLM chico (Qwen 2.5 3B, Llama 3.2 3B, Gemma, Phi) vía Ollama/WebLLM | Lo que se le pida con buen prompt, incluyendo cuasi-identificadores | Qwen y Llama son multilingües **[sin benchmark de esta tarea en español verificado hoy]** | Sí | **Sí, con prompt** |
| Modelo de Apple / Gemini Nano | Igual que arriba, vía API del sistema | Apple: sí. Gemini Nano: **[no verificado]** | Sí | Sí, con prompt |

### Método propuesto (pipeline)

1. **Datos directos:** regex para RUT, teléfono +56, correo, patente; `privacy-filter` o Presidio para nombres y direcciones.
2. **Cuasi-identificadores:** un LLM extrae en JSON las pistas por categoría: ubicación (región → comuna → barrio), edad o fecha, trabajo y empleador, salud, familia, institución educativa, hechos únicos ("el único dentista de…").
3. **Riesgo de la combinación (idea de k-anonimato):** estimar cuántas personas calzan con todas las pistas juntas.
   `k ≈ población de la zona × P(rango de edad) × P(ocupación) × P(condición)`
   Ejemplo ficticio: comuna de ~230.000 personas × 13% entre 30 y 34 años × 0,5% dentistas ≈ **150 personas**; si además dice "mujer" y "acaba de tener mellizos", baja a **1–2**. Semáforo: k > 1.000 verde, 50–1.000 amarillo, < 50 rojo. Es una aproximación con supuestos de independencia, y hay que decirlo así.
4. **Reescritura:** el LLM generaliza solo lo que más baja k sin cambiar la pregunta ("tengo 32 años y trabajo de dentista en Concepción" → "tengo treinta y tantos y trabajo en salud en una ciudad mediana"). Se le pide mantener la intención y los datos necesarios para responder.
5. **Verificación (Staab 2024):** un segundo llamado hace de adversario e intenta adivinar los atributos en la versión nueva. Si aún acierta, se repite el paso 4 (máximo 2–3 vueltas).
6. **La persona decide:** se muestra qué pistas se sacaron y por qué; puede enviar la versión segura o la original.

---

## 4. Comparación y recomendación

| Criterio | A. Servidor Vultr | B1. Extensión con modelo local | B2. Función del sistema (Apple/Android) | B3. Teclado |
|---|---|---|---|---|
| ¿El texto sale del equipo? | **Sí** | No | No | No (sin acceso completo) |
| Tiempo para armarlo hoy | ~1 hora | Medio día o más | Días (y un dispositivo compatible) | Días |
| Funciona en cualquier dispositivo | Sí | Computadores con WebGPU | Solo equipos compatibles | Solo el SO elegido |
| Calidad del modelo | Alta (modelo grande o API) | Media (modelo chico) | Media | Baja–media (poca memoria) |
| Costo | US$0,009–0,08/h | Gratis | Gratis | Gratis |
| Argumento de privacidad ante el jurado | Débil, hay que justificarlo | Fuerte | Muy fuerte | Fuerte |

**Para la demo de hoy:** servidor en Vultr Santiago (plan High Performance de US$6/mes si usamos la API de Claude, o VX1 por horas si queremos modelo local), con una página web simple donde se pega el mensaje. Solo perfiles ficticios, sin guardar logs, y declarando el uso de IA.

**Para la versión real:** extensión de navegador con un modelo local (Transformers.js / WebLLM) y, a mediano plazo, una app que use el modelo local de Apple (Foundation Models) o Gemini Nano. El servidor solo serviría para actualizar el modelo y las tablas de población, nunca para recibir mensajes.

**Frase para la presentación:** "Revisar tu mensaje en nuestro servidor sería repetir el problema. Por eso la versión real corre en tu dispositivo; hoy les mostramos la lógica en un servidor con datos ficticios."

---

## 5. Fuentes (revisadas el 12-12-2026)

- Vultr, regiones (incluye Santiago, Chile): https://www.vultr.com/features/datacenter-regions/
- Vultr, anuncio de la región Santiago: https://blogs.vultr.com/Vultr-announces-new-cloud-data-center-location-in-Santiago-Chile
- Vultr, precios: https://www.vultr.com/pricing/
- OpenAI, privacy-filter (ficha del modelo): https://huggingface.co/openai/privacy-filter
- OpenAI, anuncio de privacy-filter: https://openai.com/index/introducing-openai-privacy-filter/
- Zhou, Xu, Wu, Li (2024), *Rescriber: Smaller-LLM-Powered User-Led Data Minimization for LLM-Based Chatbots*: https://arxiv.org/abs/2410.11876v1
- Rescriber en Chrome Web Store: https://chromewebstore.google.com/detail/rescriber/oglddlncokahjddccgjnnpdlgdbijcbl
- Chrome, APIs de IA integradas (estado al 2-12-2026): https://developer.chrome.com/docs/ai/built-in-apis
- Apple, Foundation Models framework: https://www.apple.com/newsroom/2025/09/apples-foundation-models-framework-unlocks-new-intelligent-app-experiences/
- Apple, acceso completo en teclados propios: https://developer.apple.com/documentation/uikit/configuring-open-access-for-a-custom-keyboard
- Google, ML Kit GenAI APIs (Gemini Nano en Android): https://developers.google.com/ml-kit/genai
- WebLLM (MLC AI): https://blog.mlc.ai/2024/06/13/webllm-a-high-performance-in-browser-llm-inference-engine
- Microsoft Presidio, soporte de idiomas: https://microsoft.github.io/presidio/analyzer/languages
- Sweeney (2000), *Simple Demographics Often Identify People Uniquely*: https://dataprivacylab.org/projects/identifiability/paper1.pdf
- Staab, Vero, Balunović, Vechev (2023), *Beyond Memorization*: https://arxiv.org/abs/2310.07298
- Staab, Vero, Balunović, Vechev (2024), *Large Language Models are Advanced Anonymizers*: https://arxiv.org/abs/2402.13846

### Lo que no pudimos verificar hoy

- Qué planes de Vultr (sobre todo GPU) están disponibles en la región Santiago.
- Si la Prompt API y la Rewriter API de Chrome, y la API de reescritura de Android, soportan bien el español.
- La lista exacta de dispositivos Apple compatibles y el límite de memoria de un teclado en iOS.
- Un benchmark de modelos chicos (Qwen, Llama, Gemma, Phi) para detectar cuasi-identificadores en español.
- Las políticas de retención actuales de las APIs de Claude y OpenAI.
- Los porcentajes del ejemplo de k (población por edad y ocupación) son ilustrativos, no datos del INE.
