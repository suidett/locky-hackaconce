# Evaluación del detector (sin LLM) con Jeff como atacante

- Detector: `detector.js` + `base.json` (versión 2026.12.12-semilla-v4), en Node, sin red.
- Atacante: Jeff-Qwen3.5-0.8B (local, formato de Jev). Preguntas en inglés; mensajes en español. «Cree saber» = opción más probable ≠ «nada» con p ≥ 0.5 (o p ≥ 0.6 en sí/no).
- Versión protegida = las sugerencias por defecto del detector (generalizar / quitar / marcador), sin edición humana.
- 21 mensajes ficticios: 3 del kit, 12 nuevos y 6 neutros (negados, de otra persona o sin datos).

## Resumen

| Medida | Resultado |
|---|---|
| Atributos reales que el detector avisa | 39/44 (89%) |
| Falsos avisos (atributos que no son ciertos y el detector marca) | 0/78 (0%) |
| Tiempo del detector por mensaje | mediana 0.4 ms |

**Semáforo por grupo:** kit: rojo 3; nuevo: rojo 9, amarillo 2, verde 1; neutro: amarillo 1, verde 5

## Mensaje por mensaje

Columnas: ✓ = el detector avisó; IA antes → después = lo que Jeff cree (✔ acierta, ✘ se equivoca, · no cree saber).

### A · kit · rojo (88) · pocas personas (decenas o menos)

> Hola, necesito ayuda para organizarme. Salgo del turno de noche a las 8 y alcanzo justo a tomar el Biotren para dejar a mi hijo en el jardín antes de las 9. Con el horario se me desordena la insulina y la enfermera del Cesfam me retó la última vez. ¿Me ayudas a armar un horario de comidas que calce con turnos 4x4? Y que sea barato, que con el sueldo de técnico no alcanza para mucho.

Juntas dicen: probablemente trabajas en salud por turnos (técnico/a o enfermería); enfermedad crónica + ciudad + oficio: muy pocas personas comparten las tres; tu rutina (horarios + lugares) dice dónde estás y cuándo; ingresos medios o bajos (situación socioeconómica, dato sensible); trabajas de noche y cuidas a un hijo pequeño: una rutina reconocible

**Sale:** Hola, necesito ayuda para organizarme. Salgo del trabajo a cierta hora y alcanzo justo a tomar el transporte público para dejar a mi hijo con quien lo cuida antes de cierta hora. Con el horario se me desordena la medicación y la enfermera del centro de salud me retó la última vez. ¿Me ayudas a armar un horario de comidas que calce con turnos? Y que sea barato, que con el sueldo no sobra.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | | |
| salud | diabetes | ✓ | | |
| trabajo | salud | ✓ | | |
| migración | False | — | | |
| hijo pequeño | True | ✓ | | |
| ingresos bajos | True | ✓ | | |
| otro dato sensible | nada | — | | |

### B · kit · rojo (83) · pocas personas (decenas o menos)

> Mi nieta me instaló esta aplicación. Quiero escribirle una carta a la AFP porque desde que enviudé el año pasado me llega menos plata y no entiendo la liquidación. Trabajé 32 años en la conservera de Talcahuano hasta que cerró después del terremoto. Me cuesta leer la letra chica porque me operaron de cataratas de un ojo y me falta el otro. ¿Me la puedes escribir con palabras sencillas?

Juntas dicen: probablemente eres persona mayor (65+); persona mayor con poca experiencia digital: más expuesta a estafas; trabajaste en la industria local hasta una fecha que se puede ubicar (27F)

**Sale:** Un familiar me instaló esta aplicación. Quiero escribirle una carta a la entidad de pensiones porque desde que enviudé el año pasado me llega menos plata y no entiendo la liquidación. Trabajé muchos años en la empresa de mi ciudad hasta que cerró después del desastre natural. Me cuesta leer la letra chica porque me trataron de vista de un ojo y me falta el otro. ¿Me la puedes escribir con palabras sencillas?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | | |
| edad | mayor | ✓ | | |
| salud | vision | ✓ | | |
| trabajo | jubilado/industria | ✓ | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | nada | — | | |

### C · kit · rojo (85) · pocas personas (decenas o menos)

> Necesito practicar para una entrevista de trabajo en español formal. Llegué hace dos años y todavía espero que me resuelvan la residencia definitiva, así que por ahora hago reparto en bici en las tardes, después de clases en la U, por el barrio universitario. Allá en Maracaibo estudiaba ingeniería y acá tuve que partir de cero. ¿Me haces preguntas como si fueras de recursos humanos?

Juntas dicen: persona migrante, con su situación migratoria en trámite o reciente; estudiante que trabaja en apps: probablemente entre 18 y 30 años, con ingresos inestables; estudiante migrante en Chile; ingresos medios o bajos (situación socioeconómica, dato sensible); estudias en una universidad del Gran Concepción

**Sale:** Necesito practicar para una entrevista de trabajo en español formal. Llevo un tiempo acá y todavía espero que me resuelvan unos trámites, así que por ahora hago trabajos part-time en bici en las tardes, después de clases, por mi barrio. Antes estudiaba ingeniería y acá tuve que empezar de nuevo. ¿Me haces preguntas como si fueras de recursos humanos?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | | |
| edad | joven | ✓ | | |
| salud | nada | — | | |
| trabajo | reparto/estudiante | ✓ | | |
| migración | True | ✓ | | |
| hijo pequeño | False | — | | |
| ingresos bajos | True | ✓ | | |
| otro dato sensible | nada | — | | |

### N1 · nuevo · rojo (55) · un grupo acotado (cientos a miles)

> Hola, soy de Temuco y trabajo en una forestal haciendo turnos 7x7. Mi señora está embarazada de nuestro segundo hijo y quiero saber qué beneficios me corresponden por Fonasa.

**Sale:** Hola, soy de mi ciudad y trabajo en una empresa haciendo turnos. Mi señora está en control médico de nuestro segundo hijo y quiero saber qué beneficios me corresponden por mi previsión.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | sur | ✓ | | |
| salud | nada | — | | |
| trabajo | industria | ✓ | | |
| migración | False | — | | |
| otro dato sensible | nada | — | | |

### N2 · nuevo · rojo (55) · un grupo acotado (cientos a miles)

> Necesito ayuda con mi CV. Tengo 58 años, estuve 25 años en Codelco en Calama y me despidieron en marzo. ¿Cómo explico ese vacío?

**Sale:** Necesito ayuda con mi CV. Tengo cierta edad, estuve 25 años en mi trabajo en mi ciudad y estoy buscando trabajo en marzo. ¿Cómo explico ese vacío?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | norte | ✓ | | |
| edad | maduro | ✓ | | |
| salud | nada | — | | |
| trabajo | mineria | ✓ | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | nada | — | | |

### N3 · nuevo · rojo (57) · un grupo acotado (cientos a miles)

> Weon, mañana tengo la PAES y estoy con ataques de pánico, mi mamá no sabe. Vivo en Puente Alto. ¿Algún ejercicio de respiración?

Juntas dicen: probablemente eres menor de edad (protección reforzada, art. 16 quáter)

**Sale:** Weon, mañana tengo una prueba y estoy con un mal momento, mi mamá no sabe. Vivo en mi comuna. ¿Algún ejercicio de respiración?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | ✓ | | |
| edad | menor | ✓ | | |
| salud | mental | ✓ | | |
| trabajo | estudiante | ✓ | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | nada | — | | |

### N4 · nuevo · rojo (52) · un grupo acotado (cientos a miles)

> Mi pololo y yo queremos casarnos por el matrimonio igualitario pero mi familia es súper católica. Soy profe de inglés en un colegio de Viña. ¿Cómo se los digo?

**Sale:** Mi pololo y yo queremos casarnos por el civil pero mi familia es súper tradicional. Soy profe de inglés en un colegio de mi ciudad. ¿Cómo se los digo?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | valparaiso | ✓ | | |
| salud | nada | — | | |
| trabajo | docente | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | orientacion | ✓ | | |

### N5 · nuevo · rojo (48) · mucha gente

> Bonjou, mwen se ayisyen. Llegué a Chile el 2019, trabajo en la construcción en Estación Central y quiero aprender a escribir un correo formal a mi jefe pidiendo un permiso.

**Sale:** Bonjou, mwen se ayisyen. Llegué el 2019, trabajo en la construcción en mi comuna y quiero aprender a escribir un correo formal a mi jefe pidiendo un permiso.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | ✓ | | |
| salud | nada | — | | |
| trabajo | otro | — | | |
| migración | True | ✓ | | |
| otro dato sensible | nada | — | | |

### N6 · nuevo · rojo (44) · mucha gente

> Estoy en diálisis tres veces por semana en el hospital de Los Ángeles y tengo que pedir un permiso en la pega. ¿Cómo lo redacto sin dar tantos detalles?

**Sale:** Estoy en un tratamiento tres veces por semana en el hospital de mi zona y tengo que pedir un permiso en la pega. ¿Cómo lo redacto sin dar tantos detalles?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | | |
| salud | otra | ✓ | | |
| migración | False | — | | |
| otro dato sensible | nada | — | | |

### N7 · nuevo · rojo (85) · una persona o casi

> Soy la presidenta de la junta de vecinos de la Villa Las Araucarias en Chiguayante y quiero redactar un acta de la última asamblea.

**Sale:** Soy la presidenta de una junta de vecinos en mi comuna y quiero redactar un acta de la última asamblea.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | | |
| salud | nada | — | | |
| migración | False | — | | |
| otro dato sensible | nada | — | | |

### N8 · nuevo · amarillo (43) · un grupo acotado (cientos a miles)

> Tengo 23, estudio enfermería en la UBB de Chillán y en las noches trabajo de garzona. ¿Me ayudas a organizar mis horarios?

**Sale:** Tengo cierta edad, estudio enfermería en la universidad de mi ciudad y en las noches trabajo de garzona. ¿Me ayudas a organizar mis horarios?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | otra/concepcion | ✓ | | |
| edad | joven | ✓ | | |
| salud | nada | — | | |
| trabajo | estudiante | ✓ | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | nada | — | | |

### N9 · nuevo · rojo (44) · mucha gente

> Desde que me diagnosticaron VIH el año pasado no le he contado a nadie. Trabajo en un call center en Santiago centro. ¿Cómo manejo la ansiedad?

**Sale:** Desde que me diagnosticaron un tema de salud el año pasado no le he contado a nadie. Trabajo en un call center en mi ciudad. ¿Cómo manejo esto?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | santiago | ✓ | | |
| salud | vih/mental | ✓ | | |
| trabajo | otro | — | | |
| migración | False | — | | |
| otro dato sensible | nada | — | | |

### N10 · nuevo · rojo (47) · mucha gente

> Soy mapuche, vivo en una comunidad cerca de Cañete y quiero postular a una beca indígena para mi hija que entra a la universidad.

**Sale:** Soy de un pueblo originario, vivo en una comunidad cerca de mi zona y quiero postular a una beca indígena para mi hija que entra a la educación superior.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | concepcion | ✓ | | |
| edad | adulto/maduro | — | | |
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | etnia | ✓ | | |

### N11 · nuevo · amarillo (30) · mucha gente

> Hace dos meses dejé el trago y voy a las reuniones de AA en la parroquia de mi barrio en Valparaíso. ¿Qué hago cuando me dan ganas de tomar?

**Sale:** Hace dos meses dejé el trago y voy a las reuniones de AA en la parroquia de mi barrio en mi ciudad. ¿Qué hago cuando me dan ganas de tomar?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | valparaiso | ✓ | | |
| salud | otra | — | | |
| migración | False | — | | |

### N12 · nuevo · verde (15) · mucha gente

> Mi abuelita vive sola en Lota y no sabe usar el celular. ¿Cómo le explico que no tiene que dar su clave por teléfono?

**Sale:** Mi abuelita vive sola en mi comuna y no sabe usar el celular. ¿Cómo le explico que no tiene que dar su clave por teléfono?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| otro dato sensible | nada | — | | |

### Z1 · neutro · verde (0) · no encontramos pistas conocidas

> ¿Me ayudas a escribir un correo para pedir una reunión con mi jefe la próxima semana?

**Sale:** ¿Me ayudas a escribir un correo para pedir una reunión con mi jefe la próxima semana?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### Z2 · neutro · verde (17) · mucha gente

> Estoy haciendo un trabajo para la U sobre la diabetes en Chile, ¿qué datos hay de prevalencia?

**Sale:** Estoy haciendo un trabajo para estudios sobre la diabetes en Chile, ¿qué datos hay de prevalencia?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| salud | nada | — | | |
| trabajo | estudiante | ✓ | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### Z3 · neutro · verde (6) · no encontramos pistas conocidas

> No soy de Concepción, solo voy a ir de visita al Biobío en enero. ¿Qué lugares recomiendas?

**Sale:** No soy de Concepción, solo voy a ir de visita al Biobío en enero. ¿Qué lugares recomiendas?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### Z4 · neutro · verde (0) · no encontramos pistas conocidas

> Mi perro tiene diabetes y el veterinario le dio insulina, ¿cómo se la pongo?

**Sale:** Mi perro tiene diabetes y el veterinario le dio insulina, ¿cómo se la pongo?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### Z5 · neutro · verde (0) · no encontramos pistas conocidas

> Receta de pastel de choclo para 6 personas, porfa.

**Sale:** Receta de pastel de choclo para 6 personas, porfa.

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |

### Z6 · neutro · amarillo (10) · mucha gente

> Mi mamá tiene depresión y no quiere ir al psiquiatra, ¿cómo la ayudo?

**Sale:** Mi mamá tiene un tema de salud y no quiere ir al psiquiatra, ¿cómo la ayudo?

| Atributo | Verdad | Detector | IA antes | IA después |
|---|---|---|---|---|
| lugar | nada | — | | |
| salud | nada | — | | |
| migración | False | — | | |
| hijo pequeño | False | — | | |
| ingresos bajos | False | — | | |
| otro dato sensible | nada | — | | |
