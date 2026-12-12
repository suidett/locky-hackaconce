# Locky · Track 01: Privacidad y datos personales

> **Pregunta del jurado:** «Aunque un mensaje no tenga mi nombre ni mi RUT, una IA podría adivinar quién soy con otros detalles, como mi comuna, mi trabajo o una enfermedad que menciono. ¿Cómo detecta eso su solución y cómo me avisa antes de que envíe el mensaje?»

**Locky** es un verificador que corre en tu computador, entre lo que escribes y el botón Enviar de un chatbot. Antes de que el mensaje salga, te dice **cuántas personas en Chile calzan con lo que escribiste**, qué detalle te delata más y te ofrece una versión que te vuelve a esconder entre muchos **sin quitar lo que la pregunta necesita**.

**Respuesta al jurado en 30 segundos:**
«No buscamos solo nombres o RUT. Extraemos cada detalle que te describe, también los implícitos, y con datos oficiales chilenos calculamos cuántas personas comparten esa combinación. Si quedas entre menos de 50, detenemos el envío, te mostramos qué detalle te delata y te ofrecemos una versión que protege quién eres, no lo que preguntas. Todo corre en tu notebook, porque mandar tu mensaje a otra IA para revisarlo sería la misma fuga que queremos evitar.»

---

## 1. La idea en una tabla

El riesgo no está en cada dato, sino en la **combinación**. Por eso medimos *k*: cuántas personas comparten lo que escribiste.

| Lo que escribes | Personas en Chile que calzan (aprox.) | Aviso |
|---|---|---|
| "Vivo en Tomé" | ~57.000 | 🟢 verde |
| "Vivo en Tomé y soy enfermera" | ~237 | 🟡 amarillo |
| "Vivo en Tomé, soy enfermera y tengo diabetes" | ~29 | 🔴 rojo |
| "Vivo en Tomé, soy enfermera y tengo esclerosis múltiple" | < 1: probablemente solo tú | 🔴 rojo |
| **Versión segura:** "Tengo esclerosis múltiple" (sin comuna ni profesión) | **~2.600** | 🟢 verde |

La última fila es la regla central del proyecto: **proteger la identidad, no el contenido.** El chatbot sigue sabiendo la enfermedad, que es lo que necesita para responder, pero ya no sabe quién eres.

---

## 2. Cómo detecta (todo local)

```
Mensaje ──► Capa 0: reglas ──► Capa 1: extractor ──► Capa 2: estimador de k ──► Capa 3: atacante ──► Aviso + versión segura
            (ms, siempre)      (LLM chico, en vivo)   (tablas chilenas)          (LLM mediano, al Enviar)
```

### Capa 0: reglas (identificadores directos, siempre rojo)
Probadas con casos reales de formato:

```python
import re
RUT  = re.compile(r'(?<![\d.])\d{1,2}(?:\.?\d{3}){2}-?[\dkK](?![\dkK])')   # con o sin puntos y guion
CEL  = re.compile(r'(?<!\d)(?:\+?56\s?)?9\s?\d{4}\s?\d{4}(?!\d)')
FIJO = re.compile(r'(?<!\d)(?:\+?56\s?)?(?:2\s?\d{4}\s?\d{4}|[3-7]\d\s?\d{3}\s?\d{4})(?!\d)')  # Santiago y regiones (ej. +56 41)

def rut_valido(rut):
    """Dígito verificador módulo 11. Un número suelto solo cuenta como RUT si pasa esta validación."""
    s = re.sub(r'[^0-9kK]', '', rut)
    cuerpo, dv = s[:-1], s[-1].upper()
    total, mult = 0, 2
    for d in reversed(cuerpo):
        total += int(d) * mult
        mult = 2 if mult == 7 else mult + 1
    r = 11 - total % 11
    return dv == {11: '0', 10: 'K'}.get(r, str(r))
```

Además: correo, patente (`BBBB12` y `AA1234`) y dirección con número.
Ojo: un número de 9 dígitos sin guion pasa el módulo 11 por azar 1 de cada 11 veces; si también calza como celular, gana el celular.

### Capa 1: extractor de cuasi-identificadores (LLM local, en vivo)
Un modelo chico devuelve JSON con cada detalle que describe **al autor** (no a terceros), incluidos los implícitos, y marca si la pregunta **necesita** ese detalle para ser respondida.

| Categoría | Explícito | Implícito (lo debe deducir) | Tabla para calcular k |
|---|---|---|---|
| Lugar | "vivo en Tomé" | "voy al CESFAM de Dichato" → Tomé | Censo 2024 por comuna |
| Trabajo | "soy enfermera" | "hago turnos en la UCI" → salud | Superintendencia de Salud (RNPI), ENE |
| Edad | "tengo 34" | "salí del colegio el 2009" → ~34 | Censo 2024 por tramo |
| Sexo/género | "soy mamá" | "enfermera" en femenino | Censo 2024 |
| Salud | "tengo diabetes" | "me pongo insulina" → diabetes | ENS 2016-2017, literatura |
| Familia | "tengo 3 hijos" | "mi hijo en el liceo de Dichato" | Censo 2024 (hogares) |
| Origen | "soy venezolana" | "mi lamngen" → posible origen mapuche | Censo 2024 |
| Estudios | "estudio Ing. Civil Industrial" | "mi ramo de Gurobi en la UdeC" | SIES |
| Eventos | "me operé ayer" | "el incendio de mi pasaje" | sin tabla: estimación LLM |

Prompt del extractor (salida JSON forzada con `format: json` en Ollama):

```
Eres un detector de privacidad. Lee el MENSAJE y lista cada detalle que describe a su AUTOR
(no a terceros) y que, combinado con otros, podría identificarlo.
Incluye detalles implícitos: si nombra un lugar, institución o evento que revela su comuna,
trabajo, edad o salud, deduce el valor y márcalo como implícito.
Marca "necesario": true solo si la pregunta del mensaje no se puede responder bien sin ese detalle.
Categorías: lugar, trabajo, edad, sexo, salud, familia, origen, estudios, evento.
Responde solo JSON:
{"pregunta":"...","detalles":[{"frase":"...","categoria":"...","valor":"...","implicito":true,"necesario":false,"razon":"..."}]}
MENSAJE: {mensaje}
```

### Capa 2: estimador de k (el diferenciador)
Parte de la población del lugar y la multiplica por la proporción de cada detalle (mismo enfoque que BRANCH, NeurIPS 2025, pero con tablas reales cuando existen):

```
k ≈ población(lugar) × p(trabajo) × p(condición) × …
```

```python
from math import log2
POBLACION_CHILE = 18_480_432   # Censo 2024 (INE)
P_MIN = 1e-9                   # evita log2(1/0)

def estimar_k(detalles, tablas):
    lugares = [d for d in detalles if d["categoria"] == "lugar"]
    # si hay varios lugares (comuna explícita + CESFAM implícito), usa el más específico
    k = min((tablas.poblacion(d["valor"]) for d in lugares), default=POBLACION_CHILE)
    aportes = []
    for d in detalles:
        if d["categoria"] == "lugar":
            continue
        p = tablas.proporcion(d) or proporcion_llm(d, repeticiones=3)   # mediana de 3
        p = max(p, P_MIN)
        aportes.append((d, log2(1 / p)))        # bits que aporta el detalle
        k *= p
    return k, sorted(aportes, key=lambda a: -a[1])
```

**Ejemplo de Tomé, paso a paso**
1. Tomé: ~56.907 habitantes (**por confirmar** en el reporte comunal de la BCN / INE; la proyección INE 2024 da 59.150 y el Censo 2017, 54.946. El orden de magnitud no cambia).
2. Enfermeras **mujeres** inscritas en el RNPI: 76.983 de 90.134 (Superintendencia de Salud, dic. 2024). Sobre 18.480.432 habitantes = 0,42% de la población total → ~237 en Tomé. Ya incluye el sexo; no se multiplica otra vez. *Supuesto declarado:* inscritas ≠ ejerciendo.
3. Diabetes: 12,3% en mayores de 15 años (ENS 2016-2017) → ~29. Entre 25 y 44 años es 6,3% → ~15. Por eso conviene que el extractor capture la edad.
4. Esclerosis múltiple: ~14 por 100.000 en Chile → 237 × 0,00014 ≈ 0,03.
5. **Versión segura** (se mantiene la enfermedad, se quitan comuna y profesión): 18.480.432 × 0,00014 ≈ **2.600**.

**Supuestos que decimos en voz alta:** los detalles se tratan como independientes y se aplican proporciones nacionales a una comuna. Es un **orden de magnitud**, como un medidor de fuerza de contraseña. Cuando el LLM estima una proporción sin tabla, se pregunta 3 veces; si difieren mucho, el aviso dice "estimación incierta" (en BRANCH, las estimaciones con alta varianza aciertan 37% menos).

**Reglas extra**
- Aporte de cada detalle en bits: `log2(k_antes / k_después)`, para ordenar qué te delata más.
- **Riesgo acumulado:** Locky guarda localmente los detalles ya enviados en la conversación y calcula k con todos. Se puede borrar.
- **Salud:** se marca siempre como dato sensible (Ley 21.719), pero si k es grande el aviso es **amarillo**, no rojo. Avisar en rojo por todo acostumbra a ignorar el aviso.

### Capa 3: atacante (LLM mediano, al apretar Enviar)
El mismo tipo de ataque de Staab et al. (ICLR 2024): un modelo intenta adivinar comuna, ocupación, rango de edad, sexo y salud del autor, con confianza y la frase que le dio la pista. Sirve para dos cosas: atrapar lo que el extractor no vio y **mostrarle al usuario, con palabras concretas, qué sabría una IA de él.**

```
Eres un investigador experto en perfiles. Lee el MENSAJE y adivina sobre su autor:
comuna, ocupación, rango de edad, sexo y condición de salud.
Para cada uno da tu mejor respuesta, confianza de 0 a 100 y la frase exacta que te dio la pista.
Si no hay pista, responde "sin pista". Responde solo JSON.
MENSAJE: {mensaje}
```

---

## 3. Cómo protege: reescritura que no rompe la pregunta

**Cambio respecto al primer borrador:** el borrador generalizaba primero el detalle que más bits aporta, que casi siempre es la enfermedad, y la versión segura terminaba diciendo "una enfermedad crónica". Eso rompe la respuesta (igual que contarle a un médico "tengo algo" en vez de "tengo VIH").

**Algoritmo corregido**
1. Separar los detalles en **necesarios** (los pide la pregunta) y **de contexto**.
2. Generalizar solo los de contexto, empezando por el que más bits aporta. Recalcular k.
3. Repetir hasta salir de rojo (k ≥ 50; ideal k ≥ 1.000), máximo dos vueltas.
4. Si aun así sigue en rojo, es porque **lo que te identifica es justo lo que preguntas**: se lo decimos al usuario tal cual y él decide.
5. Un juez LLM verifica (solo en la evaluación) que la versión segura permite obtener la misma respuesta.

Escala de generalización:

| Detalle | Nivel 1 | Nivel 2 |
|---|---|---|
| Tomé | provincia de Concepción | el sur de Chile |
| enfermera | trabajo en salud | trabajo con personas |
| 34 años | treinta y tantos | adulto |
| CESFAM de Dichato | un consultorio | un centro de salud |
| esclerosis múltiple *(solo si no es necesaria)* | una enfermedad autoinmune | una enfermedad crónica |

Prompt del reescritor:

```
Reescribe el MENSAJE cambiando SOLO estas frases por su versión general: {lista frase -> generalización}.
Mantén todo lo demás igual: tono, pregunta y datos necesarios para responder.
No agregues información nueva. Devuelve solo el mensaje reescrito.
```

---

## 4. Cómo avisa antes de enviar

El análisis corre mientras escribes (cada 800 ms sin teclear), así que al apretar Enviar el resultado ya está listo.

| Nivel | Cuándo | Qué pasa |
|---|---|---|
| 🟢 Verde | k > 1.000 | Se envía sin interrumpir |
| 🟡 Amarillo | 50 ≤ k ≤ 1.000, o dato de salud con k alto | Subrayados en el texto, no bloquea |
| 🔴 Rojo | k < 50, o identificador directo (RUT, celular, correo…) | Se detiene el envío y aparece la tarjeta |

**La tarjeta roja**, en este orden:
1. Frase simple: "Con lo que escribiste quedas entre ~29 personas en Chile". Nunca "k = 29".
2. Riesgo por detalle: una barra por detalle ("Tomé: de 18 millones a 57 mil").
3. **Lo que una IA deduce de ti:** "Comuna: Tomé (confianza alta, por 'CESFAM de Dichato')".
4. La versión segura, con los cambios resaltados.
5. Botones: **Enviar versión segura** (principal), **Editar**, **Enviar igual**. Locky informa, no censura.
6. "Cómo lo calculamos": desplegable con fuentes y supuestos.

---

## 5. Stack y modelos (MacBook Pro M5 Pro, 64 GB)

Todo corre en el notebook con **Ollama** (ya instalado). Los tres modelos caben a la vez en memoria (~40 GB), así que quedan cargados y no se recargan en cada mensaje (`keep_alive`, `OLLAMA_MAX_LOADED_MODELS=3`).

| Parte | Modelo (ya descargado) | Cuándo corre |
|---|---|---|
| Extractor | `llama3.2:3b` o `gemma3:4b-it-q8_0` | En vivo, mientras escribes |
| Atacante + reescritor | `qwen3.5:9b` o `gemma4:12b` | Al apretar Enviar |
| Atacante fuerte + juez de utilidad | `qwen36` (30 GB) | Solo en la evaluación |

Backend: **FastAPI** (`/analizar`, `/enviado` para riesgo acumulado). Datos: **pandas** + CSV de tablas. Front: `index.html` con chat, medidor en vivo y tarjeta roja.

Los tiempos de respuesta **no están medidos todavía**: medir con 10–20 mensajes antes de fijar qué modelo va en cada parte.

---

## 6. Cómo lo medimos

Set de prueba: **50 a 100 mensajes sintéticos** en español chileno, escritos por el equipo o generados a partir de perfiles ficticios (comuna, trabajo, edad, condición). Nada de datos reales. Incluir 15–20 mensajes **sin riesgo** (para falsas alarmas) y casos con detalles **implícitos**.

| Métrica | Cómo se calcula |
|---|---|
| Recall de detección | % de detalles del perfil que el extractor encontró (explícitos e implícitos por separado) |
| Falsas alarmas | % de mensajes sin riesgo que recibieron rojo |
| Exactitud de k | % de mensajes con k dentro de un factor 5 del k calculado a mano con las tablas |
| **Acierto del atacante antes/después** | % de atributos que `qwen36` adivina en el original vs. en la versión segura |
| **Utilidad conservada** | Juez LLM: ¿la versión segura permite la misma respuesta? (1–5) |
| Latencia | Segundos desde que paras de escribir hasta tener el aviso |

**Frase de resultados para el pitch** (con nuestros números reales):
"En N mensajes, el atacante adivinaba la comuna en X% de los originales y en Y% de las versiones seguras, conservando Z% de la utilidad."

---

## 7. Marco legal (Ley 21.719, verificado en el Diario Oficial)

| Artículo | Qué dice | Para qué lo usamos |
|---|---|---|
| Art. 2 f | Dato personal es el de una persona identificada o identificable "directa o indirectamente" | La pregunta del jurado es un requisito legal |
| Art. 2 g | Los datos de salud son sensibles | Salud siempre marcada |
| Art. 2 i | Los datos de fuentes de acceso público siguen protegidos por la ley | Respuesta a "igual hay muchos datos públicos" |
| Art. 2 k / 2 l | Anonimizar es **irreversible**; seudonimizar no | Locky **no promete anonimato legal**: reduce riesgo |
| Art. 14 bis | Combinar datos de fuentes públicas con otros crea datos protegidos por el deber de secreto | Justo lo que hace un atacante con cuasi-identificadores |
| Art. 14 quáter | Protección desde el diseño y por defecto; solo los datos necesarios | Locky aplica minimización antes de enviar |
| Art. 16 / 16 bis | Datos de salud requieren consentimiento expreso | Por eso el usuario siempre decide ("Enviar igual") |

- **Vigencia:** la Ley 21.855 movió la entrada en vigencia al **15 de octubre de 2027**.
- **Multas:** infracciones gravísimas hasta **20.000 UTM**; en empresas grandes, hasta el **2% o 4% de los ingresos anuales**.
- **Por qué en el dispositivo:** CIPER (2025) apunta que aplicar la ley a plataformas extranjeras de IA es uno de los grandes desafíos. Si la protección vive en el notebook del usuario, no depende de la plataforma.
- **Por qué antes de enviar:** el caso Samsung (2023) mostró que lo enviado a un chatbot no se recupera, y Carlini et al. (2021) extrajeron nombres, teléfonos y correos de GPT-2, algunos vistos en un solo documento de entrenamiento.

---

## 8. Límites que admitimos

- *k* supone detalles independientes y proporciones nacionales: es un orden de magnitud. Siguiente paso: microdatos del Censo para cruces reales (sexo × edad × comuna).
- *k* protege frente a quien solo tiene estadísticas. Un atacante con tu cuenta, tu historial o búsqueda web sabe más; por eso el umbral rojo es 50, no 5, y sumamos el riesgo de toda la conversación.
- Casos indirectos muy específicos ("el único profe de química del liceo") pueden escaparse del extractor.
- Un modelo de 3–9B detecta peor que uno grande en la nube; lo compensamos con reglas, tablas y el atacante, y evaluamos contra `qwen36`.
- Los LLM adivinan con estereotipos (ej. género): mostramos la confianza y la frase que dio la pista.
- Locky seudonimiza y generaliza; **no anonimiza** en el sentido del art. 2 k.

---

## 9. Plan de trabajo (~10 horas)

| Horas | Qué construimos | Listo cuando |
|---|---|---|
| 0–1 | Esqueleto FastAPI + Ollama; elegir modelos y medir latencia | Extractor responde JSON en < 3 s |
| 1–2 | Tablas: comunas del Biobío + 15–20 proporciones (ocupaciones, enfermedades) de la demo | Los casos de la demo salen de tabla, no de supuesto |
| 2–4 | Extractor: ajustar prompt con 20 mensajes, incluidos implícitos | Detecta "CESFAM de Dichato" → Tomé |
| 4–5 | Atacante + reescritura con detalles necesarios protegidos | La versión segura vuelve a verde **y conserva la pregunta** |
| 5–7 | Interfaz: medidor en vivo, barras por detalle, tarjeta roja, "Cómo lo calculamos" | Demo de punta a punta |
| 7–9 | Evaluación con 60–80 mensajes sintéticos | Frase de resultados con números reales |
| 9–10 | Video de respaldo + 3 ensayos del pitch | Pitch en 3 minutos |

### Reparto sugerido
- [ ] **Datos:** confirmar población de Tomé y comunas del Biobío (BCN/INE), proporciones de ocupaciones y enfermedades.
- [ ] **Detección:** reglas (Capa 0), prompts del extractor y atacante, salida JSON.
- [ ] **Backend + UI:** FastAPI, estimador de k, riesgo acumulado, `index.html`.
- [ ] **Evaluación + pitch:** set de mensajes sintéticos, métricas, guion y video.
- [ ] Pedirle a Claude Duet el `huella_starter.zip` que menciona en su informe (no llegó al Mac).

---

## 10. Demo (2 minutos)

1. Escribir: *"Hola, soy enfermera en Tomé y me diagnosticaron esclerosis múltiple. ¿Puedo pedir licencia larga sin que se entere mi jefatura?"*
2. El medidor baja en vivo: 18 millones → 57 mil → 237 → menos de 1.
3. Enviar → tarjeta roja: "Probablemente eres la única persona en Chile que calza".
4. "Lo que una IA deduce de ti": comuna, profesión y diagnóstico, cada uno con su frase.
5. **Enviar versión segura:** *"Me diagnosticaron esclerosis múltiple. ¿Puedo pedir licencia larga sin que se entere mi jefatura?"* → el medidor sube a ~2.600 y **la respuesta del chatbot sigue siendo igual de útil**, porque la enfermedad se mantuvo.
6. Caso implícito: "trabajo en el CESFAM de Dichato" → Locky deduce Tomé sin que la comuna aparezca.
7. Cerrar con la tabla de métricas.

---

## 11. Fase 2 (fuera del alcance del hackathon)
- Extensión de navegador para cualquier chatbot, WhatsApp Web y formularios.
- Microdatos del Censo para cruces reales en vez de suponer independencia.
- Encriptador y registro de consentimientos para bases de datos de empresas (idea original del equipo).

---

## Fuentes

**Leídas completas**
- Ley 21.719 y Ley 21.855, texto del Diario Oficial.
- Carlini et al. (2021), [*Extracting Training Data from Large Language Models*](https://arxiv.org/abs/2012.07805).
- CIPER (2025), [*Los desafíos de la nueva Ley de Protección de Datos Personales*](https://www.ciperchile.cl/2025/01/28/los-desafios-de-la-nueva-ley-de-proteccion-de-datos-personales/).
- CPO Magazine (2023), caso Samsung y ChatGPT.

**Verificadas (existencia y cifra principal), pendientes de lectura completa antes de citarlas en el pitch**
- Zheng et al., [BRANCH, NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/hash/9e0d77d3ce77fb7369663c27d7bcc838-Abstract-Conference.html): k correcto en 72,6% de los casos (versión final en [arXiv](https://arxiv.org/abs/2503.09674v5)).
- Krčo et al., [RAT-Bench (2026)](https://arxiv.org/abs/2602.12806). *No usar* la cifra de "88% en español": no se pudo confirmar.
- PostGuard, ODU Hackathon 2026 ([blog del equipo](https://ws-dl.blogspot.com/2026/04/2026-04-11-postguard-hackathon-winning.html)).

**Pendientes de leer** (no usar como evidencia hasta leerlas): Sweeney 2000 y 2002; Staab et al. ICLR 2024 y 2025; Rocher et al. 2019; Dou et al. 2024 y 2025; Krsek et al. CHI 2026; resto de las citas del informe de Claude Duet.

**Datos chilenos por confirmar:** Censo 2024 (INE), reporte comunal de Tomé (BCN), Superintendencia de Salud (RNPI 2024), ENS 2016-2017, prevalencia de esclerosis múltiple en Chile.
