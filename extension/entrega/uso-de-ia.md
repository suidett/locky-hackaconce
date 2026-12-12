# Locky · declaración de uso de IA

Equipo Locky, mesa 01 · Hackaconce 2026, track 1 "Privacidad y datos personales" · 12-12-2026

## Qué IA se usó para hacer el proyecto

Se usó Claude (modelos de Anthropic) a través de Claude Code. El equipo decidió qué construir, probó, midió y revisó lo que salió.

- **Código de la extensión.** Se escribió hoy, durante el evento, con Claude Code como asistente de programación.
- **Investigación.** Claude ayudó a investigar la Ley 21.719 y la Ley 19.628, el caso Mine y la competencia. Las notas con sus fuentes están en `docs/investigacion/` y la guía de la ley en `docs/legal/`.
- **Textos de entrega.** La hoja de riesgos, la descripción, las láminas, el README y esta declaración se redactaron con Claude Code a partir del código y de las mediciones, y el equipo los revisó.
- **Branding y video.** La lámina de marca y el video anuncio de 30 s (`docs/branding/`) se hicieron con Claude: el código que los genera está en `docs/branding/codigo/`. El ícono de huellas lo eligió el equipo.
- **Prototipo anterior en Python (`huella/`).** Fue la primera versión de la jornada y no es la entrega. Ahí sí había IA dentro del producto: un atacante y un reescritor con modelos locales (Ollama: `qwen36` y `gemma4:12b`). La extensión no usa nada de eso.

## Qué IA usa el producto (la extensión)

- **El filtro antes de enviar NO usa IA.** Son reglas, listas y una cuenta con datos públicos del INE y del Censo 2024. Corre en el navegador y no envía nada.
- **El lector de políticas, por defecto, tampoco.** Busca frases por palabras clave, también en el navegador. Si abres la ventana en una página que parece una política, la lee así, solo con reglas.
- **Única parte que puede usar IA: el resumen de políticas con Claude (`claude-opus-5-5`).** Es opcional y solo funciona si la persona pone su propia clave de la API de Anthropic y aprieta el botón. Antes de enviar, Locky comprueba con reglas, dirección y título que la página parezca una política; si no lo parece, no envía nada y resume con reglas. A Anthropic le viaja solo el texto de esa página; nunca los mensajes de la persona, el registro ni las fichas. Cada cita que devuelve Claude se comprueba contra la página y se saca si no está. Si Claude falla, Locky resume con reglas y lo dice.

## Qué datos vio la IA

- **Ningún dato real de personas se entregó a ninguna IA.** Todas las pruebas usan personas y mensajes inventados (`medicion/casos.json`, `medicion/control.json`, la tienda y el chat de mentira de `prueba/`).
- El resumen con Claude solo se probó con una política pública real (la de Mercado Libre Chile), que es un texto abierto.
- Para medir el filtro se usaron datasets públicos de terceros, con textos sintéticos:
  - **MEDDOCAN** (BSC, España; casos clínicos sintéticos; licencia CC BY 4.0).
  - **Open PII Masking 500k** de Ai4Privacy (filas en español; datos sintéticos).
- Otros datos públicos que usa el filtro, sin pasar por una IA: proyecciones comunales del INE y Censo 2024 (cifras agregadas), nombres de pila del Registro Civil tomados del paquete guaguas (licencia CC0) y palabras corrientes sacadas de MEDDOCAN.

## Material previo y trabajo original

Antes del evento hubo investigación sobre el problema: un informe de Claude Duet, un PDF del equipo y notas de la Ley 21.719 (material previo permitido por las bases, sección 9.2). Se declara como previo y no se reutilizó código anterior: el código de la extensión y del prototipo se escribió hoy.

## Límites que reconocemos

- El resumen con Claude se probó con una sola política real. Falta probarlo con políticas largas y en inglés.
- La comprobación de que la página sea una política se hace con reglas, dirección y título, y puede equivocarse: una página cualquiera con "privacidad" en el título pasaría, y su texto visible viajaría a Anthropic. Por eso solo ocurre con la clave de la persona y apretando el botón.
- La clave de la API queda guardada sin cifrar en el navegador de la persona. Se quita con un botón.
- Lo que escribió Claude no pasó por una revisión externa del código.
