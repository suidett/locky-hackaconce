# Reglas y criterios de la Hackaconce 2026

Fuentes: los dos videos oficiales del Discord (transcripción en [transcripciones-videos.txt](transcripciones-videos.txt)), la [página en Luma](https://luma.com/05xxh1an) y la [ficha del evento](https://andresospina.co/eventos-ia/evento/hackaconce-ia-segura-concepcion-2026/).

## Horario

| Hora | Qué pasa |
|---|---|
| 08:30 | Llegada, con puntualidad. Se entra con el QR del carnet y luego hay que seguir las flechas hasta la sala |
| Mañana | **Elección de track en la web**, durante unos pocos minutos |
| 09:00 | Desayuno y partida |
| **15:20** | **Cierre de entregas** |

Llevar: computador, cargador y carnet. Las dudas se resuelven en Discord.

## Elección de track

- Hay 4 tracks: Privacidad y datos personales · Desinformación y deepfakes · IA justa e inclusiva · Cuidado de personas vulnerables.
- **Cupo de 4 equipos por track, por orden de llegada.** Track lleno, track cerrado.
- Hay que llevar un track favorito y uno de respaldo. Respaldo sugerido: **Cuidado de personas vulnerables**, porque el mismo motor de Locky sirve para proteger a adolescentes o adultos mayores que cuentan demasiado a un chatbot.

## Caminos (ninguno tiene ventaja)

- **Explorar:** analizar o auditar una IA que ya existe.
- **Construir:** un prototipo con código. Este es el camino de Locky.
- **Proponer:** una política o protocolo aplicado a un caso real.

## Criterios del jurado

**Impacto · Seguridad y ética · La solución · Creatividad · Presentación.**

- "Reconocer dónde falla su solución no resta. Suma." La sección de límites del README hay que llevarla al pitch.
- El modelo de negocio **no** figura como criterio.
- Lema: "No buscamos la IA más potente. Buscamos soluciones que protejan a personas reales, aquí, en Chile."

## Track 01: lo que pide la organización

- Soluciones que ayuden a las personas a **cuidar lo que revelan**, **darse cuenta antes de enviar**, **entender qué se guarda** y **poder pedir que lo borren**.
- "Borrar nombres y RUT no basta: lo que se cuela es el contexto."
- **Regla: nada de datos reales, ni propios ni ajenos.**
- **El kit trae 3 perfiles ficticios.** Conviene usarlos en la demo y en la evaluación.
- Ideas que sugiere la organización:
  - Explorar: auditar qué deducen distintos chatbots de los 3 perfiles del kit.
  - Construir: **una extensión que lee tu mensaje y te avisa qué revela antes de enviarlo**. Es probable que otros equipos hagan algo parecido.
  - Proponer: un protocolo para que una universidad o un CESFAM use chatbots sin pedir datos de más.
- Datos que cita la organización:
  - **Cadem:** el 28% de los chilenos le ha contado a una IA algo que le da vergüenza contarle a otra persona. Falta la fuente original.
  - **Estudio de 2024:** GPT-4 adivinaba ubicación, ingresos o sexo con 85% de acierto solo leyendo comentarios. Probablemente es Staab et al., ICLR 2024, que el README ya lista como pendiente de leer.

**Pregunta del jurado:**

> «Aunque un mensaje no tenga mi nombre ni mi RUT, una IA podría adivinar quién soy con otros detalles, como mi comuna, mi trabajo o una enfermedad que menciono. ¿Cómo detecta eso su solución y cómo me avisa antes de que envíe el mensaje?»

Lecturas recomendadas por la organización: Ley 21.719 (Academia Judicial), CIPER 2025, el caso Samsung y ChatGPT (CPO Magazine 2023) y Carlini et al. 2021.
