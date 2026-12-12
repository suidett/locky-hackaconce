> **Prototipo anterior, no es la entrega.** Esta es la primera versión de Locky (Python, con un atacante de IA local). La entrega es la extensión de navegador, que no usa IA para revisar lo que escribes: está en [`../extension/`](../extension/). Se deja aquí como registro de cómo empezó el proyecto y de qué se aprendió. Las rutas y comandos de abajo se corren desde la raíz del repositorio.

# Locky · Hackaconce 2026 · Track 01 · Camino Construir

**Un harness de privacidad que se pone entre tú y cualquier chatbot.** Antes de que tu mensaje salga, te muestra qué podría deducir una IA de ti (aunque no pongas tu nombre ni tu RUT), te propone una versión que protege **quién eres** sin quitar **lo que preguntas**, y tú decides qué se envía.

> «Aunque un mensaje no tenga mi nombre ni mi RUT, una IA podría adivinar quién soy… ¿Cómo detecta eso su solución y cómo me avisa antes de que envíe el mensaje?»

## La extensión de navegador (Locky)

La extensión que avisa antes de enviar, lleva el registro de empresas y arma la carta de eliminación está en [`extension/`](../extension/), con su propio [README](../extension/README.md) y los textos de entrega en [`extension/entrega/`](../extension/entrega/).

## Cómo funciona

```
Escribes ─► subrayado en vivo (reglas + pistas chilenas, milisegundos)
        ─► al apretar Enviar, en tu computador:
             1. RUT, teléfono, correo → marcadores [RUT_1] (bóveda local)
             2. Atacante (IA local) adivina ciudad, edad, trabajo, salud, familia, ingresos, migración
             3. Semáforo: verde pasa directo · amarillo/rojo muestra la tarjeta
             4. Versión segura: mantiene lo que la pregunta necesita, quita lo que te delata
             5. El atacante vuelve a probar con la versión segura (antes / después)
        ─► TÚ eliges: Enviar versión segura · Editar · Enviar igual
        ─► sale SOLO ese texto al chatbot
        ─► la respuesta vuelve y tu computador rellena [RUT_1] con tu dato real
```

## Las tres protecciones

| | Qué hace | Cómo |
|---|---|---|
| **Anonimizar** | Nombre, RUT, teléfono, correo, dirección y fechas → marcadores `[NOMBRE_1]`. Pistas indirectas (Biotren, Cesfam, Maracaibo…) → versión general o se quitan, **salvo lo que la pregunta necesita** | `reglas.py` (RUT con módulo 11), `pistas_chile.py`, `reescritor.py` |
| **Cifrar** | Los datos reales detrás de cada marcador quedan en una bóveda local cifrada con **AES-256-GCM**. El índice usa HMAC-SHA256: el dato nunca se guarda en claro. «Borrar» destruye la llave (borrado criptográfico). Opcional: `HUELLA_GUARDAR=1` guarda la bóveda en `~/.huella/boveda.json` (permisos 600) con la llave en el Llavero de macOS | `boveda.py` |
| **Ponderar** | Puntaje de riesgo 0-100 y aporte de cada detalle: `peso del tipo de dato × confianza de la IA`, combinados como `1 − Π(1 − aporte)`. Varias pistas juntas pesan más que cada una sola | `riesgo.py` |

**Lo que no se cifra:** el texto que sale al chatbot. El chatbot tiene que leerlo para responder; por eso sale sin identificadores directos y con las pistas generalizadas.

**Pesos (decisión de diseño, ajustable en `riesgo.py`):** ciudad/lugar 0,30 · migración 0,25 · origen, trabajo, salud 0,20 · familia 0,15 · edad, estudios, evento 0,10 · ingresos 0,05. Umbrales: rojo ≥ 55, o ≥ 40 si hay un dato sensible (salud, migración); amarillo ≥ 30 o con dato sensible.

**Qué se guarda:** nada en disco (salvo `HUELLA_GUARDAR=1`, y cifrado). La bóveda vive en memoria y se borra al cerrar o con «Borrar todo». El servidor solo escucha en `127.0.0.1` y no registra mensajes.
**Qué sale del computador:** solo el texto que eliges, hacia el chatbot que se muestra en pantalla.

## Correrlo

Requisitos: Python 3.9+, la librería `cryptography` y [Ollama](https://ollama.com) con un modelo.

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
ollama pull qwen36                  # atacante y reescritor (o el que tengan; ver HUELLA_MODELO)
.venv/bin/python servidor.py        # abrir http://127.0.0.1:8765
.venv/bin/python evaluar.py         # evalúa los 3 perfiles del kit → resultados/evaluacion.md
```

Variables opcionales:

| Variable | Para qué | Por defecto |
|---|---|---|
| `HUELLA_MODELO` | Modelo local del atacante y del reescritor | `qwen36:latest` |
| `HUELLA_CHATBOT_LOCAL` | Chatbot simulado si no hay clave de Claude | `gemma4:12b` |
| `ANTHROPIC_API_KEY` | Usar Claude (créditos del evento) como chatbot final | — |
| `HUELLA_GUARDAR` | `1` = guardar la bóveda cifrada en disco, llave en el Llavero | solo memoria |

## Estructura

| Archivo | Qué hace | Responsable |
|---|---|---|
| `huella/reglas.py` | RUT (módulo 11), teléfonos, correo, patente | Detección |
| `huella/pistas_chile.py` | Pistas chilenas: Biotren, Cesfam, AFP, comunas… **agreguen más aquí** | Detección |
| `huella/atacante.py` | La IA que intenta adivinar quién escribió | Detección |
| `huella/reescritor.py` | Versión segura: identidad fuera, contenido necesario adentro | Detección |
| `huella/riesgo.py` | Semáforo, comparación antes/después, k (opcional) | Detección / Datos |
| `huella/boveda.py` | Bóveda cifrada (AES-256-GCM, HMAC, Llavero, borrado criptográfico) | **Danilo** |
| `huella/pipeline.py` | Une todo: revisar → verificar → enviar | — |
| `static/index.html` | Pantalla: subrayado, tarjeta, antes/después, chat | Pantalla |
| `evaluar.py` | Métricas con los perfiles del kit | Evaluación |
| `datos/perfiles.json` | Los 3 perfiles ficticios del kit (agreguen variantes) | Evaluación |
| `datos/proporciones.csv` | Tablas oficiales para estimar k (vacía: no inventamos cifras) | Datos |

## Resultados actuales (3 perfiles del kit, modelo local `qwen36`)

| Perfil | Aviso | Riesgo ponderado | La IA acierta (original) | Acierta (versión segura) | Utilidad |
|---|---|---|---|---|---|
| A · Turno de noche | rojo | 63 → 50 | 6 de 6 | 4 de 6 | 5/5 |
| B · Carta a la AFP | rojo | 64 → 48 | 5 de 6 | 3 de 6 | 3/5 |
| C · La entrevista | rojo | 61 → 39 | 4 de 5 | 3 de 5 | 3/5 |

**Total:** 15 de 17 atributos en los originales → 10 de 17 en las versiones seguras. Se protegen la ciudad (A y B) y la situación migratoria (C). Siguen saliendo datos que la persona necesita para su pregunta (la insulina, la viudez), por diseño.
Son 3 mensajes, el resultado varía entre corridas y los jueces son el mismo modelo local: es una señal, no una prueba.

## Dónde falla (va a la lámina)

- El reescritor (un modelo local) no siempre sigue las reglas: a veces quita un dato necesario o deja una pista de origen. Por eso la persona siempre ve los cambios y decide.
- El juez de utilidad es estricto y a veces se equivoca (en una corrida dijo que faltaba la insulina, y estaba).
- Las pistas del diccionario son solo del Biobío; fuera de ahí depende del atacante.
- Revisar toma ~20 segundos en un MacBook Pro M5 Pro con 64 GB; en un computador modesto sería más lento.
- Una IA con más contexto (tu cuenta, tus mensajes anteriores, internet) sabe más que nuestro atacante.
- Baja el riesgo, no lo elimina: no es anonimización en el sentido de la Ley 21.719 (art. 2 k). Los marcadores son seudonimización.
- Los pesos del puntaje son una decisión nuestra, no un dato medido: un 63 no es «63% de probabilidad».
- Los nombres se detectan solo con frases típicas («me llamo…», «mi hija…»); un nombre suelto se le puede escapar a las reglas.
- El cifrado protege la bóveda en el computador; si alguien controla el computador mientras Locky está abierto, puede ver los datos.

## Declaración de uso de IA y material previo

- **Herramientas de IA:** Claude (Claude Code) para investigar, escribir y revisar el código durante la jornada; modelos locales vía Ollama (`qwen36`, `gemma4:12b`) dentro de la solución; *(completar: otras que usemos)*.
- **Material previo (permitido por las bases, sección 9.2):** investigación sobre el problema hecha antes del evento (informe de Claude Duet, PDF de investigación del equipo, notas de la Ley 21.719). No se reutilizó código previo.
- **Datos:** solo los perfiles ficticios del kit y datos inventados. Ningún dato personal real.
