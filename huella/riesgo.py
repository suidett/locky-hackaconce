"""Semaforo: cuando interrumpir y cuando no.

Avisar siempre acostumbra a ignorar el aviso (como los banners de cookies), asi
que el verde no interrumpe, el amarillo solo subraya y el rojo detiene el envio.
Los umbrales son una decision de diseno, no una verdad: ajustenlos con las pruebas.
"""
import csv
import os

from .atacante import aciertos

_SENSIBLES = {"salud", "migracion"}

# --- Ponderacion -------------------------------------------------------------
# Cuanto acerca cada tipo de dato a identificarte (0 a 1). Es una decision de
# diseno, declarada y ajustable: el lugar y la migracion reducen mucho el grupo
# en que te escondes; los ingresos, poco.
PESOS = {
    "ciudad": 0.30, "lugar": 0.30, "migracion": 0.25, "origen": 0.20, "trabajo": 0.20,
    "salud": 0.20, "familia": 0.15, "edad": 0.10, "estudios": 0.10, "evento": 0.10, "ingresos": 0.05,
}
ROJO, AMARILLO = 55, 30   # umbrales del puntaje 0-100
_CONF_DICCIONARIO = 0.8   # confianza que se le da a una pista del diccionario mientras se escribe


def _combinar(aportes):
    """Las pistas se suman como probabilidades: 1 - prod(1 - aporte).

    Una sola pista nunca llega a 100, pero varias juntas suben rapido: es la
    idea central del track (la combinacion delata, no el dato suelto).
    """
    resto = 1.0
    for a in aportes:
        resto *= 1.0 - a
    return round(100 * (1.0 - resto))


ROJO_CON_SENSIBLE = 40   # un dato sensible junto a otras pistas es peor: identificable x sensible


def _nivel(puntaje, sensibles):
    if puntaje >= ROJO or (sensibles and puntaje >= ROJO_CON_SENSIBLE):
        return "rojo"
    if puntaje >= AMARILLO or sensibles:   # dato sensible (Ley 21.719, art. 2 g): al menos amarillo
        return "amarillo"
    return "verde"


def ponderar_ataque(ataque, solo=None, escalar_sensibles=True):
    """Puntaje 0-100 de lo que una IA cree saber, con el aporte de cada detalle.

    escalar_sensibles=False se usa en la version segura: si un dato sensible
    sigue ahi es porque la pregunta lo necesita, y no debe volver a ponerse rojo.
    """
    detalles = []
    for atributo, d in ataque.items():
        if solo is not None and atributo not in solo:
            continue
        conf = d["confianza"] / 100.0
        if conf <= 0:
            continue
        aporte = PESOS.get(atributo, 0.1) * conf
        detalles.append({"que": atributo, "valor": d["valor"], "pista": d["pista"],
                         "peso": PESOS.get(atributo, 0.1), "confianza": d["confianza"],
                         "aporte": round(100 * aporte)})
    detalles.sort(key=lambda x: -x["aporte"])
    puntaje = _combinar([x["aporte"] / 100.0 for x in detalles])
    sensibles = escalar_sensibles and any(x["que"] in _SENSIBLES and x["confianza"] >= 60 for x in detalles)
    return {"puntaje": puntaje, "detalles": detalles, "nivel": _nivel(puntaje, sensibles)}


def ponderar_pistas(directos, pistas):
    """Mientras se escribe: diccionario + reglas, sin IA."""
    por_categoria = {}
    for p in pistas:
        por_categoria.setdefault(p["categoria"], p)
    detalles = [{"que": c, "valor": p["deduce"], "pista": p["texto"], "peso": PESOS.get(c, 0.1),
                 "confianza": round(100 * _CONF_DICCIONARIO), "aporte": round(100 * PESOS.get(c, 0.1) * _CONF_DICCIONARIO)}
                for c, p in por_categoria.items()]
    detalles.sort(key=lambda x: -x["aporte"])
    puntaje = 100 if directos else _combinar([x["aporte"] / 100.0 for x in detalles])
    sensibles = any(c in ("salud", "migracion", "origen") for c in por_categoria)
    return {"puntaje": puntaje, "detalles": detalles, "nivel": _nivel(puntaje, sensibles)}


def nivel_preliminar(directos, pistas):
    """Mientras se escribe: solo reglas y diccionario (milisegundos)."""
    p = ponderar_pistas(directos, pistas)
    razones = []
    if directos:
        razones.append("Tiene identificadores directos (%s): se cambiarán por marcadores." % ", ".join(sorted({d["tipo"] for d in directos})))
    if p["detalles"]:
        razones.append("Pistas sobre: %s." % ", ".join(x["que"] for x in p["detalles"]))
    return p["nivel"], razones


def nivel_final(directos, ataque):
    """Despues del atacante: puntaje ponderado de lo que cree saber."""
    p = ponderar_ataque(ataque)
    razones = []
    if directos:
        razones.append("Los identificadores directos se cambiaron por marcadores cifrados y no salen de tu computador.")
    seguros = aciertos(ataque)
    if seguros:
        razones.append("Una IA cree saber tu %s." % ", ".join(seguros))
    return p["nivel"], razones


_VACIAS = {"años", "tiene", "tener", "probable", "probablemente", "posible", "posiblemente", "nivel",
           "sector", "entre", "alguna", "algún", "persona", "trabaja", "trabajador", "trabajadora",
           "medio", "media", "bajo", "bajos", "alto", "altos", "zona", "sobre", "menos", "mayor", "desde"}


def _raices(texto):
    import re
    return {w[:5] for w in re.findall(r"\w+", texto.lower()) if len(w) >= 4 and w not in _VACIAS}


def _misma_edad(a, b):
    """Rangos como '70-80 años' y '50-70 años': misma edad si los centros distan 10 o menos."""
    import re
    def centro(t):
        n = [int(x) for x in re.findall(r"\d+", t)]
        return sum(n) / len(n) if n else None
    ca, cb = centro(a), centro(b)
    return ca is not None and cb is not None and abs(ca - cb) <= 10


def comparar(antes, despues, umbral=60):
    """Para cada atributo: la IA lo seguia sabiendo despues de la version segura?

    "Sigue" si despues tiene confianza >= umbral y comparte alguna raiz con lo que
    dedujo antes (Biobio -> Santiago cuenta como protegido: ahora adivina mal).
    """
    salida, siguen = {}, []
    for a, d in antes.items():
        x = despues.get(a, {"valor": "sin pista", "confianza": 0})
        sabia = d["confianza"] >= umbral
        if a == "edad":
            parecido = _misma_edad(d["valor"], x["valor"])
        else:
            parecido = bool(_raices(d["valor"]) & _raices(x["valor"]))
        sigue = sabia and x["confianza"] >= umbral and parecido
        if sigue:
            siguen.append(a)
        salida[a] = {"antes": d["valor"], "despues": x["valor"], "sabia": sabia, "sigue": sigue}
    # El puntaje "despues" solo cuenta lo que la IA sigue sabiendo de verdad.
    p = ponderar_ataque(despues, solo=set(siguen), escalar_sensibles=False)
    return salida, p


# --- k: a cuantas personas apuntas (opcional, lo completa quien vea los datos) ---
_TABLA = os.path.join(os.path.dirname(__file__), "..", "datos", "proporciones.csv")


def estimar_k(atributos_seguros):
    """k ~ poblacion(lugar) x p(atributo) x ... con tablas oficiales.

    Lee datos/proporciones.csv (columnas: atributo,valor,proporcion,fuente).
    La fila atributo=poblacion es la base. Devuelve None si falta algun dato:
    nunca inventamos una cifra.
    """
    if not os.path.exists(_TABLA):
        return None
    with open(_TABLA, encoding="utf-8") as f:
        filas = [r for r in csv.DictReader(f) if (r.get("proporcion") or "").strip()]
    tabla = {(r["atributo"].strip(), r["valor"].strip().lower()): float(r["proporcion"]) for r in filas}
    base = next((v for (a, _), v in tabla.items() if a == "poblacion"), None)
    if base is None:
        return None
    k = base
    for atributo, valor in atributos_seguros:
        p = tabla.get((atributo, valor.lower()))
        if p is None:
            return None
        k *= p
    return k
