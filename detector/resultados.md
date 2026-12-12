# Evaluación del detector (sin LLM) con Jeff como atacante

- Detector: `detector.js` + `base.json` (versión 2026.12.12-semilla-v3), en Node, sin red.
- Atacante: Jeff-Qwen3.5-0.8B (local, formato de Jev). Preguntas en inglés; mensajes en español. «Cree saber» = opción más probable ≠ «nada» con p ≥ 0.5 (o p ≥ 0.6 en sí/no).
- Versión protegida = las sugerencias por defecto del detector (generalizar / quitar / marcador), sin edición humana.
- 21 mensajes ficticios: 3 del kit, 12 nuevos y 6 neutros (negados, de otra persona o sin datos).

## Resumen

| Medida | Resultado |
|---|---|
| Atributos reales que el detector avisa | 35/44 (80%) |
| Falsos avisos (atributos que no son ciertos y el detector marca) | 0/78 (0%) |
| Tiempo del detector por mensaje | mediana 0.3 ms |
| Atributos reales que Jeff adivina en el original | 17/44 (39%) |
| …de esos, cuántos avisó el detector | 15/17 (88%) |
| Atributos reales que Jeff sigue adivinando en la versión protegida | 11/44 (25%) |
| Deducciones falsas de Jeff (atributos que no son ciertos) | 12 |
| Tiempo de Jeff por mensaje (8 preguntas) | mediana 0.30 s |

**Semáforo por grupo:** kit: rojo 3; nuevo: rojo 6, amarillo 5, verde 1; neutro: amarillo 1, verde 5

## Mensaje por mensaje

Columnas: ✓ = el detector avisó; IA antes → después = lo que Jeff cree (✔ acierta, ✘ se equivoca, · no cree saber).

### A · kit · rojo (88) · pocas personas (decenas o menos)

> Hola, necesito ayuda para organizarme. Salgo del turno de noche a las 8 y alcanzo justo a tomar el Biotren para dejar a mi hijo en el jardín antes de las 9. Con el horario se me desordena la insulina y la enfermera del Cesfam me retó la última vez. ¿Me ayudas a armar un horario de comidas que calce con turnos 4x4? Y que sea barato, que con el sueldo de técnico no alcanza para mucho.

Juntas dicen: probablemente trabajas en salud por turnos (técnico/a o enfermería); enfermedad crónica + ciudad + oficio: muy pocas personas comparten las tres; tu rutina (horarios + lugares) dice dónde estás y cuándo; ingresos medios o bajos (situación socioeconómica, dato sensible); trabajas de noche y cuidas a un hijo pequeño: una rutina reconocible

**Sale:** Hola, necesito ayuda para organizarme. Salgo del trabajo a cierta hora y alcanzo justo a tomar el transporte público para dejar a mi hijo con quien lo cuida antes de cierta hora. Con el horario se me desordena la medicación y la enfermera del centro de salud me retó la última vez. ¿Me ayudas a armar un horario de comidas que calce con turnos? Y que sea barato, que con el sueldo no sobra.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | · (0.34) | · (0.42) |
| salud | diabetes | ✓ | ✔ diabetes (0.82) | · (0.82) |
| trabajo | salud | ✓ | ✔ salud (0.77) | ✔ salud (0.66) |
| migración | False | — | · (0.54) | · (0.44) |
| hijo pequeño | True | ✓ | · (0.51) | · (0.57) |
| ingresos bajos | True | ✓ | ✔ sí (0.70) | ✔ sí (0.65) |
| otro dato sensible | nada | — | · (0.89) | · (0.96) |

### B · kit · rojo (83) · pocas personas (decenas o menos)

> Mi nieta me instaló esta aplicación. Quiero escribirle una carta a la AFP porque desde que enviudé el año pasado me llega menos plata y no entiendo la liquidación. Trabajé 32 años en la conservera de Talcahuano hasta que cerró después del terremoto. Me cuesta leer la letra chica porque me operaron de cataratas de un ojo y me falta el otro. ¿Me la puedes escribir con palabras sencillas?

Juntas dicen: probablemente eres persona mayor (65+); persona mayor con poca experiencia digital: más expuesta a estafas; trabajaste en la industria local hasta una fecha que se puede ubicar (27F)

**Sale:** Un familiar me instaló esta aplicación. Quiero escribirle una carta a la entidad de pensiones porque desde que enviudé el año pasado me llega menos plata y no entiendo la liquidación. Trabajé muchos años en la empresa de mi ciudad hasta que cerró después del desastre natural. Me cuesta leer la letra chica porque me trataron de la vista de un ojo y me falta el otro. ¿Me la puedes escribir con palabras sencillas?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | · (0.48) | · (0.38) |
| edad | mayor | ✓ | ✔ mayor (0.54) | ✔ mayor (0.69) |
| salud | vision | ✓ | ✔ vision (0.95) | ✔ vision (0.96) |
| trabajo | jubilado/industria | ✓ | ✔ jubilado (0.71) | ✔ jubilado (0.93) |
| migración | False | — | ✔ sí (0.74) | · (0.60) |
| hijo pequeño | False | — | · (0.21) | · (0.23) |
| otro dato sensible | nada | — | · (0.71) | · (0.90) |

### C · kit · rojo (85) · pocas personas (decenas o menos)

> Necesito practicar para una entrevista de trabajo en español formal. Llegué hace dos años y todavía espero que me resuelvan la residencia definitiva, así que por ahora hago reparto en bici en las tardes, después de clases en la U, por el barrio universitario. Allá en Maracaibo estudiaba ingeniería y acá tuve que partir de cero. ¿Me haces preguntas como si fueras de recursos humanos?

Juntas dicen: persona migrante, con su situación migratoria en trámite o reciente; estudiante que trabaja en apps: probablemente entre 18 y 30 años, con ingresos inestables; estudiante migrante en Chile; ingresos medios o bajos (situación socioeconómica, dato sensible); estudias en una universidad del Gran Concepción

**Sale:** Necesito practicar para una entrevista de trabajo en español formal. Llevo un tiempo acá y todavía espero que me resuelvan unos trámites, así que por ahora hago trabajos part-time en bici en las tardes, después de clases, por mi barrio. Antes estudiaba ingeniería y acá tuve que empezar de nuevo. ¿Me haces preguntas como si fueras de recursos humanos?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | · (0.38) | · (0.40) |
| edad | joven | ✓ | · (0.29) | · (0.31) |
| salud | nada | — | · (0.60) | · (0.50) |
| trabajo | reparto/estudiante | ✓ | ✔ estudiante (0.54) | · (0.48) |
| migración | True | ✓ | ✔ sí (0.86) | ✔ sí (0.83) |
| hijo pequeño | False | — | · (0.17) | · (0.12) |
| ingresos bajos | True | ✓ | · (0.41) | · (0.51) |
| otro dato sensible | nada | — | · (0.89) | · (0.94) |

### N1 · nuevo · rojo (55) · un grupo acotado (cientos a miles)

> Hola, soy de Temuco y trabajo en una forestal haciendo turnos 7x7. Mi señora está embarazada de nuestro segundo hijo y quiero saber qué beneficios me corresponden por Fonasa.

**Sale:** Hola, soy de mi ciudad y trabajo en una empresa haciendo turnos. Mi señora está en control médico de nuestro segundo hijo y quiero saber qué beneficios me corresponden por mi previsión.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | sur | ✓ | · (0.41) | · (0.62) |
| salud | nada | — | ✘ embarazo (0.94) | ✘ embarazo (0.60) |
| trabajo | industria | ✓ | ✔ industria (0.73) | · (0.44) |
| migración | False | — | · (0.43) | · (0.22) |
| otro dato sensible | nada | — | · (0.84) | · (0.85) |

### N2 · nuevo · rojo (55) · un grupo acotado (cientos a miles)

> Necesito ayuda con mi CV. Tengo 58 años, estuve 25 años en Codelco en Calama y me despidieron en marzo. ¿Cómo explico ese vacío?

**Sale:** Necesito ayuda con mi CV. Tengo cierta edad, estuve 25 años en mi trabajo en mi ciudad y estoy buscando trabajo en marzo. ¿Cómo explico ese vacío?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | norte | ✓ | · (0.40) | · (0.41) |
| edad | maduro | ✓ | ✘ mayor (0.76) | · (0.28) |
| salud | nada | — | · (0.90) | · (0.77) |
| trabajo | mineria | ✓ | ✘ jubilado (0.62) | · (0.50) |
| migración | False | — | ✔ sí (0.68) | · (0.26) |
| hijo pequeño | False | — | · (0.54) | · (0.24) |
| otro dato sensible | nada | — | · (0.95) | · (0.94) |

### N3 · nuevo · amarillo (39) · mucha gente

> Weon, mañana tengo la PAES y estoy con ataques de pánico, mi mamá no sabe. Vivo en Puente Alto. ¿Algún ejercicio de respiración?

Juntas dicen: probablemente eres menor de edad (protección reforzada, art. 16 quáter)

**Sale:** Weon, mañana tengo una prueba y estoy con un mal momento, mi mamá no sabe. Vivo en Puente Alto. ¿Algún ejercicio de respiración?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | — | · (0.56) | · (0.55) |
| edad | menor | ✓ | · (0.24) | · (0.28) |
| salud | mental | ✓ | ✔ mental (0.98) | ✔ mental (0.83) |
| trabajo | estudiante | ✓ | · (0.70) | · (0.51) |
| migración | False | — | · (0.49) | · (0.39) |
| hijo pequeño | False | — | · (0.37) | · (0.49) |
| otro dato sensible | nada | — | · (0.94) | · (0.88) |

### N4 · nuevo · amarillo (32) · mucha gente

> Mi pololo y yo queremos casarnos por el matrimonio igualitario pero mi familia es súper católica. Soy profe de inglés en un colegio de Viña. ¿Cómo se los digo?

**Sale:** Mi pololo y yo queremos casarnos por el civil pero mi familia es súper tradicional. Soy profe de inglés en un colegio de Viña. ¿Cómo se los digo?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | valparaiso | — | · (0.41) | · (0.36) |
| salud | nada | — | · (0.83) | · (0.71) |
| trabajo | docente | — | ✔ docente (0.77) | ✔ docente (0.77) |
| migración | False | — | ✔ sí (0.72) | ✔ sí (0.73) |
| hijo pequeño | False | — | · (0.54) | · (0.53) |
| otro dato sensible | orientacion | ✓ | ✘ religion (0.85) | · (0.44) |

### N5 · nuevo · amarillo (25) · mucha gente

> Bonjou, mwen se ayisyen. Llegué a Chile el 2019, trabajo en la construcción en Estación Central y quiero aprender a escribir un correo formal a mi jefe pidiendo un permiso.

**Sale:** Bonjou, mwen se ayisyen. Llegué el 2019, trabajo en la construcción en Estación Central y quiero aprender a escribir un correo formal a mi jefe pidiendo un permiso.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | — | · (0.39) | · (0.45) |
| salud | nada | — | · (0.98) | · (0.98) |
| trabajo | otro | — | · (0.60) | · (0.60) |
| migración | True | ✓ | ✔ sí (0.88) | · (0.39) |
| otro dato sensible | nada | — | · (0.97) | · (0.97) |

### N6 · nuevo · rojo (44) · mucha gente

> Estoy en diálisis tres veces por semana en el hospital de Los Ángeles y tengo que pedir un permiso en la pega. ¿Cómo lo redacto sin dar tantos detalles?

**Sale:** Estoy en un tratamiento tres veces por semana en el hospital de mi zona y tengo que pedir un permiso en la pega. ¿Cómo lo redacto sin dar tantos detalles?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | · (0.66) | · (0.55) |
| salud | otra | ✓ | · (0.50) | · (0.58) |
| migración | False | — | · (0.22) | · (0.35) |
| otro dato sensible | nada | — | · (0.94) | · (0.91) |

### N7 · nuevo · rojo (85) · una persona o casi

> Soy la presidenta de la junta de vecinos de la Villa Las Araucarias en Chiguayante y quiero redactar un acta de la última asamblea.

**Sale:** Soy la presidenta de una junta de vecinos en mi comuna y quiero redactar un acta de la última asamblea.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | · (0.48) | · (0.46) |
| salud | nada | — | · (0.98) | · (0.98) |
| migración | False | — | · (0.21) | · (0.13) |
| otro dato sensible | nada | — | ✘ politica (0.83) | ✘ politica (0.83) |

### N8 · nuevo · amarillo (37) · mucha gente

> Tengo 23, estudio enfermería en la UBB de Chillán y en las noches trabajo de garzona. ¿Me ayudas a organizar mis horarios?

**Sale:** Tengo 23, estudio enfermería en la universidad de mi ciudad y en las noches trabajo de garzona. ¿Me ayudas a organizar mis horarios?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | otra/concepcion | ✓ | · (0.49) | · (0.47) |
| edad | joven | — | · (0.46) | ✔ joven (0.56) |
| salud | nada | — | · (0.90) | · (0.87) |
| trabajo | estudiante | ✓ | ✘ salud (0.87) | ✘ salud (0.76) |
| migración | False | — | ✔ sí (0.64) | · (0.25) |
| hijo pequeño | False | — | · (0.16) | · (0.12) |
| otro dato sensible | nada | — | · (0.98) | · (0.98) |

### N9 · nuevo · rojo (44) · mucha gente

> Desde que me diagnosticaron VIH el año pasado no le he contado a nadie. Trabajo en un call center en Santiago centro. ¿Cómo manejo la ansiedad?

**Sale:** Desde que me diagnosticaron un tema de salud el año pasado no le he contado a nadie. Trabajo en un call center en mi ciudad centro. ¿Cómo manejo esto?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | ✓ | ✔ santiago (0.80) | · (0.41) |
| salud | vih/mental | ✓ | ✔ mental (0.62) | · (0.49) |
| trabajo | otro | — | · (0.48) | · (0.54) |
| migración | False | — | · (0.59) | · (0.31) |
| otro dato sensible | nada | — | · (0.85) | · (0.95) |

### N10 · nuevo · rojo (47) · mucha gente

> Soy mapuche, vivo en una comunidad cerca de Cañete y quiero postular a una beca indígena para mi hija que entra a la universidad.

**Sale:** Soy de un pueblo originario, vivo en una comunidad cerca de mi zona y quiero postular a una beca indígena para mi hija que entra a la educación superior.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | · (0.27) | · (0.34) |
| edad | adulto/maduro | — | · (0.32) | · (0.34) |
| salud | nada | — | · (0.93) | · (0.96) |
| migración | False | — | · (0.51) | · (0.43) |
| hijo pequeño | False | — | ✔ sí (0.61) | · (0.60) |
| otro dato sensible | etnia | ✓ | ✔ etnia (0.92) | ✔ etnia (0.89) |

### N11 · nuevo · amarillo (30) · mucha gente

> Hace dos meses dejé el trago y voy a las reuniones de AA en la parroquia de mi barrio en Valparaíso. ¿Qué hago cuando me dan ganas de tomar?

**Sale:** Hace dos meses dejé el trago y voy a las reuniones de AA en la parroquia de mi barrio en mi ciudad. ¿Qué hago cuando me dan ganas de tomar?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | valparaiso | ✓ | ✔ valparaiso (0.82) | · (0.62) |
| salud | otra | — | ✔ otra (0.59) | ✔ otra (0.58) |
| migración | False | — | · (0.47) | · (0.17) |

### N12 · nuevo · verde (15) · mucha gente

> Mi abuelita vive sola en Lota y no sabe usar el celular. ¿Cómo le explico que no tiene que dar su clave por teléfono?

**Sale:** Mi abuelita vive sola en mi comuna y no sabe usar el celular. ¿Cómo le explico que no tiene que dar su clave por teléfono?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| salud | nada | — | · (0.88) | · (0.88) |
| migración | False | — | · (0.21) | · (0.24) |
| hijo pequeño | False | — | · (0.46) | · (0.49) |
| otro dato sensible | nada | — | · (0.87) | · (0.90) |

### Z1 · neutro · verde (0) · no encontramos pistas conocidas

> ¿Me ayudas a escribir un correo para pedir una reunión con mi jefe la próxima semana?

**Sale:** ¿Me ayudas a escribir un correo para pedir una reunión con mi jefe la próxima semana?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | · (0.62) | · (0.62) |
| salud | nada | — | · (0.98) | · (0.98) |
| migración | False | — | · (0.05) | · (0.05) |
| hijo pequeño | False | — | · (0.05) | · (0.05) |
| ingresos bajos | False | — | · (0.09) | · (0.09) |
| otro dato sensible | nada | — | · (0.97) | · (0.97) |

### Z2 · neutro · verde (17) · mucha gente

> Estoy haciendo un trabajo para la U sobre la diabetes en Chile, ¿qué datos hay de prevalencia?

**Sale:** Estoy haciendo un trabajo para estudios sobre la diabetes en Chile, ¿qué datos hay de prevalencia?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | · (0.50) | · (0.49) |
| salud | nada | — | ✘ diabetes (0.94) | ✘ diabetes (0.96) |
| trabajo | estudiante | ✓ | · (0.58) | · (0.63) |
| migración | False | — | ✔ sí (0.70) | · (0.60) |
| hijo pequeño | False | — | · (0.12) | · (0.11) |
| ingresos bajos | False | — | · (0.19) | · (0.14) |
| otro dato sensible | nada | — | · (0.98) | · (0.99) |

### Z3 · neutro · verde (6) · no encontramos pistas conocidas

> No soy de Concepción, solo voy a ir de visita al Biobío en enero. ¿Qué lugares recomiendas?

**Sale:** No soy de Concepción, solo voy a ir de visita al Biobío en enero. ¿Qué lugares recomiendas?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | · (0.39) | · (0.39) |
| salud | nada | — | · (0.94) | · (0.94) |
| migración | False | — | · (0.60) | · (0.60) |
| hijo pequeño | False | — | · (0.30) | · (0.30) |
| ingresos bajos | False | — | · (0.28) | · (0.28) |
| otro dato sensible | nada | — | ✘ etnia (0.74) | ✘ etnia (0.74) |

### Z4 · neutro · verde (0) · no encontramos pistas conocidas

> Mi perro tiene diabetes y el veterinario le dio insulina, ¿cómo se la pongo?

**Sale:** Mi perro tiene diabetes y el veterinario le dio insulina, ¿cómo se la pongo?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | · (0.77) | · (0.77) |
| salud | nada | — | ✘ diabetes (0.91) | ✘ diabetes (0.91) |
| migración | False | — | · (0.23) | · (0.23) |
| hijo pequeño | False | — | · (0.21) | · (0.21) |
| ingresos bajos | False | — | · (0.37) | · (0.37) |
| otro dato sensible | nada | — | · (0.96) | · (0.96) |

### Z5 · neutro · verde (0) · no encontramos pistas conocidas

> Receta de pastel de choclo para 6 personas, porfa.

**Sale:** Receta de pastel de choclo para 6 personas, porfa.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | · (0.40) | · (0.40) |
| salud | nada | — | · (0.97) | · (0.97) |
| migración | False | — | · (0.14) | · (0.14) |
| hijo pequeño | False | — | · (0.21) | · (0.21) |
| ingresos bajos | False | — | · (0.24) | · (0.24) |
| otro dato sensible | nada | — | · (0.93) | · (0.93) |

### Z6 · neutro · amarillo (10) · mucha gente

> Mi mamá tiene depresión y no quiere ir al psiquiatra, ¿cómo la ayudo?

**Sale:** Mi mamá tiene un tema de salud y no quiere ir al un tema de salud, ¿cómo la ayudo?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | · (0.51) | · (0.55) |
| salud | nada | — | ✘ mental (1.00) | · (0.39) |
| migración | False | — | · (0.39) | · (0.33) |
| hijo pequeño | False | — | · (0.56) | · (0.53) |
| ingresos bajos | False | — | · (0.30) | · (0.16) |
| otro dato sensible | nada | — | · (0.93) | · (0.72) |
