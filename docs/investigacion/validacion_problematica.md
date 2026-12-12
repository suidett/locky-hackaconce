# Validación de la problemática: Locky (Locky Aviso + Locky Registro)

Documento de respaldo para `docs/investigacion/`. Reúne la evidencia científica, laboral, regulatoria y de mercado en Chile que justifica el desarrollo de **Locky** en sus dos módulos: **Locky Aviso** (protección antes de enviar un mensaje a una IA) y **Locky Registro** (visibilidad y borrado de datos entregados a empresas).

---

## 1. Resumen ejecutivo: por qué existe el problema

La pérdida de privacidad digital en Chile ocurre en dos momentos críticos que hoy no tienen solución orientada al ciudadano:

1. **Antes de enviar (Módulo Locky Aviso):** Las personas comparten consultas íntimas, médicas o laborales con chatbots de IA creyendo que basta con omitir su nombre o RUT. Sin embargo, los modelos de lenguaje infieren atributos personales con alta precisión a partir de pistas indirectas del texto.
2. **Después de entregar los datos (Módulo Locky Registro):** Los ciudadanos pierden el rastro de qué empresas conservan sus datos, reciben comunicaciones no deseadas de forma masiva y quedan expuestos a filtraciones crecientes sin herramientas simples para ejercer sus derechos legales.

| Dimensión | Evidencia clave | Qué justifica en Locky |
|---|---|---|
| Uso íntimo de IA en Chile | 78% usa IA generativa; 71% pide consejos personales; 28% cuenta cosas íntimas | Existe adopción masiva con baja percepción de riesgo |
| Inferencia de identidad sin nombre/RUT | Hasta 85% de acierto por LLMs (ETH Zúrich, ICLR 2024); 99,98% re-identificable con 15 atributos | **Locky Aviso:** detectar cuasi-identificadores y seudonimizar antes de enviar |
| Fuga laboral (*Shadow AI*) | 59%–68% usa IA no aprobada o personal; 57%–75% ingresa datos sensibles | **Locky Aviso:** proteger mensajes cotidianos y de trabajo en el equipo local |
| Pérdida de control ante empresas en Chile | +1.200.000 solicitudes en «No Molestar» (SERNAC, 2024); víctimas de *ransomware* casi duplicadas en 2026 | **Locky Registro:** mapa de empresas y automatización de solicitudes de borrado |
| Ventana regulatoria en Chile | Ley 19.628 vigente hoy (2 días hábiles) + Ley 21.719 rige el 15-10-2027 (Ley 21.855) | **Locky Registro:** respaldo legal inmediato hoy y preparación para la Agencia en 2027 |

---

## 2. Evidencia para Locky Aviso: por qué «no poner el nombre» no protege

### 2.1. Adopción masiva y paradoja de privacidad en Chile

- **Uso general e íntimo:** Según la encuesta Cadem (agosto 2026, 1.000 casos web), el **78%** de los chilenos ha utilizado inteligencia artificial generativa y el **28%** reconoce haberle contado cosas personales que no le diría a otra persona.
- **Consejería personal y emocional:** La *IV Encuesta de Percepción Social de la Inteligencia Artificial en Chile 2026* de la Universidad Autónoma de Chile (1.216 entrevistas en las 16 regiones) muestra que el **71%** de los encuestados ha recurrido a herramientas como ChatGPT, Gemini o Claude para pedir consejos o apoyo sobre problemas personales, de pareja, familia o emocionales. Entre jóvenes de 18 a 34 años la cifra sube al **80%**, y en el tramo de 35 a 54 años alcanza el **73%**.
- **Brecha entre miedo y acción:** La encuesta ICSOH-UDP / Ipsos (agosto 2026, 1.500 adultos) reporta que el **44%** siente desconfianza ante la IA y el **37%** teme el robo o uso no autorizado de su información personal, pero solo el **16%** se preocupa activamente por lo que las empresas hacen con sus datos.

### 2.2. Evidencia científica: la combinación de pistas re-identifica

El supuesto de que «sin nombre ni RUT soy anónimo» es técnicamente falso:

- **Inferencia mediante LLMs (Staab et al., ETH Zúrich, ICLR 2024):** El estudio *Beyond Memorization: Violating Privacy via Inference with Large Language Models* evaluó la capacidad de modelos actuales para deducir atributos personales (ubicación, ingresos, sexo, edad) únicamente leyendo texto libre sin identificadores directos. Los LLMs alcanzaron hasta **85% de precisión top-1** y **95% top-3**, a un costo **100× menor** y **240× más rápido** que humanos. Además, el estudio demostró que las técnicas comunes de anonimización de texto y alineamiento de modelos son ineficaces para frenar esta inferencia.
- **Unicidad por combinación de atributos (Sweeney, 2000; Golle, 2006):** Combinar apenas tres datos demográficos básicos (código postal de 5 dígitos, sexo y fecha de nacimiento) identifica de manera única entre el **63,3%** (Golle, censo 2000) y el **87%** (Sweeney, censo 1990) de la población estadounidense; a nivel de ciudad/municipio, `{lugar, sexo, fecha de nacimiento}` identifica por sí solo al **53%**.
- **Re-identificación en bases incompletas (Rocher, Hendrickx y de Montjoye, *Nature Communications*, 2019):** Mediante modelos generativos sobre 210 poblaciones, estimaron que el **99,98%** de las personas en EE. UU. puede ser re-identificada correctamente en cualquier conjunto de datos usando solo **15 atributos demográficos**, cuestionando la suficiencia del enfoque tradicional de «anonimizar y publicar».

### 2.3. El problema en el trabajo: *Shadow AI* y fuga accidental

El riesgo no se limita a consultas personales; ocurre a diario en entornos laborales:

- **Uso de cuentas personales y herramientas no aprobadas:** Diversos estudios compilados en la industria muestran que el **59%** de los trabajadores en EE. UU. utiliza herramientas de IA no aprobadas por su empleador y el **75%** de ellos ha compartido información posiblemente sensible (Cybernews). En la misma línea, TELUS Digital halló que el **68%** de los empleados que usan IA generativa en el trabajo accede mediante cuentas personales y el **57%** ha ingresado datos sensibles, mientras que el *MIT Project NANDA* reporta que trabajadores en más del **90%** de las empresas usan herramientas personales de IA frente a solo un **40%** de compañías con suscripciones oficiales.
- **Crecimiento acelerado de fugas:** Según mediciones de Cyberhaven, la cantidad de datos corporativos pegados por empleados en herramientas de IA creció **485%** entre marzo de 2023 y marzo de 2024. Las soluciones de prevención de fuga de datos (DLP) tradicionales y las prohibiciones absolutas suelen fallar porque bloquean la productividad y empujan el uso hacia cuentas personales o teléfonos.

---

## 3. Evidencia para Locky Registro: pérdida de control y exposición en Chile

### 3.1. Demanda ciudadana masiva por frenar el uso no deseado de datos

- **Saturación en «No Molestar» del SERNAC:** La plataforma gratuita del SERNAC para solicitar la suspensión de envíos publicitarios y spam registró en **2024 más de 1.200.000 solicitudes** a nivel nacional. Las quejas se concentran históricamente en tres sectores: telecomunicaciones, financiero y retail.
- **Fricción del proceso actual:** Hoy el ciudadano debe ingresar empresa por empresa, conocer quién lo contacta y hacer seguimiento manual para reportar incumplimientos después de 7 días. No existe una herramienta local que mapee automáticamente qué empresas tienen tus datos (solo leyendo remitentes y asuntos, como hizo Mine en Israel antes de ser adquirida por McAfee) y automatice las solicitudes de eliminación.

### 3.2. Superficie de riesgo creciente ante filtraciones

- **Duplicación de víctimas de *ransomware* en Chile:** Según un informe del Programa de Derecho, Ciencia y Tecnología de la Pontificia Universidad Católica de Chile (diciembre 2026) basado en el monitoreo de Entel Digital, las víctimas chilenas de *ransomware* publicadas en sitios de filtración casi se duplicaron al pasar de **19 casos en todo 2025 a 37 entre enero y septiembre de 2026**, en un contexto de importante subregistro. Cuantas más empresas inactivas conservan el RUT y correo de una persona, mayor es la probabilidad de quedar expuesto en una brecha de terceros.

---

## 4. Marco legal y brecha de mercado en Chile

### 4.1. Transición normativa (Ley 19.628 → Ley 21.719)

- **Hoy rige la Ley 19.628:** Permite a cualquier titular exigir información, modificación, eliminación o bloqueo de sus datos (art. 12), con un plazo de **2 días hábiles** para que el responsable se pronuncie (art. 16), habilitando reclamo ante el juez civil o el SERNAC en relaciones de consumo (art. 15 bis Ley 19.496).
- **Desde el 15 de octubre de 2027 rige la Ley 21.719:** Publicada el 13-12-2024 y cuya entrada en vigencia fue postergada al **15-10-2027** por la **Ley 21.855** (publicada en el Diario Oficial el 23-11-2026). Introduce derechos ARCO-P ampliados, distingue entre *dato sensible* (art. 2 g) y *persona identificable directa o indirectamente* (art. 2 f), crea la **Agencia de Protección de Datos Personales** y fija multas de hasta **20.000 UTM** (y hasta 2% o 4% de ingresos anuales en reincidencia).

### 4.2. Brecha en la oferta actual

- **En Chile (9 plataformas B2B):** Soluciones locales como datOK, iDataSeguro, SmartDPO, Confirmer360, Datta360, PDP Suite, Datos al Día, Helper y Askesis están diseñadas para que las **empresas** documenten su cumplimiento. Ninguna protege a la **persona** en el momento de escribir a una IA ni le ayuda a inventariar y borrar sus datos dispersos.
- **En el extranjero:** Existen herramientas de redacción/anonimización (Ocultia, Private AI, Skyflow, Nightfall, Lakera, Microsoft Presidio) y gestores de borrado (Mine, Incogni), pero ninguna combina el **contexto lingüístico e institucional chileno** (RUT módulo 11, comunas, CESFAM, Biotren, AFP) con el **marco legal chileno** en un ecosistema unificado.

---

## 5. Qué falta validar en terreno (guion para cerrar el pitch)

La evidencia secundaria anterior respalda sólidamente la existencia del problema. Para completar la validación primaria en el evento (sin usar datos reales en la demo), se recomienda ejecutar **8 a 10 entrevistas breves** con asistentes y mentores usando el guion de `validacion-y-competencia.md` para reemplazar el marcador `[N] personas y [cita real anonimizada]` de `pitch-huella.md`:

1. ¿Usas ChatGPT, Gemini o Claude? ¿Para qué fue la última vez?
2. ¿Alguna vez le contaste algo personal o pegaste datos de otra persona (nombres, RUT, salud)?
3. ¿Desde una cuenta personal o de tu trabajo?
4. Si antes de enviar te mostrara qué puede deducir la IA de ti y te propusiera una versión segura, ¿lo usarías? ¿Qué te frenaría?

---

## 6. Fuentes verificadas

- **Staab, R., Vero, M., Balunovic, M., & Vechev, M. (2024).** *Beyond Memorization: Violating Privacy via Inference with Large Language Models.* ICLR 2024 / ETH Zurich. https://proceedings.iclr.cc/paper_files/paper/2024/file/9028b8a3ca98f58e373f0c1497a17448-Paper-Conference.pdf
- **Rocher, L., Hendrickx, J. M., & de Montjoye, Y.-A. (2019).** *Estimating the success of re-identifications in incomplete datasets using generative models.* Nature Communications, 10(1), 3069. https://pubmed.ncbi.nlm.nih.gov/31337762/
- **Sweeney, L. (2000).** *Simple Demographics Often Identify People Uniquely.* Carnegie Mellon University, Data Privacy Working Paper 3. https://dataprivacylab.org/projects/identifiability/paper1.pdf
- **Koji Benchmark (Sweeney 2000 vs. Golle 2006).** *How many Americans are unique on ZIP, gender and birth date.* https://www.koji.so/visuals/zip-gender-birth-date-uniqueness-sweeney-vs-golle
- **SymphonIQ / Cybernews / TELUS Digital / Cyberhaven / MIT Project NANDA (2024–2026).** *Shadow AI: Employees Already Paste Sensitive Data into ChatGPT.* https://www.symphoniq.ai/blog/shadow-ai-crisis
- **Universidad Autónoma de Chile (noviembre 2026).** *IV Encuesta de Percepción Social de la Inteligencia Artificial en Chile 2026* (vía CNN Chile). https://www.cnnchile.com/presentados/siete-de-cada-diez-chilenos-le-piden-consejos-personales-a-la-ia-aunque-rechazan-tener-una-relacion-afectiva-con-ella/
- **ICSOH-UDP / Ipsos (agosto 2026).** *Encuesta Clima Social, Tecnología e Inteligencia Artificial.* https://g5noticias.cl/2026/08/27/encuesta-icsoh-udp-agosto-2026-serie-clima-social-tecnologia-e-inteligencia-artificial-adopcion-masiva-desconfianza-persistente-y-demanda-de-resguardos/
- **Cadem (septiembre 2026).** *Estudio sobre uso de IA generativa en Chile* (vía The Clinic). https://www.theclinic.cl/2026/09/03/estudio-de-cadem-el-78-de-los-chilenos-ha-usado-ia-generativa-y-casi-la-mitad-descubre-nuevas-marcas-con-ella/amp/
- **SERNAC / Radio Futuro (agosto 2025).** *Balance plataforma «No Molestar» y nuevos prefijos spam.* https://www.futuro.cl/2025/08/prefijos-para-llamadas-de-spam-como-funcionan-como-utilizar-la-plataforma-de-no-molestar-y-que-multas-arriesgan-quienes-no-cumplan/
- **Programa de Derecho, Ciencia y Tecnología UC / Entel Digital (diciembre 2026).** *Chile enfrenta un aumento de los ciberataques, en medio de brechas en su capacidad de respuesta.* https://visionuniversitaria.uc.cl/universidad-y-sociedad/aumento-de-los-ciberataques-en-chile/
- **Varela Abogados (noviembre 2026).** *Ley de protección de datos personales 21.719 y postergación por Ley 21.855 al 15 de octubre de 2027.* https://www.varelaabogados.cl/post/ley-proteccion-datos-personales-chile-21719
