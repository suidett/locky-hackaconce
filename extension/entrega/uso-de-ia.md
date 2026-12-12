# Locky · declaración de uso de IA

Equipo Locky, mesa 01 · Hackaconce 2026, track 1 "Privacidad y datos personales" · 12-12-2026 · BORRADOR

## Qué IA se usó para hacer el proyecto

- **Código.** Se escribió hoy, durante el evento, con Claude Code (modelos Claude, de Anthropic) como asistente de programación. El equipo decidió qué construir, probó y midió.
- **Textos de entrega.** Los borradores de la hoja de riesgos, la descripción y esta declaración también se redactaron con Claude Code, a partir del README del proyecto. El equipo los revisa antes de entregar.

## Qué IA usa el producto

- **El filtro antes de enviar NO usa IA.** Son reglas, listas y una cuenta con datos públicos del INE y del Censo 2024. Corre en el navegador y no envía nada.
- **El lector de políticas, por defecto, tampoco.** Busca frases por palabras clave.
- **Única parte que puede usar IA: el resumen de políticas con Claude (`claude-opus-5-5`).** Es opcional y solo funciona si la persona pone su propia clave de la API de Anthropic y aprieta el botón. A Anthropic se le envía solo el texto de la página abierta, que es una política pública; nunca los mensajes de la persona, el registro ni las fichas. Cada cita que devuelve Claude se comprueba contra la página y se saca si no está. Si Claude falla, Locky resume con reglas y lo dice.

## Qué datos vio la IA

- **Ningún dato real de personas se entregó a ninguna IA.** Todas las pruebas usan personas y mensajes inventados (`medicion/casos.json`, `medicion/control.json`, la tienda y el chat de mentira de `prueba/`).
- Para medir el filtro se usaron datasets públicos de terceros, con textos sintéticos:
  - **MEDDOCAN** (BSC, España; casos clínicos sintéticos; licencia CC BY 4.0).
  - **Open PII Masking 500k** de Ai4Privacy (filas en español; datos sintéticos).
- Otros datos públicos que usa el filtro, sin pasar por una IA: proyecciones comunales del INE y Censo 2024 (cifras agregadas) y nombres de pila del Registro Civil tomados del paquete guaguas (licencia CC0).

## Límites que reconocemos

- El resumen con Claude se probó con una sola política real (Mercado Libre Chile). Falta probarlo con políticas largas y en inglés.
- Locky no comprueba que la página sea una política antes de enviarla a Claude: si la persona tiene clave guardada y aprieta el botón en otra página, viaja el texto de esa página.
- La clave de la API queda guardada sin cifrar en el navegador de la persona.
