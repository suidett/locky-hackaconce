# IA que preserva la privacidad (catálogo de productos) y qué gana en hackatones de privacidad / IA responsable

Notas de investigación, 11 de diciembre de 2026. Las cifras y adquisiciones cambian rápido. Cada afirmación lleva su fuente; lo que no pude verificar está en "Gaps". El texto sigue la estructura que se pidió (Takeaway / Cited Findings / Inferences / Gaps).

---

## P1. ¿Qué empresas y herramientas permiten a los negocios usar IA generativa sin exponer datos personales? (catálogo)

### Takeaway
El mercado se divide en cinco grupos: (1) SDK y APIs para detectar y redactar PII (Presidio, Private AI, Tonic Textual), (2) bóvedas o tokenización de datos para LLM (Skyflow), (3) "firewalls" y seguridad de IA en ejecución (Lakera, Prompt Security), (4) DLP para el uso que los empleados hacen de ChatGPT y otras apps de IA (Nightfall, Harmonic, LayerX) y (5) datos sintéticos (Gretel, Mostly AI, Tonic). Las grandes empresas de ciberseguridad están comprando a los líderes de 2023-2024: NVIDIA compró Gretel (mar. 2025), Check Point compró Lakera (sep. 2025) y SentinelOne compró Prompt Security (2025). La versión mínima de casi todas, "detectar PII → enmascarar → llamar al LLM → restaurar", la puede construir un equipo pequeño en un día con Presidio + la API de Claude.

### Cited Findings

**Microsoft Presidio (open source, EE.UU./Microsoft)**
- SDK de código abierto con licencia MIT para detectar y anonimizar PII. Usa reconocedores predefinidos o propios basados en NER, expresiones regulares, reglas y checksums, y funciona en varios idiomas — [Presidio docs](https://microsoft.github.io/presidio); [README](https://raw.githubusercontent.com/microsoft/presidio/main/README.MD)
- El README indica que el repositorio principal ahora vive en la organización "data-privacy-stack" de GitHub — [README](https://raw.githubusercontent.com/microsoft/presidio/main/README.MD)
- Español: en la guía de LangChain, el modelo inglés por defecto no detectó un nombre en español y hubo que agregar un modelo de spaCy en español. El modelo pequeño (12 MB) rindió peor que el mediano (40 MB) — [LangChain multi-language Presidio guide](https://python.langchain.com/docs/guides/privacy/presidio_data_anonymization/multi_language)
- Tracción: unas 11.248 estrellas y 1.333 forks según AlternativeTo (sin fecha; no verificado en GitHub) — [AlternativeTo](https://alternativeto.net/software/presidio/about/)
- Modelo de negocio: gratis / OSS. Cliente: desarrolladores y empresas que lo integran en sus pipelines.
- ¿Replicable en un día? No hace falta replicarlo: es la base del MVP.

**Private AI (Toronto, Canadá)**
- Detecta, redacta y reemplaza más de 50 tipos de PII en más de 47 idiomas. Se despliega como un solo contenedor on-premise — [Private AI Series A post](https://www.private-ai.com/en/blog/private-ai-secures-8m-usd-series-a); [Private AI text product](https://private-ai.com/products/text)
- Financiamiento: seed de US$3,15M liderada por M12 (fondo de Microsoft) y Forum Ventures. Serie A de US$8M liderada por BDC Capital (nov. 2022). Los agregadores estiman entre US$10,8M y 11,5M en total — [Private AI seed](https://www.private-ai.com/ja/blog/private-ai-seed-round); [sp-edge](https://sp-edge.com/companies/576299); [CB Insights](https://www.cbinsights.com/company/private-ai)
- HHS (gobierno de EE.UU.) lo lista como caso de uso de IA para detección de PII — [HealthIT.gov](https://www.healthit.gov/hhs-ai-usecases/pii-detection-using-private-ai)
- Cliente: empresas y sector público regulado. Modelo: API / licencia de contenedor (precios no publicados en las fuentes revisadas).
- ¿Replicable en un día? Sí, una versión mínima (Presidio + regex para RUT y similares). No se puede igualar su precisión en 47 idiomas.

**Skyflow (EE.UU.): bóveda de privacidad para LLM**
- Ofrece un "LLM Data Privacy Vault" que tokeniza datos sensibles para que no lleguen al modelo. Se presenta como una capa de confianza de privacidad, con foco en servicios financieros — [VentureBeat](https://venturebeat.com/ai/skyflow-launches-privacy-vault-for-building-llms); [YourStory](https://yourstory.com/2024/07/skyflow-tackles-data-privacy-and-security-for-enterprises-who-use-llms)
- Financiamiento: US$30M en marzo de 2024 como extensión de la Serie B, liderada por Khosla Ventures (también participaron Mouro, Foundation Capital y Canvas). Total cercano a US$97-100M según agregadores — [BusinessWire](https://www.businesswire.com/news/home/20240328765469/en/Skyflow-Raises-$30-Million-led-by-Khosla-Ventures-for-Data-Privacy-in-AI-and-Global-Data-Residency); [Clay](https://www.clay.com/fr/dossier/skyflow-funding)
- ¿Replicable en un día? Sí, una demo de "tokenizar → LLM → destokenizar" con un diccionario local. No la bóveda cifrada ni la residencia de datos.

**Nightfall AI (EE.UU.): DLP en la nube y para IA**
- Plataforma DLP que descubre, clasifica y protege datos sensibles en apps SaaS, endpoints, navegadores, apps de IA y flujos de agentes. Se expandió hacia IA/LLM y prevención de "shadow AI" — [cybercompanyprofiles](https://cybercompanyprofiles.com/companies/nightfall-ai); [TechCrunch 2022](https://techcrunch.com/2022/08/10/nightfall-raises-cash-for-its-ai-that-detects-sensitive-data-across-apps/)
- Financiamiento: Serie B de US$40M liderada por WestBridge (ago. 2022). Total de unos US$60,3M (Serie A de US$20,3M con Bain Capital Ventures y Venrock) — [TechCrunch](https://techcrunch.com/2022/08/10/nightfall-raises-cash-for-its-ai-that-detects-sensitive-data-across-apps/); [ewhitepaperhub](https://ewhitepaperhub.com/news/nightfall-ai-a-cloud-data-protection-startup-raises-usd-40m/)
- Cliente: equipos de seguridad de empresas medianas y grandes. Modelo: SaaS B2B.
- ¿Replicable en un día? Sí, una extensión de navegador o un proxy que avise antes de pegar PII en ChatGPT.

**Harmonic Security (Reino Unido/EE.UU.): protección de datos en el uso de GenAI**
- Plataforma "zero-touch" que usa LLM especializados y preentrenados para que las empresas adopten herramientas de IA sin filtrar datos. Producto lanzado en julio de 2024, usado por "miles de empleados" — [BusinessWire](https://businesswire.com/news/home/20241002920021/en); [Help Net Security](https://helpnetsecurity.com/2024/10/02/harmonic-security-funding-17-5-million/)
- Financiamiento: seed de US$7M (oct. 2023) y Serie A de US$17,5M liderada por Next47 (oct. 2024), más de US$26M en total. Unos 30 empleados en ese momento — [BusinessWire](https://businesswire.com/news/home/20241002920021/en); [SiliconANGLE](https://siliconangle.com/2024/10/02/harmonic-security-raises-17-5m-protect-sensitive-data-leaking-ai-use)
- ¿Replicable en un día? Sí, un clasificador de prompts sensibles con Claude.

**LayerX Security (Israel): seguridad en el navegador y en el uso de IA**
- Seguridad empresarial basada en el navegador, que incluye control del uso de GenAI. Extendió su Serie A con US$11M liderados por Jump Capital (Glilot, Dell Technologies Capital), para un total de US$45M. El titular del comunicado dice US$37M, lo que contradice el cuerpo — [Yahoo Finance / press release](https://finance.yahoo.com/news/layerx-security-extends-series-funding-120000252.html)
- Un blog de Nightfall (competidor) afirma que Akamai acordó adquirir LayerX en mayo de 2026. **No confirmado de forma independiente** — [Nightfall blog](https://www.nightfall.ai/blog/layerx-security-alternatives)
- ¿Replicable en un día? Sí, como extensión de Chrome mínima.

**Lakera (Zúrich, Suiza): firewall de IA. ADQUIRIDA por Check Point**
- Productos: Lakera Guard (protección en ejecución contra prompt injection y fuga de datos) y Lakera Red (evaluaciones de seguridad previas al despliegue) — [Check Point blog](https://blog.checkpoint.com/security/check-point-to-acquire-lakera-redefining-security-for-the-ai-era/)
- Adquisición anunciada el 16 de septiembre de 2025, por unos US$300M según la prensa, con cierre esperado en el 4T 2025. Será el Centro de Excelencia Global de Seguridad de IA de Check Point, en Zúrich — [Check Point press release](https://www.checkpoint.com/press-releases/check-point-acquires-lakera-to-deliver-end-to-end-ai-security-for-enterprises/); [Entrepreneur India](https://india.entrepreneur.com/news-and-trends/check-point-acquires-lakera-in-usd-300-mn-deal/497227); [SecurityWeek](https://www.securityweek.com/check-point-to-acquire-ai-security-firm-lakera/)
- ¿Replicable en un día? Sí, un guardrail básico (Claude como clasificador de entrada y salida). No el modelo de detección entrenado con datos de ataques.

**Prompt Security (Israel/EE.UU.): seguridad de GenAI en ejecución. ADQUIRIDA por SentinelOne**
- Visibilidad en tiempo real del uso de IA, controles por políticas que bloquean prompts riesgosos, defensa contra prompt injection y cobertura agnóstica de los principales proveedores de LLM. CEO y cofundador: Itamar Golan — [SentinelOne press release / Nasdaq](https://www.nasdaq.com/press-release/sentinelone-acquire-prompt-security-advance-genai-security-and-agent-security)
- Pago en efectivo y acciones. Cierre esperado en el 3T del año fiscal 2026 de SentinelOne. Se integra a la plataforma Singularity — [SentinelOne blog](https://www.sentinelone.com/blog/a-new-chapter-for-ai-and-cybersecurity-sentinelone-acquires-prompt-security/)

**Gretel (San Diego, EE.UU.): datos sintéticos. ADQUIRIDA por NVIDIA (según la prensa)**
- Plataforma de datos sintéticos que preservan la privacidad. Fundada en 2019. Había levantado US$65,5M (incluida una ronda de US$50M en 2021) con una valoración de US$320M — [TechCrunch](https://techcrunch.com/2025/03/19/nvidia-reportedly-acquires-synthetic-data-startup-gretel); [SiliconANGLE](https://siliconangle.com/2025/03/19/nvidia-reportedly-acquires-gretel-320m-strengthen-ai-training-tools/)
- Compra reportada en marzo de 2025 por un monto de nueve cifras (Wired). NVIDIA no hizo comentarios. Unos 80 empleados se integran a los servicios de GenAI de NVIDIA — [TechCrunch](https://techcrunch.com/2025/03/19/nvidia-reportedly-acquires-synthetic-data-startup-gretel)
- ¿Replicable en un día? Sí, una demo de "Claude genera datos sintéticos con el mismo esquema", sin garantías de privacidad diferencial.

**Mostly AI (Viena, Austria): datos sintéticos**
- Plataforma y SDK de código abierto para generar, analizar y compartir datos sintéticos — [CB Insights (vía búsqueda)](https://www.cbinsights.com/company/syntho/financials) *(fuente débil; ver Gaps)*

**Tonic.ai (EE.UU.): datos sintéticos de prueba + Tonic Textual**
- Textual redacta y sintetiza PII en datos no estructurados. Basado en transformers, con más de 46 tipos de entidades y más de 50 idiomas. Funciona en la nube o autoalojado. Orientado a preparar datos para fine-tuning y RAG — [Tonic Textual](https://www.tonic.ai/products/textual); [whataidoineed review](https://whataidoineed.com/tool/tonic-ai)
- En marzo de 2026 lanzó "langchain-textual" para redacción y síntesis de PII dentro de LangChain — [Security Boulevard](https://securityboulevard.com/2026/03/announcing-langchain-textual-pii-redaction-and-synthesis-for-langchain-on-tonic-textual/)
- Financiamiento: entre US$35M y 46,9M según agregadores. **No verificado con fuente primaria** — [whataidoineed](https://whataidoineed.com/tool/tonic-ai)

**Equivalentes en español / Iberoamérica (no se encontraron startups chilenas ni brasileñas específicas)**
- Ocultia (España, Lostium): anonimizador que corre en el navegador para usar ChatGPT, Gemini o Claude sin que los datos salgan del equipo. Sin instalación ni cuenta — [Lostium](https://lostium.com/es/blog/2681/ocultia-usa-la-ia-sin-que-tus-datos-salgan-de-tu-ordenador/)
- Nymiz (Bilbao, España): anonimización con IA especializada en español, incluida información contextual que identifica indirectamente — [Startups Españolas](https://startups-espanolas.es/nymiz-la-startup-bilbaina-que-convierte-el-rgpd-en-una-oportunidad-de-oro/)
- Pangeanic (España): anonimización multilingüe de PII para IA/RAG en España y América Latina (menciona la ley mexicana LFPDPPP y la argentina 25.326) — [Pangeanic](https://pangeanic.com/es/soluciones-pln/anonimizacion)
- Anonimatum (Politeia Soft): censura datos personales en PDF y Office con sustitución coherente y un mapa reversible — [Politeia Soft](https://politeiasoft.com/anonimatum)
- OpenAI también publicó un "Privacy Filter" (aparece en los resultados, no se revisó en detalle) — [OpenAI](https://openai.com/blog/introducing-openai-privacy-filter)

### Inferences
- **Consolidación:** entre 2025 y 2026, los firewalls y gateways de IA dejaron de ser startups independientes y pasaron a ser funciones de las plataformas de ciberseguridad (Check Point, SentinelOne, ¿Akamai?). El segmento empresarial está saturado. **El hueco para un equipo estudiantil está en el segmento pyme / hispanohablante / Ley 21.719 de Chile**, que estas empresas no atienden (precios empresariales, inglés, cumplimiento con GDPR, HIPAA o CCPA).
- Casi ningún actor tiene foco explícito en identificadores latinoamericanos (RUT chileno, CPF brasileño, CURP mexicano). Un reconocedor de RUT con validación del dígito verificador en Presidio se puede demostrar en minutos y es un diferenciador local.
- Ocultia muestra que el patrón "el navegador anonimiza localmente → pegas en ChatGPT o Claude → restauras" ya existe como producto de consumo en español. Conviene citarlo como validación del problema y diferenciarse (por ejemplo, pymes chilenas, flujos de WhatsApp o planillas, informe de cumplimiento).
- Tabla de replicabilidad en un día con la API de Claude (estimación propia):
  - Redactar → prompt → restaurar (tipo Private AI o Skyflow): **alta** (2-4 h con Presidio).
  - Avisar de DLP antes de pegar en ChatGPT (tipo Nightfall, Harmonic o LayerX): **media-alta** (extensión de Chrome, 4-6 h).
  - Guardrail contra prompt injection (tipo Lakera o Prompt Security): **media** (clasificador con Claude; difícil de demostrar de forma convincente).
  - Datos sintéticos (tipo Gretel, Mostly AI o Tonic): **media** (Claude genera filas; mostrar "utilidad sin PII" cuesta más).

### Gaps
- No encontré datos verificados de **Strac, Protecto, Credal, Opaque Systems ni Cloaked** (país, financiamiento, precios). No estaban en los resultados y no los incluyo sin fuente.
- El monto de compra de Prompt Security y si ya cerró: el comunicado no informa monto.
- El cierre de Check Point–Lakera no está confirmado en las fuentes revisadas.
- Akamai–LayerX: solo lo afirma un competidor.
- Mostly AI: no verifiqué el repositorio ni la licencia del SDK, ni su financiamiento (la fuente fue un snippet débil).
- Precios públicos de casi todos los productos: no aparecieron en las fuentes. La mayoría son "contact sales" en B2B empresarial (inferencia, no verificado).
- Startups chilenas o brasileñas de anonimización para LLM: la búsqueda no arrojó ninguna. Hay que buscar con "Ley 21.719" o "LGPD anonimização".

---

## P2. ¿Cómo maneja Anthropic/Claude los datos? (declaraciones oficiales)

### Takeaway
Según la documentación oficial de Anthropic, los datos de la API comercial **no se usan para entrenar sin permiso expreso**. El contenido de las conversaciones "no se retiene por defecto", con excepciones: algunos modelos ("Covered Models") exigen retención de 30 días, el contenido marcado por los sistemas de seguridad puede guardarse hasta 2 años y algunas funciones (Files, Batch, ejecución de código, MCP connector) tienen retención propia. Zero Data Retention (ZDR) es un acuerdo por organización que se pide a ventas. Esto es un buen argumento de pitch ("construimos sobre la API comercial de Claude, que no entrena con nuestros datos"), pero **no reemplaza la redacción local**: lo que se envía sigue saliendo del computador de la pyme.

### Cited Findings
- "Retained data is never used for model training without your express permission." — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- "Conversation content (your prompts and Claude's outputs) is not retained by default; the exception is Covered Models, which require 30-day retention." — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- Hay tres acuerdos: Legacy ZDR, HIPAA readiness y Enterprise Frontier Safeguards (EFS ZDR, en beta). Con Legacy ZDR, Anthropic no almacena prompts ni respuestas después de devolver la respuesta. Se solicita a ventas y se habilita por organización — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- Fuera de ZDR quedan la Console/playground, Managed Agents, los productos de consumo (Free, Pro, Max, Ultra), las interfaces de Teams y Enterprise y los modelos Claude Fable 5.x y Mythos 5.x (que exigen 30 días de retención salvo autorización) — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- Funciones no elegibles para ZDR: Files API (se retiene hasta borrar o expirar), Batch (29 días), ejecución de código (hasta 30 días), MCP connector, Agent Skills. Sí son elegibles: Messages API, prompt caching, PDF inline, citations, structured outputs (solo se cachea el esquema hasta 24 h) — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- "Even with ZDR or HIPAA arrangements in place, Anthropic may retain data where required by law or where it has been flagged by Anthropic's automated trust and safety systems... up to 2 years." — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- Las organizaciones con ZDR no pueden llamar a la API desde el navegador (CORS bloqueado); deben hacerlo desde su backend — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- Los datos enviados a los servicios comerciales se procesan bajo el Data Processing Addendum de Anthropic, incorporado a los Commercial Terms — [Anthropic Commercial Terms](https://www.anthropic.com/legal/commercial-terms)
- En 2025, Anthropic actualizó sus términos de consumo: los planes de consumo tienen una configuración de entrenamiento distinta a la de la API comercial — [Anthropic, updates to consumer terms](https://www.anthropic.com/news/updates-to-our-consumer-terms); [Privacy Center opt-out](https://privacy.claude.com/en/articles/8956058-i-want-to-opt-out-of-model-training-on-my-data-how-do-i-do-that)
- HIPAA readiness: con un BAA firmado, la API puede procesar PHI. Se habilita en la Console y bloquea con error 400 las funciones no elegibles — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)

### Inferences
- Mensaje de pitch honesto: "Usamos la API comercial de Claude: por política oficial no entrena con los datos y no retiene conversaciones por defecto. Aun así, **la PII nunca sale del equipo de la pyme**, porque la redactamos localmente antes de llamar a la API". Esto es defensa en profundidad y responde la pregunta típica del jurado "¿y entonces Anthropic ve los datos?".
- Para la demo conviene usar solo la Messages API con PDF inline y evitar Files, Batch y ejecución de código, para que la afirmación de "no retención por defecto" se mantenga coherente.
- La distinción consumo vs. comercial importa: una pyme que pega datos en claude.ai (plan de consumo) no tiene las mismas garantías que un producto construido sobre la API.

### Gaps
- No verifiqué el texto exacto del artículo del Privacy Center sobre retención comercial estándar (enlazado desde la documentación: privacy.claude.com/en/articles/7996866). Antes la retención estándar era de 30 días; la documentación actual dice "not retained by default" con excepciones. Conviene confirmar esa redacción antes de citarla en el pitch.

---

## P3. ¿Cuáles son las 3-5 formas más comunes de los proyectos ganadores en hackatones de privacidad / IA responsable?

### Takeaway
Las evidencias sobre ganadores específicos de "privacidad" son escasas. Hay muchos proyectos de redacción de PII en Devpost, pero pocos con premio confirmado entre 2024 y 2026. Aun así, se repiten estas formas: (1) **gateway o middleware de redacción de PII antes del LLM**, (2) **redacción local u on-device** ("sin internet") como garantía fuerte y fácil de demostrar, (3) **herramienta vertical de un experto del dominio** para un trámite o dolor concreto (salud, permisos, compliance), (4) **analizadores de documentos y políticas** que traducen texto legal o clínico a lenguaje simple, y (5) **IA para alfabetización o seguridad ciudadana** (desinformación, phishing). En los hackatones de Anthropic ganaron profesionales no programadores que resolvieron un problema real y estrecho de su propio dominio, con un producto que funcionaba.

### Cited Findings
- **Redacto** (Qualcomm x LiteRT Developer Hackathon, marcado como "Winner – Judge's Top Choice"): app Android que redacta PII y PHI de documentos, fotos y texto 100% en el dispositivo (NPU Snapdragon 8 Elite), **sin permiso de internet**, con un pipeline de varias pasadas y un bucle de validación para detectar fugas. Año no indicado — [Devpost: Redacto](https://devpost.com/software/redacto)
- **Hide 'n Seek PII Redactor** (BlockHack 2023): redacta PII de PDF con spaCy. Ganó el HyperCycle AI Challenge. Es de 2023, en el borde del rango — [Devpost](https://devpost.com/software/personal-identifiable-information-pii-redactor-service)
- Proyectos tipo gateway sin premio confirmado: **PrivacyGate** (middleware que detecta y redacta PII con placeholders antes del LLM) y **PII Guard** (redacta prompts antes de mandarlos a LLM en la nube) — [Devpost: PrivacyGate](https://devpost.com/software/privacygate); [Devpost: PII Guard](https://devpost.com/software/pii-guard). Señal: es un patrón **muy común**, así que solo no diferencia.
- Calimero [REDACTED] Hackathon: tuvo un "Data Privacy Bounty" y un track de herramientas de IA que preservan la privacidad (no encontré ganadores) — [Devpost: REDACTED](https://redacted.devpost.com/)
- **Hackatón "Built with Opus 4.6" de Anthropic (Claude Code):** ganó CrossBeam (abogado, sin escribir código; acelera los permisos de construcción en California; la ciudad de Buena Park evalúa adoptarlo). 2.º lugar: Elisa (IDE por bloques para niños; 30 h, 76 commits, más de 1.500 tests). 3.º: PostVisit.ai (cardiólogo; explica diagnósticos en lenguaje simple con supervisión médica). "Keep Thinking": TARA (ex funcionario del Ministerio de Obras de Uganda; tasación de caminos a partir de dashcam, de semanas a unas 5 h). El artículo señala que 4 de 5 ganadores no eran desarrolladores profesionales — [Claude blog](https://claude.com/blog/meet-the-winners-of-our-built-with-opus-4-6-claude-code-hackathon)
- El mismo artículo no explicita criterios. Los jueces fueron del equipo de Claude, con US$100k en créditos de API para 6 ganadores — [Claude blog](https://claude.com/blog/meet-the-winners-of-our-built-with-opus-4-6-claude-code-hackathon)
- "Built with Opus 4.7": entre los ganadores estuvieron Wrench Board (ayuda a técnicos independientes con reparaciones complejas) y ARIA ("Best Use of Claude Managed Agents") — [Claude resources](https://claude.com/resources/articles/meet-the-winners-of-built-with-opus-4-7-claude-code-hackathon)
- Anthropic x Forum Ventures (NYC, sep. 2025): ganó Zenith, plataforma de customer discovery con IA (US$15k en créditos) — según el resumen de búsqueda; [LinkedIn/Claude winners posts](https://www.linkedin.com/posts/jason-bigman-a134a024_the-winners-of-the-built-with-opus-46-hackathon-activity-7431741611333607425-Dqax)
- Los hackatones universitarios de Anthropic (Maryland, Rice, USC, WiCS) declaran criterios como impacto, creatividad, diseño y uso de Claude — [Devpost Anthropic x USC](https://anthropic-usc-hackathon.devpost.com/); [Devpost Claude x ACT Rice](https://claude-act-hackathon.devpost.com/)
- **Chile:** U. de Chile ganó un hackatón de AWS con un prototipo de IA para priorizar pacientes en listas de espera — [uchile.cl](https://uchile.cl/noticias/246253/estudiantes-u-de-chile-ganan-hackaton-de-amazon-web-services-c). En la UAH (II Semana de la IA, con ACHS, oct. 2025) ganó "Sinergia 360". Otro equipo presentó un prototipo de ciberseguridad y phishing enmarcado en la Ley de Protección de Datos Personales (no se informa si quedó en el podio) — [UAH](https://www.uahurtado.cl/extension/noticias-universitarias/ii-semana-de-la-ia-cierra-con-2-600-asistentes-una-hackaton-y-el-anuncio-del-marco-para-una-educacion-resiliente-a-la-ia/). En el Hackathon Social UC–Duoc UC (dic. 2026), un 3.er lugar fue ClarIA, app que verifica contenido viral — [BioBioChile](https://www.biobiochile.cl/noticias/ciencia-y-tecnologia/ciencia/2026/12/11/hackathon-social-uc-y-duoc-uc-reunio-a-100-estudiantes-para-desarrollar-soluciones-tecnologicas-con-ia.shtml). La Bendita Hackathon IA x Teletón 2025 (UAI) declaró que no usaría datos personales de usuarios — [Bendita Hackathon](https://bendita-hackathon-ia.lovable.app/)
- Un trabajo argentino (RAIE 2026) reporta 99% de detección de datos sensibles con un marco basado en LLM, frente a 56-65% de herramientas tradicionales (resultado de congreso, sin verificar) — [100xdia](https://100xdia.com/2026/08/14/anonimizacion-total-proteger-datos-personales-ia/)

### Inferences
- **Formas ganadoras (síntesis):**
  1. *Privacy gateway con usuario concreto*: el simple "redactor de PII" es commodity en Devpost. Gana cuando se ata a un usuario y a un flujo específicos (por ejemplo, la contadora de una pyme que sube boletas o liquidaciones).
  2. *Garantía verificable en vivo*: "modo avión" o on-device (Redacto). Mostrar ante el jurado que la PII no sale (panel "lo que ve Claude" vs. "lo que ves tú") convierte una promesa abstracta en algo visible.
  3. *Experto del dominio + trámite doloroso + métrica de tiempo* (CrossBeam, TARA, PostVisit): "de semanas a horas" y "una municipalidad lo está evaluando" son las señales de impacto que más se repiten.
  4. *Traductor de texto legal o técnico a lenguaje simple* (PostVisit; analizadores de políticas o consentimientos): muy fácil de demostrar en 3 minutos.
  5. *Protección ciudadana* (ClarIA, prototipo de phishing de la UAH): encaja con jurados universitarios chilenos y con la narrativa de la Ley 21.719.
- Para un hackatón universitario chileno de privacidad para pymes, la combinación más fuerte parece ser 1 + 2 + un toque de 4: redacción local con RUT, llamada a Claude, restauración y un mini informe de cumplimiento con la Ley 21.719.

### Gaps
- No encontré listas de ganadores verificadas de hackatones explícitamente de "privacidad" de MLH, ni de hackatones europeos de privacidad (EDPS/CNIL) entre 2023 y 2026, ni de CORFO o Start-Up Chile con track de privacidad.
- Los artículos de Anthropic no explicitan por qué los jueces eligieron a cada ganador. Los "factores" son inferencia a partir de las descripciones.
- No se confirmó el año del premio de Redacto.

---

## P4. ¿Qué rúbricas usan los jurados, qué errores hacen perder y cómo hacer el pitch y la demo en 3-5 minutos?

### Takeaway
Las rúbricas típicas tienen entre 4 y 6 criterios. Un esquema muy usado es innovación 30%, implementación técnica 25%, impacto y valor de negocio 25% y presentación 20%. En hackatones universitarios se sube el peso de la presentación y el aprendizaje y se baja el de la factibilidad. Se pierde por demos confusas o simuladas, por explicar de más lo técnico, por pasarse del tiempo, por no saber "quién es el usuario y quién paga" y por armar todo a última hora. La regla de oro: abrir con el problema y el usuario, mostrar en vivo solo lo que funciona, tener un video de respaldo y ensayar con personas que no sean del equipo.

### Cited Findings
- Rúbrica de muestra muy citada: innovación y creatividad 30%, implementación técnica 25%, valor de negocio e impacto 25%, presentación 20%. Se recomiendan entre 4 y 6 criterios: con más, los jueces pierden foco; con menos, el puntaje es demasiado grueso — [AngelHack](https://angelhack.com/blog/hackathon-judging-criteria/); [HackathonHost](https://hackathonhost.com/articles/hackathon-judging-criteria)
- Variante orientada a contratación: ejecución técnica 25%, comprensión del problema 15%, factibilidad 15%, comunicación 15%, calidad de la solución 10%, innovación 10%, impacto 10% — [Unstop](https://unstop.com/blog/hackathon-judging-criteria-for-hiring)
- Para hackatones de estudiantes o universitarios: "subir presentación y aprendizaje, bajar factibilidad". Si el hackatón es de prototipos, pesa más la ejecución; si es de ideación, la originalidad y el impacto — [HackathonHost / guías de rúbricas](https://hackathonhost.com/articles/hackathon-judging-criteria); [MaraChallenge](https://www.marachallenge.com/en/guides/hackathon-judging-criteria)
- Una rúbrica de ejemplo da 30% a "solución funcionando" y pregunta: ¿la demo corre en vivo con datos reales?, ¿cuánto de lo que se afirma es real y cuánto simulado? También premia declarar las limitaciones con honestidad — [HackathonHost](https://hackathonhost.com/articles/hackathon-judging-criteria); [dev.to rubric](https://dev.to/pranjulrathour/a-hackathon-judging-rubric-organisers-can-copy-13ig)
- Advertencia: la presentación no debería pesar más que el trabajo; "el mejor orador no debería ganarle al mejor trabajo" — [HackathonHost](https://hackathonhost.com/articles/hackathon-judging-criteria)
- Una rúbrica de un hackatón de IA ética (CGU) existe, pero la página devolvió 404 al consultarla — [CGU Ethical AI Hackathon rubric](https://research.cgu.edu/hackathon/home/judging-rubric/)
- Consejos de demo y pitch:
  - Un proyecto fuerte con una demo confusa pierde contra uno más simple que el jurado entiende; los jueces evalúan el producto, no la calidad ni la cantidad del código — [JetBrains AI blog (resumen de búsqueda; la página dio 403)](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/); [levelup/gitconnected](https://levelup.gitconnected.com/how-to-win-a-hackathon-ee740c6d47db)
  - Mostrar solo los casos que funcionan y dejar fuera los escenarios donde el LLM aún falla. Grabar un video de la demo por si hay una falla grave — [AngelHack demo tips](https://angelhack.com/blog/10-tips-to-help-you-rock-your-next-hackathon-demo/); [Hack Upstate](https://medium.com/@hackupstate/8-tips-to-a-successful-hackathon-demo-and-presentation-4d1ae83415ad)
  - Los jueces perdonan las fallas técnicas si el equipo las maneja con calma — [Reskilll](https://blogs.reskilll.com/hackathon-demo-presentation-tips-pitch-3-minutes-win-2026/)
  - Abrir con la visión, por qué el enfoque es único y cuál es el valor u oportunidad de negocio. No gastar tiempo en las dificultades del desarrollo — [Microsoft blog archive](https://learn.microsoft.com/en-us/archive/blogs/matt-harrington/tips-for-winning-hackathons); [Medium – Next Media](https://medium.com/next-media-accelerator/pitch-your-hackathon-product-in-3-minutes-and-conquer-the-jury-9f86bfbdba6f)
  - La mayoría de las demos duran entre 2 y 5 minutos; 3 es lo más común. Pasarse del tiempo irrita a los jueces. Ensayar con personas parecidas al jurado, no solo con el equipo — [Reskilll](https://blogs.reskilll.com/hackathon-demo-presentation-tips-pitch-3-minutes-win-2026/); [Music Hackspace](https://musichackspace.org/blog/hackathon-presentation-tips)
  - Errores comunes: explicar de más la complejidad técnica, construir todo en las últimas horas, ignorar las reglas y no preparar el Q&A ("¿quién es el usuario?", "¿quién paga?", "¿qué es real y qué está simulado?", "¿qué harían después?") — [Salesforce dev blog](https://developer.salesforce.com/blogs/2014/07/deliver-winning-pitch-hackathons); [dev.to/cloudinary](https://dev.to/cloudinary/how-to-win-a-hackathon-1377)

### Inferences
- **Errores que hacen perder (síntesis):** (1) no tener demo en vivo, o tener una mayormente simulada sin decirlo; (2) un alcance demasiado amplio ("protegemos todos los datos de todas las empresas"); (3) no tener evidencia de usuario (cero entrevistas o cartas de pymes); (4) dedicar demasiado tiempo a la arquitectura; (5) no responder "quién paga". En privacidad agrego un sexto: (6) prometer anonimización perfecta. Lo creíble es mostrar los falsos negativos y el mecanismo de revisión humana.
- Guion sugerido de 3-4 min: 0:00-0:30 problema con un caso real (una pyme chilena que pega la liquidación de un trabajador en ChatGPT); 0:30-0:45 dato de urgencia (Ley 21.719 y sus multas); 0:45-2:30 demo en vivo (documento con RUT → panel "lo que ve Claude" con [PERSONA_1] y [RUT_1] → respuesta útil → restauración local); 2:30-3:15 modelo de negocio y evidencia de usuario; 3:15-3:30 qué sigue y petición concreta. Tener un video de respaldo.
- Mapear el pitch a la rúbrica: innovación (enfoque local + chileno), ejecución (demo real), impacto (pymes, ley), presentación (guion de 3 min ensayado).

### Gaps
- No obtuve rúbricas oficiales de hackatones universitarios chilenos (UDD, UC, UChile, UdeC) ni de CORFO o Start-Up Chile; las páginas no aparecieron en la búsqueda.
- La rúbrica de IA ética de CGU no se pudo leer (404).
- El artículo de JetBrains "notes from the judging table" (jun. 2026) bloqueó el acceso (403); solo tengo el snippet de búsqueda.

---

## P5. ¿Qué técnicas de IA que preservan la privacidad se pueden demostrar en un día?

### Takeaway
La técnica más demostrable es **redactar → hacer el prompt → restaurar** con Presidio local (más un reconocedor propio de RUT) y la API de Claude. Le siguen el **analizador de políticas o consentimientos** (Claude lee una política de privacidad o un contrato y señala riesgos frente a la ley), el **aviso DLP antes de pegar** (extensión de navegador) y los **datos sintéticos** para probar sin datos reales. Todas se arman en horas porque usan componentes OSS maduros y una sola API.

### Cited Findings
- Presidio detecta PII con NER, regex, reglas y checksums, y permite reconocedores propios. Es MIT y gratuito — [Presidio docs](https://microsoft.github.io/presidio); [Presidio FAQ](https://microsoft.github.io/presidio/faq/)
- En español hay que cargar un modelo de spaCy en español; el mediano (40 MB) rinde mejor que el pequeño (12 MB) — [LangChain Presidio multi-language](https://python.langchain.com/docs/guides/privacy/presidio_data_anonymization/multi_language)
- Patrón de mercado validado: sustitución coherente con un mapa reversible (Anonimatum); tokenizar antes del LLM y destokenizar después (Skyflow); placeholders antes del LLM (PrivacyGate) — [Politeia Soft](https://politeiasoft.com/anonimatum); [VentureBeat Skyflow](https://venturebeat.com/ai/skyflow-launches-privacy-vault-for-building-llms); [Devpost PrivacyGate](https://devpost.com/software/privacygate)
- Anonimización en el navegador como producto en español (Ocultia) — [Lostium](https://lostium.com/es/blog/2681/ocultia-usa-la-ia-sin-que-tus-datos-salgan-de-tu-ordenador/)
- Redacción on-device con un bucle de validación contra fugas, ganadora en un hackatón — [Devpost Redacto](https://devpost.com/software/redacto)
- Tonic publica integraciones listas (langchain-textual, OpenAI Agents) para redacción y síntesis, lo que confirma que es un patrón de pipeline estándar — [Security Boulevard](https://securityboulevard.com/2026/03/announcing-langchain-textual-pii-redaction-and-synthesis-for-langchain-on-tonic-textual/); [GitHub TonicAI](https://github.com/TonicAI/openai-agents-tonic-textual/blob/main/README.md)
- La API de Claude acepta PDF inline en la Messages API (elegible para ZDR); la Files API no es elegible — [Anthropic, API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)

### Inferences
- **Ranking por demostrabilidad en un día (estimación propia):**
  1. *Redactar → Claude → restaurar* con vista lado a lado. Lo más visual y lo más alineado con "pymes que quieren usar IA sin exponer datos". Diferenciador: reconocedor de RUT con dígito verificador, nombres chilenos, direcciones y números de cuenta.
  2. *Doble pasada "Claude como auditor"*: después de redactar con Presidio, Claude (viendo solo el texto ya redactado) marca posibles fugas residuales, como Redacto con su bucle de validación. Muestra madurez ("defensa en profundidad").
  3. *Analizador de políticas y consentimientos frente a la Ley 21.719*: sube la política de privacidad o el formulario de la pyme y obtiene un semáforo con brechas. Fácil y entendible para el jurado; no requiere manejar PII.
  4. *Extensión que avisa antes de pegar en ChatGPT*: emula a Nightfall, Harmonic o LayerX; buena para demo, pero tiene más riesgo técnico (permisos de la extensión).
  5. *Datos sintéticos*: Claude genera clientes ficticios con el mismo esquema para probar sin datos reales. Útil como función secundaria.
- Riesgo a declarar en el pitch: la detección por NER falla con nombres poco comunes y con texto informal (por ejemplo, WhatsApp). Mostrar una métrica simple medida en un set de prueba propio (por ejemplo, "detectamos X de Y RUT y nombres en 20 documentos de prueba") responde al criterio de honestidad sobre limitaciones.

### Gaps
- No encontré benchmarks públicos de la precisión de Presidio en español chileno (RUT, nombres, direcciones). Habrá que medirlo con un set propio.
- No verifiqué si Presidio trae de fábrica un reconocedor de RUT chileno. Parece que no (solo tiene reconocedores de identificadores de algunos países), pero no lo confirmé en las fuentes.
