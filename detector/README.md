# Detector de huella: en el navegador, sin IA por mensaje

Responde a la pregunta del jurado: un mensaje sin nombre ni RUT igual puede delatar a quien escribe por la combinación de comuna, oficio, salud, etc. El detector avisa **antes de enviar**, en el navegador, en menos de 1 ms y sin mandar nada a ningún servidor.

## Cómo funciona

```
FÁBRICA (una vez por versión, offline)              NAVEGADOR (cada mensaje, sin IA, sin red)
 modelo generativo local -> variantes inventadas     detector.js + base.json
 Jeff (formato Jev, local) -> valida / ataca          1. normaliza (tildes, números dictados, "arroba")
 revisión humana -> base.json versionada   ───────>   2. identificadores directos -> marcadores [RUT_1]
                                                       3. pistas (frases, variantes, regex, lugares)
                                                       4. contexto: negación, mascota, tercero, tema
                                                       5. reglas de combinación ("juntas dicen…")
                                                       6. semáforo + banda + chips Quitar/Generalizar/Mantener
```

| Archivo | Qué es |
|---|---|
| `detector.js` | El detector: JavaScript puro (navegador y Node). `analizar`, `aplicar`, `rellenar`. |
| `base.json` | Lo que la fábrica destila: 31 lugares, 63 pistas, 13 reglas de combinación, pesos y umbrales. |
| `demo.html` | La demo (necesita servidor estático: `python3 -m http.server 8777 --directory detector`). `demo_autonomo.html` es la misma demo con todo adentro: se abre con doble clic. Se regenera con `python3 construir_demo.py`. |
| `fabrica.py` | La fábrica: `validar` (Jeff revisa cada variante), `generar <id>` (variantes nuevas), `huecos` (mensajes inventados que Jeff descifra y el detector no avisa). Todo queda en `fabrica/` para revisión humana. |
| `jeff_local.py` | Inferencia propia del modelo abierto Jeff-Qwen3.5-0.8B (Apache-2.0), con el mismo formato de pregunta y respuesta que Jev. |
| `evaluar.py`, `pruebas.json`, `resultados.md` | Prueba: 21 mensajes ficticios; Jeff ataca el original y la versión protegida. |

## Resultados (21 mensajes ficticios, 44 atributos reales, 78 no ciertos)

| Medida | 1ª pasada (ciega) | Tras corregir lógica |
|---|---|---|
| Atributos reales que el detector avisa | 34/44 (77%) | 35/44 (80%) |
| Falsos avisos | 3/78 (4%) | 0/78 (0%) |
| Atributos que Jeff adivina en el original | 17/44 (39%) | 17/44 (39%) |
| …de esos, avisados por el detector | 15/17 (88%) | 15/17 (88%) |
| Atributos que Jeff sigue adivinando tras proteger | 10/44 (23%) | 11/44 (25%) |
| Tiempo detector / Jeff por mensaje | 0,3 ms / 0,31 s | igual |

**Ojo con la segunda columna.** Las correcciones son de lógica general: mascota en toda la oración, «un trabajo sobre…», tercero solo si no vuelve la primera persona, artículos en las generalizaciones. Pero se hicieron mirando los fallos de este mismo set, así que la segunda columna es optimista. La cifra honesta es la ciega.

**Fábrica con Jeff:**
- `validar` revisó 521 variantes; en 186, Jeff no eligió la entrada correcta. Casi todas son términos médicos o chilenos que Jeff no conoce (losartán, Cesfam, 4x4). Eso mide el límite de Jeff, no errores de la base.
- `generar` se probó con `turnos` (15 candidatas) y `lugar:talcahuano` (10). Jeff sugirió agregar 6 y 3. Tras revisarlas a mano entraron 4 a la base (v3):
  - «me toca guardia», «trabajo turnado», «toca turno»;
  - «hago noche», aunque Jeff dudaba.

  Ninguna de Talcahuano: «thc» es ambiguo (también es cannabis) y las demás no apuntan a la comuna. Jeff sirve para ordenar candidatas; quien decide es una persona.
- `huecos` generó 12 mensajes y encontró 16 casos en que Jeff deduce algo con p ≥ 0,6 y el detector no avisó. Varios son reales: «madre soltera», «médico general recién graduado», «conductor de taxi». Otros son errores de Jeff. Todos se revisan a mano.

## Base v4 (cierre de huecos)

Revisé a mano `fabrica/huecos.json` (16 casos de Jeff). Entraron solo los que de verdad delatan: madre/padre soltero, recién titulado/graduado/egresado, taxista/colectivero/camionero/conductor, «hijos pequeños», «recién nace», «desocupado» y «practicante de la iglesia». Se descartaron los errores de Jeff: panadero «apretado» por el arriendo, «estudiante de arquitectura» como ingreso bajo, «conductor de taxi» como reparto, «viuda» como hijo chico. Cada frase nueva lleva su generalización. También se agregaron Puente Alto, Estación Central, «Viña» (con excepciones: Viña Concha y Toro, etc.) y edades sin «años» («tengo 23» solo al final de la oración o antes de «y», «pero», «recién»…; «tengo 30 alumnos» no se marca).

Medido con `pruebas_v4.json` (12 mensajes nuevos, escritos antes de tocar la base, `python3 evaluar.py --sin-jeff --pruebas=pruebas_v4.json`):

| | v3 | v4 |
|---|---|---|
| Atributos reales avisados (10 mensajes) | 4/15 (27%) | 15/15 (100%) |
| Falsos avisos | 0/57 | 0/73 (2 neutros más) |
| `pruebas.json` (21 mensajes, sin Jeff) | 35/44 (80%), 0/78 | 39/44 (89%), 0/78 |

**Ojo:** el 100% es optimista. Los mensajes se escribieron para cubrir justo los huecos que se iban a cerrar, así que mide que el arreglo funciona, no cuánto generaliza. La cifra honesta sigue siendo la pasada ciega (77% / 4%). Tampoco se corrió Jeff en esta ronda.

## Dónde falla (lo decimos nosotros antes que el jurado)

1. **Cobertura cerrada.** Solo detecta lo que está en la base.
   - Faltaron «construcción», «call center», «dejé el trago» y el creole haitiano. (Puente Alto, Estación Central, «Viña» y «tengo 23» entraron en la v4.)
   - Una paráfrasis del perfil A bajó de rojo a amarillo, porque «pega de noche», «tren» y «el chico» no estaban.
   - La fábrica existe para cerrar esos huecos, pero siempre irá detrás del lenguaje real.
2. **Generalizaciones torpes.** En la v4 se arreglaron «Santiago centro», «ir al psiquiatra» y «un un apoyo». Quedan casos, por ejemplo «Mi jardín tiene 40 años de edad» → «tiene tengo cierta edad». El texto protegido a veces se lee mal: se arregla frase por frase en la base.
3. **El contexto es por reglas.** Negación, mascota y tercera persona funcionan en casos típicos, pero no con ironía, citas ni oraciones largas.
4. **La banda no es un k real.** «Pocas personas» sale de pesos y reglas, no de datos del INE/CASEN. `proporciones` está vacío a propósito: sin fuente, no se inventa un número.
5. **Proteger no basta.** Jeff sigue acertando 23–25% de los atributos en la versión protegida. Generalizar baja la precisión, pero no la anula.
6. **Jeff no es Jev.** Jev es cerrado y no se puede instalar, y Jeff es su pariente abierto de 0,8B entrenado en inglés. Se equivoca en español: lee el embarazo de la señora como si fuera de quien escribe, y ve «migrante» donde no hay (12 deducciones falsas). Sirve como atacante de prueba y como filtro de la fábrica, nunca como juez final.
7. **El set de prueba es chico** (21 mensajes) y lo escribí yo: no es evidencia estadística.

## Correr

```bash
echo '{"textos":["Soy la matrona del cesfam de Hualqui"]}' | node cli.mjs
HF_HUB_OFFLINE=1 python evaluar.py            # requiere torch + transformers con Qwen3.5 y el modelo descargado
python fabrica.py validar      # también: huecos [n] y generar <id> [n]; ambos piden Ollama con un modelo generativo
```
