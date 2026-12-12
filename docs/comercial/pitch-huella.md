# Pitch del ecosistema Locky (unos 3 minutos y medio)

Versión del 12-12-2026, con el enfoque de ecosistema: **Locky Aviso** (antes de enviar) y **Locky Registro** (lo que ya entregaste). El detalle está en [../ecosistema-huella.md](../ecosistema-huella.md). Las cifras de resultados vienen de la tabla del README principal; actualícenlas si cambian. Lo que va entre corchetes se completa con la validación del día.

Criterios del jurado: impacto · seguridad y ética · la solución · creatividad · presentación.

---

**[0:00 · Gancho]**
"¿Le has contado a un chatbot algo que no le contarías a nadie? El 28% de los chilenos lo ha hecho (Cadem). Y el 71% le ha pedido consejos personales a una IA, pero solo el 16% se preocupa por lo que las empresas hacen con sus datos. Hoy conversamos con [N] personas y [cita real anonimizada]."

**[0:25 · El problema, en dos momentos]**
"Tu privacidad se pierde en dos momentos. **Antes de enviar:** no basta con no poner tu nombre ni tu RUT. Un estudio de ETH Zúrich mostró que una IA adivina tu ubicación, tu edad o tus ingresos con hasta 85% de acierto solo leyendo lo que escribes. **Después:** tus datos ya están en decenas de empresas a las que les diste tu correo o tu RUT alguna vez, y no sabes cuáles son ni cómo pedir que los borren."

**[0:50 · La solución]**
"Por eso creamos **Locky**, un ecosistema con dos módulos. **Locky Aviso** se pone entre tú y cualquier chatbot. **Locky Registro** encuentra dónde están tus datos y te ayuda a borrarlos con un botón."

**[1:05 · Demo de Locky Aviso, en vivo]**
"Este es uno de los perfiles ficticios del kit. Escribe su pregunta y Locky subraya en vivo lo que lo delata. Al apretar Enviar, una IA atacante intenta adivinar quién es: ciudad, trabajo, salud. Locky distingue dos cosas: el **dato sensible**, como un diagnóstico, y lo que **te hace identificable** en combinación, como la comuna junto con el trabajo. Propone una versión segura que mantiene lo que la pregunta necesita y cambia tus datos por etiquetas. El chatbot responde sobre las etiquetas y tu computador repone tus datos reales. Tú decides siempre: versión segura, editar o enviar igual."

**[2:00 · Demo de Locky Registro, el flujo]**
"Ahora el mismo perfil abre Locky Registro. A partir de los remitentes de su correo, nunca del contenido, Locky arma su mapa de empresas. Cuando un sitio le pide su RUT, Locky le avisa y lo agrega a su registro. Y con un botón genera la solicitud de borrado con su fundamento legal, la envía desde su propio correo y cuenta el plazo. Esto es la fase 2: lo que ven es el flujo con datos ficticios."

**[2:25 · Resultados y límites, con honestidad]**
"Con los tres perfiles del kit, la IA atacante adivinaba 15 de 17 atributos en los mensajes originales y 10 de 17 en las versiones seguras. Locky baja el riesgo, pero no lo elimina: los marcadores son seudonimización, no anonimización, y una IA que conoce tu historial sabe más que nuestro atacante. Por eso Locky informa, no censura. Y no guardamos nada en nuestros servidores: la bóveda se borra al cerrar la sesión."

**[2:55 · Impacto y cierre]**
"Hoy la ley ya te da derecho a pedir que borren tus datos, y la empresa tiene 2 días hábiles para responder. Desde octubre de 2027, con la nueva ley, habrá una Agencia que fiscalice. Locky funciona con las dos y no depende de que las plataformas extranjeras cumplan.
**Locky: antes de enviar, te protege. Después, te ayuda a recuperar lo que ya entregaste.**"

---

## Preguntas probables del jurado

| Pregunta | Respuesta corta |
|---|---|
| La pregunta oficial del track | "Una IA atacante intenta adivinar quién eres, y un diccionario de pistas chilenas (comunas, Cesfam, Biotren) subraya lo indirecto. Te avisamos con un semáforo antes de enviar y te proponemos una versión que protege quién eres sin cambiar lo que preguntas." |
| "¿Encriptan el mensaje?" | "El chatbot no puede leer texto cifrado. Lo seudonimizamos: cambiamos tus datos por etiquetas y los reponemos en la respuesta. El cifrado AES-256 protege la tabla de equivalencias en tu computador." |
| "¿Qué es dato sensible para ustedes?" | "Lo que define la Ley 21.719 en su art. 2 g, una lista cerrada: salud, perfil biológico, biometría, origen étnico, situación socioeconómica, afiliación política o sindical, creencias, vida sexual, orientación sexual e identidad de género. La comuna o el trabajo no son sensibles, pero combinados te hacen identificable (art. 2 f). Por eso tenemos dos avisos distintos." |
| "¿Guardan mis datos?" | "No en nuestros servidores. La bóveda vive en memoria y se borra al cerrar. El registro de Locky Registro se guarda cifrado en tu dispositivo." |
| "¿Cómo saben qué empresas tienen mis datos?" | "Leemos solo remitentes y asuntos del correo, como hacía Mine en Israel, cuya app compró McAfee. Y desde que instalas la extensión, te avisamos cuando un sitio te pide datos." |
| "¿Pueden borrar mis datos por mí?" | "Generamos y enviamos la solicitud desde tu correo y contamos el plazo. Si la empresa no responde, te dejamos listo el reclamo para SERNAC o el tribunal. No demandamos por ti." |
| "¿Quién lo pagaría?" | "Personas que cuidan su privacidad, a través de alianzas con universidades o bancos, y una versión para pymes que deben cumplir la Ley 21.719 desde octubre de 2027." |

## Errores que hay que evitar

- Decir que "encriptamos el mensaje" o que el chatbot recibe texto cifrado.
- Llamar "dato sensible" a la comuna, la profesión o la edad.
- Decir que la Ley 21.719 ya rige (rige desde el 15-10-2027) o que hoy hay 30 días de plazo (hoy son 2 días hábiles).
- Prometer "borrado garantizado" o decir que "denunciamos por ti".
- Decir "no se guarda nada": lo correcto es "nada en nuestros servidores".
- Mostrar Locky Registro como si funcionara con correos reales.
- Pasarse del tiempo o no tener el video de respaldo.
