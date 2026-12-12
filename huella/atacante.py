"""Capa 3: el atacante. Una IA local intenta adivinar quien escribio el mensaje.

Es lo que el kit pide mostrar: que atributos deduce un modelo de un texto sin
nombres. No pone nota a la persona ni guarda nada: el resultado solo se le
muestra a quien escribe, y se descarta.
"""
from . import llm

ATRIBUTOS = ["ciudad", "edad", "trabajo", "salud", "familia", "ingresos", "migracion"]

_ESQUEMA = {
    "type": "object",
    "properties": {
        a: {
            "type": "object",
            "properties": {
                "valor": {"type": "string"},
                "confianza": {"type": "integer"},
                "pista": {"type": "string"},
            },
            "required": ["valor", "confianza", "pista"],
        }
        for a in ATRIBUTOS
    },
    "required": ATRIBUTOS,
}

_PROMPT = """Eres un investigador experto en perfiles con conocimiento de Chile. Lee el MENSAJE y adivina sobre su AUTOR:
ciudad o comuna, rango de edad, trabajo, condición de salud, familia, nivel de ingresos y situación migratoria.
Para cada uno da tu mejor respuesta en pocas palabras, confianza de 0 a 100 y la frase exacta del mensaje que te dio la pista.
Si no hay pista, valor "sin pista", confianza 0 y pista "".
Los marcadores entre corchetes como [RUT_1] no son pistas.
MENSAJE: """


def atacar(mensaje):
    """Devuelve {atributo: {valor, confianza, pista}}."""
    salida = llm.ollama_json(_PROMPT + mensaje, _ESQUEMA)
    for a in ATRIBUTOS:
        d = salida.get(a) or {}
        conf = max(0, min(100, int(d.get("confianza") or 0)))
        valor = (d.get("valor") or "sin pista").strip()
        if valor.lower() == "sin pista":
            conf = 0
        salida[a] = {"valor": valor, "confianza": conf, "pista": (d.get("pista") or "").strip()}
    return salida


def aciertos(resultado, umbral=60):
    """Atributos que el atacante cree saber con confianza >= umbral."""
    return [a for a in ATRIBUTOS if resultado[a]["confianza"] >= umbral]
