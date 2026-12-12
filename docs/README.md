# docs: contexto, evidencia y material comercial

El diseño técnico de Locky está en el [README principal](../README.md). Esta carpeta reúne el enfoque del ecosistema, las reglas del evento, el material comercial (pitch, validación y competencia) y la investigación con sus fuentes.

## Empieza aquí

**[ecosistema-huella.md](ecosistema-huella.md)**: el enfoque decidido el 12-12-2026. Locky tiene dos módulos: **Locky Aviso** (harness antes de enviar, ya construido) y **Locky Registro** (dónde están tus datos y borrado con un botón, como flujo en la demo). Incluye decisiones, base legal, qué se muestra en vivo y qué no prometer.

## Alertas para el equipo

1. **Las entregas cierran a las 15:20.** Congelar el código cerca de las 14:30 y grabar el video de respaldo.
2. **Locky Aviso es el protagonista de la demo**, porque responde la pregunta del jurado. Locky Registro se muestra como flujo con datos ficticios, y se dice en voz alta.
3. **Lenguaje que suma en seguridad y ética:**
   - Decir "seudonimizamos", no "encriptamos el mensaje": el chatbot no puede leer texto cifrado. El cifrado protege la bóveda.
   - "Dato sensible" es una lista cerrada (Ley 21.719, art. 2 g): salud, perfil biológico, biometría, origen étnico, situación socioeconómica, afiliación política o sindical, creencias, vida sexual, orientación sexual e identidad de género. La comuna, el trabajo o la edad **no** son sensibles, pero combinados te hacen identificable (art. 2 f).
   - "No guardamos nada en nuestros servidores", no "no se guarda nada".
4. **Ley:** hoy rige la Ley 19.628. La empresa tiene **2 días hábiles** para responder una solicitud (art. 16). La Ley 21.719 rige desde el **15-10-2027**, con 30 días de plazo y una Agencia que fiscaliza. No decir que la 21.719 ya rige ni citar "72 horas" para brechas.
5. **Criterios del jurado:** impacto, seguridad y ética, la solución, creatividad y presentación. "Reconocer dónde falla su solución suma": la sección "Dónde falla" del README va a una lámina.
6. **Regla: nada de datos reales.** Ni bandejas de correo reales ni Gmail conectado en la demo de Locky Registro.

## Contenido

| Carpeta | Archivo | Qué es |
|---|---|---|
| — | [ecosistema-huella.md](ecosistema-huella.md) | **Enfoque actual:** Locky Aviso + Locky Registro, decisiones, base legal y plan de demo |
| | [investigacion-previa.md](investigacion-previa.md) | Diseño anterior de Locky (cálculo de k con tablas chilenas), material previo declarado |
| `legal/` | [guia-ley-21719.md](legal/guia-ley-21719.md) | **Guía de la ley de datos**, verificada contra el texto oficial: definiciones, lista de datos sensibles, derechos y plazos, obligaciones, infracciones y multas (UTM y pesos), la Agencia, lo que rige hoy y qué significa para Locky Aviso y Locky Registro |
| `evento/` | [reglas-y-criterios.md](evento/reglas-y-criterios.md) | Horario, elección de track, caminos, criterios del jurado y lo que pide el Track 01 |
| | [transcripciones-videos.txt](evento/transcripciones-videos.txt) | Transcripción de los dos videos oficiales del Discord |
| `comercial/` | [pitch-huella.md](comercial/pitch-huella.md) | **Pitch del ecosistema** (3:30), preguntas probables del jurado y errores que hay que evitar |
| | [validacion-y-competencia.md](comercial/validacion-y-competencia.md) | Preguntas de validación del día y mapa de competencia (Chile y extranjero) |
| | [contexto-sesion-martin.md](comercial/contexto-sesion-martin.md) | Contexto de la preparación comercial de la noche anterior. Ahí la idea aparece como "Velo" |
| `investigacion/` | [mine-a-fondo.md](investigacion/mine-a-fondo.md) | **Caso Mine (Israel):** problema, cómo funcionaba (escaneo de correo y borrado con un clic), tracción, giro a empresas, venta a McAfee y qué copiar, mejorar o evitar para Locky Registro |
| | [datos-mercado-y-preocupacion.md](investigacion/datos-mercado-y-preocupacion.md) | Preocupación por la privacidad en Chile y estimación de mercado |
| | [informe-inicial-pymes.md](investigacion/informe-inicial-pymes.md) | Informe inicial: ley, problemas de las pymes, competencia e ideas (enfoque B2B, anterior a las reglas del Discord) |
| | [fuentes.md](investigacion/fuentes.md) | Todas las fuentes: las del informe por sección y ~250 de las notas |
| | [notas/](investigacion/notas/) | Notas de investigación con cada dato y su fuente: Ley 21.719, problemas de las pymes, startups de cumplimiento, IA que protege datos y hackatones |
