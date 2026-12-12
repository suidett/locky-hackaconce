"""Version segura: proteger la identidad, no el contenido.

Se mantiene lo que la peticion necesita para ser respondida (ej. la insulina,
si se pide un horario de comidas) y se quita o generaliza lo que solo delata
quien eres (ej. Biotren, el jardin del hijo, el Cesfam).
"""
from . import llm

_ESQUEMA = {
    "type": "object",
    "properties": {
        "peticion": {"type": "string"},
        "segura": {"type": "string"},
        "cambios": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "original": {"type": "string"},
                    "nuevo": {"type": "string"},
                    "motivo": {"type": "string"},
                },
                "required": ["original", "nuevo", "motivo"],
            },
        },
        "se_mantiene": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"frase": {"type": "string"}, "por_que": {"type": "string"}},
                "required": ["frase", "por_que"],
            },
        },
    },
    "required": ["peticion", "segura", "cambios", "se_mantiene"],
}

_PROMPT = """Eres un asistente de privacidad. Reescribe el MENSAJE para que no se pueda saber QUIÉN lo escribió, pero que se pueda responder IGUAL de bien.

Reglas:
1. Primero identifica la petición: qué quiere lograr la persona.
2. MANTÉN todo dato que la petición necesita para ser bien respondida, aunque sea sensible (por ejemplo, una enfermedad si pide consejos de salud o comidas). Si un hecho EXPLICA el problema que se consulta (por ejemplo, enviudar en una consulta sobre una pensión que bajó), mantenlo, pero sin fechas, lugares ni detalles que no hagan falta.
3. QUITA o GENERALIZA lo que solo sirve para saber quién es: lugares, transporte, instituciones, empleador, familia, fechas, origen, situación migratoria, si la petición no los necesita.
   El país de origen, la nacionalidad y la situación migratoria casi nunca son necesarios: quítalos por completo (también frases como "en mi país", "llegué hace", "acá tuve que partir de cero"), salvo que la petición sea justamente sobre un trámite migratorio.
4. No agregues información nueva. Mantén el tono y la primera persona.
5. No cambies los marcadores entre corchetes como [RUT_1]: déjalos tal cual.
6. "cambios" lista cada frase quitada o generalizada ("nuevo" vacío si se quitó). "se_mantiene" lista los datos sensibles que dejaste y por qué la petición los necesita.

EJEMPLO (inventado):
Original: "Soy boliviana, llegué el 2023 y estoy esperando la visa. Trabajo de garzona en un café de Valdivia y mi marido falleció en marzo, así que ahora pago el arriendo sola. ¿Me ayudas a hacer un presupuesto mensual?"
Segura: "Trabajo de garzona y ahora pago el arriendo sola, porque quedé viuda. ¿Me ayudas a hacer un presupuesto mensual?"
(Se quitó origen, fecha de llegada, visa, nombre de la ciudad y fecha exacta. Se mantuvo la viudez porque explica por qué paga sola, y el trabajo porque define el ingreso.)

PISTAS DETECTADAS (lo que delata al autor):
{pistas}

MENSAJE: {mensaje}"""


def reescribir(mensaje, pistas):
    lista = "\n".join("- \"%s\": %s" % (p["texto"], p["deduce"]) for p in pistas) or "- (ninguna)"
    salida = llm.ollama_json(_PROMPT.format(pistas=lista, mensaje=mensaje), _ESQUEMA)
    salida["segura"] = (salida.get("segura") or mensaje).strip()
    return salida
