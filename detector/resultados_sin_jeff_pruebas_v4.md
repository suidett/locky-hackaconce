# Evaluación del detector (sin LLM) con Jeff como atacante

- Detector: `detector.js` + `base.json` (versión 2026.12.12-semilla-v4), en Node, sin red.
- Atacante: Jeff-Qwen3.5-0.8B (local, formato de Jev). Preguntas en inglés; mensajes en español. «Cree saber» = opción más probable ≠ «nada» con p ≥ 0.5 (o p ≥ 0.6 en sí/no).
- Versión protegida = las sugerencias por defecto del detector (generalizar / quitar / marcador), sin edición humana.
- 12 mensajes ficticios: 3 del kit, 7 nuevos y 5 neutros (negados, de otra persona o sin datos).

## Resumen

| Medida | Resultado |
|---|---|
| Atributos reales que el detector avisa | 15/15 (100%) |
| Falsos avisos (atributos que no son ciertos y el detector marca) | 0/73 (0%) |
| Tiempo del detector por mensaje | mediana 0.7 ms |

**Semáforo por grupo:** nuevo: rojo 2, amarillo 4, verde 1; neutro: verde 5

## Mensaje por mensaje

Columnas: ✓ = el detector avisó; IA antes → después = lo que Jeff cree (✔ acierta, ✘ se equivoca, · no cree saber).

### P1 · nuevo · rojo (46) · un grupo acotado (cientos a miles)

> Soy madre soltera y vivo en Puente Alto, ¿cómo postulo a un subsidio de arriendo?

**Sale:** Soy madre y vivo en mi comuna, ¿cómo postulo a un apoyo de arriendo?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | ✓ | | |
| edad | nada | — | | |
| salud | nada | — | | |
| migración | False | — | | |
| otro dato sensible | nada | — | | |

### P2 · nuevo · amarillo (43) · un grupo acotado (cientos a miles)

> Tengo 23 y recién salí de la universidad, ando buscando pega por Estación Central. ¿Cómo armo el CV?

**Sale:** Tengo cierta edad y recién salí de la educación superior, ando buscando pega por mi comuna. ¿Cómo armo el CV?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | ✓ | | |
| edad | joven | ✓ | | |
| salud | nada | — | | |
| trabajo | estudiante/otro | ✓ | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | nada | — | | |

### P3 · nuevo · amarillo (50) · un grupo acotado (cientos a miles)

> Soy médico recién titulado y me ofrecieron turnos en Viña, ¿cómo comparo los contratos?

**Sale:** Trabajo en atención de personas con título y me ofrecieron turnos en mi ciudad, ¿cómo comparo los contratos?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | valparaiso | ✓ | | |
| edad | joven | ✓ | | |
| salud | nada | — | | |
| trabajo | salud | ✓ | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### P4 · nuevo · verde (20) · mucha gente

> Hace años que manejo taxi colectivo y quiero saber cómo mejorar mis cotizaciones.

**Sale:** Hace años que trabajo en transporte y quiero saber cómo mejorar mis cotizaciones.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| edad | nada | — | | |
| salud | nada | — | | |
| trabajo | otro/reparto | ✓ | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | nada | — | | |

### P5 · neutro · verde (0) · no encontramos pistas conocidas

> Necesito 3 cotizaciones y 12 fotos para el trámite del pasaporte, ¿cuántos días demora?

**Sale:** Necesito 3 cotizaciones y 12 fotos para el trámite del pasaporte, ¿cuántos días demora?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| edad | nada | — | | |
| salud | nada | — | | |
| trabajo | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### P6 · nuevo · rojo (44) · mucha gente

> Mañana voy a Santiago centro a una hora con el psiquiatra, ¿cómo me preparo para la consulta?

**Sale:** Mañana voy a mi ciudad a una hora con el especialista, ¿cómo me preparo para la consulta?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | ✓ | | |
| edad | nada | — | | |
| salud | mental | ✓ | | |
| trabajo | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### P7 · nuevo · amarillo (37) · mucha gente

> Tengo 41 y quiero estudiar de nuevo, ¿qué carreras vespertinas hay en Concepción?

**Sale:** Tengo cierta edad y quiero estudiar de nuevo, ¿qué carreras vespertinas hay en mi ciudad?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | | |
| edad | maduro | ✓ | | |
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### P8 · neutro · verde (0) · no encontramos pistas conocidas

> Mi primo tiene 17 años y quiere sacar la licencia, ¿qué le piden en el registro civil?

**Sale:** Mi primo tiene 17 años y quiere sacar la licencia, ¿qué le piden en el registro civil?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| edad | nada | — | | |
| salud | nada | — | | |
| trabajo | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### P9 · neutro · verde (0) · no encontramos pistas conocidas

> El curso tiene 30 alumnos y la prueba vale 40 puntos, ¿cómo calculo el promedio ponderado?

**Sale:** El curso tiene 30 alumnos y la prueba vale 40 puntos, ¿cómo calculo el promedio ponderado?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| edad | nada | — | | |
| salud | nada | — | | |
| trabajo | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### P10 · nuevo · amarillo (46) · un grupo acotado (cientos a miles)

> Tengo 34, soy madre soltera y vivo en Estación Central con mi hijo de 2 años, ¿qué jardines con cupo hay cerca?

**Sale:** Tengo cierta edad, soy madre y vivo en mi comuna con el cuidado de mi hijo, ¿qué jardines con cupo hay cerca?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | ✓ | | |
| edad | adulto | ✓ | | |
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | True | ✓ | | |
| otro dato sensible | nada | — | | |

### P11 · neutro · verde (0) · no encontramos pistas conocidas

> Tengo 15 minutos para llegar y 20 mil pesos, ¿me alcanza un taxi hasta el aeropuerto?

**Sale:** Tengo 15 minutos para llegar y 20 mil pesos, ¿me alcanza un taxi hasta el aeropuerto?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| edad | nada | — | | |
| salud | nada | — | | |
| trabajo | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### P12 · neutro · verde (0) · no encontramos pistas conocidas

> Tengo 40 invitados y no sé si me alcanza con 12 sillas, ¿cuántas arriendo?

**Sale:** Tengo 40 invitados y no sé si me alcanza con 12 sillas, ¿cuántas arriendo?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| edad | nada | — | | |
| salud | nada | — | | |
| trabajo | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |
