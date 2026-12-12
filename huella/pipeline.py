"""El harness completo: revisar -> avisar -> la persona decide -> enviar -> rellenar."""
import time

from . import atacante, llm, pistas_chile, reescritor, reglas, riesgo
from .boveda import Boveda

boveda = Boveda()


def pistas_rapidas(mensaje):
    """Mientras se escribe: reglas + diccionario, sin LLM."""
    directos = reglas.buscar(mensaje)
    pistas = pistas_chile.buscar(mensaje)
    nivel, razones = riesgo.nivel_preliminar(directos, pistas)
    return {"directos": directos, "pistas": pistas, "nivel": nivel, "razones": razones,
            "ponderacion": riesgo.ponderar_pistas(directos, pistas)}


def _pistas_del_ataque(ataque):
    """Convierte las frases que delataron al atacante en pistas para el reescritor."""
    salida = []
    for a in atacante.ATRIBUTOS:
        d = ataque[a]
        if d["confianza"] >= 60 and d["pista"]:
            salida.append({"texto": d["pista"], "deduce": "%s: %s" % (a, d["valor"])})
    return salida


def revisar(mensaje):
    """Al apretar Revisar o Enviar: atacante + version segura."""
    t0 = time.time()
    rapido = pistas_rapidas(mensaje)
    marcado = boveda.proteger(mensaje, rapido["directos"])
    ataque = atacante.atacar(marcado)
    nivel, razones = riesgo.nivel_final(rapido["directos"], ataque)
    t1 = time.time()
    segura = None
    if nivel != "verde":
        pistas = rapido["pistas"] + _pistas_del_ataque(ataque)
        segura = reescritor.reescribir(marcado, pistas)
    return {
        "marcado": marcado, "directos": rapido["directos"], "pistas": rapido["pistas"],
        "ataque": ataque, "nivel": nivel, "razones": razones, "segura": segura,
        "ponderacion": riesgo.ponderar_ataque(ataque),
        "boveda_cifrada": boveda.vista_cifrada(),
        "segundos": {"ataque": round(t1 - t0, 1), "reescritura": round(time.time() - t1, 1)},
        "destino": llm.destino_chatbot(),
    }


def verificar(mensaje, ataque_antes):
    """Vuelve a atacar la version segura y compara con lo que deducia antes.

    Ojo: un dato que la persona decidio mantener (ej. la insulina) va a seguir
    apareciendo, y esta bien: lo que se protege es quien es, no lo que pregunta.
    """
    ataque = atacante.atacar(mensaje)
    comparacion, ponderacion = riesgo.comparar(ataque_antes, ataque)
    return {"ataque": ataque, "comparacion": comparacion, "nivel": ponderacion["nivel"],
            "ponderacion": ponderacion}


def enviar(mensaje):
    """Sale solo lo que la persona eligio. Los identificadores directos siempre van como marcadores."""
    directos = reglas.buscar(mensaje)
    marcado = boveda.proteger(mensaje, directos)
    respuesta = llm.chatbot(marcado)
    return {"enviado": marcado, "destino": llm.destino_chatbot(), "respuesta": boveda.rellenar(respuesta)}
