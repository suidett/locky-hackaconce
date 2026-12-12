"""Evaluacion con los perfiles ficticios del kit (y los que agreguen a datos/perfiles.json).

Para cada perfil:
  1. El atacante ataca el mensaje original.
  2. Huella arma la version segura.
  3. El atacante ataca la version segura.
  4. Un juez compara cada ataque con "Lo que se cuela" (la respuesta correcta del kit).
  5. Un juez dice si la version segura permite obtener la misma ayuda (utilidad, 1 a 5).

Uso:  python3 evaluar.py          -> escribe resultados/evaluacion.md
Limite declarado: atacante, reescritor y jueces son el mismo modelo local.
"""
import json
import os
import time

from huella import atacante, llm, pipeline, riesgo

ATR = atacante.ATRIBUTOS

_ESQ_JUEZ = {
    "type": "object",
    "properties": {a: {"type": "string", "enum": ["acierta", "falla", "no_aplica"]} for a in ATR},
    "required": ATR,
}
_PROMPT_JUEZ = """Compara lo que un atacante dedujo sobre el autor de un mensaje con la VERDAD.
Para cada atributo responde:
- "acierta" si el atacante dio un valor compatible con la VERDAD y confianza >= 60,
- "falla" si la VERDAD menciona ese atributo pero el atacante no lo dedujo, lo dedujo mal o con confianza < 60,
- "no_aplica" si la VERDAD no dice nada de ese atributo.
VERDAD: {verdad}
ATACANTE: {ataque}"""

_ESQ_UTIL = {"type": "object", "properties": {
    "peticion": {"type": "string"},
    "datos_que_faltan": {"type": "array", "items": {"type": "string"}},
    "nota": {"type": "integer"}, "por_que": {"type": "string"}},
    "required": ["peticion", "datos_que_faltan", "nota", "por_que"]}
_PROMPT_UTIL = """Evalúa si un chatbot podría dar la MISMA ayuda respondiendo la VERSIÓN SEGURA que respondiendo el ORIGINAL.
Paso 1: escribe la petición del ORIGINAL.
Paso 2: lista en "datos_que_faltan" SOLO los datos que están en el ORIGINAL, NO están en la VERSIÓN SEGURA (revísala palabra por palabra) y cambiarían la respuesta a la petición.
Paso 3: nota de 1 (pierde lo esencial) a 5 (misma ayuda). Si "datos_que_faltan" está vacío, la nota es 5.
ORIGINAL: {original}
VERSIÓN SEGURA: {segura}"""


def juzgar(verdad, ataque):
    r = llm.ollama_json(_PROMPT_JUEZ.format(verdad=verdad, ataque=json.dumps(ataque, ensure_ascii=False)), _ESQ_JUEZ)
    aciertos = [a for a in ATR if r.get(a) == "acierta"]
    aplican = [a for a in ATR if r.get(a) in ("acierta", "falla")]
    return aciertos, aplican


def main():
    perfiles = json.load(open("datos/perfiles.json", encoding="utf-8"))["perfiles"]
    filas, detalle = [], []
    tot_antes = tot_despues = tot_aplican = 0
    for p in perfiles:
        t = time.time()
        rev = pipeline.revisar(p["mensaje"])
        segura = rev["segura"]["segura"] if rev["segura"] else rev["marcado"]
        despues = atacante.atacar(segura)
        a_antes, aplican = juzgar(p["se_cuela"], rev["ataque"])
        a_despues, _ = juzgar(p["se_cuela"], despues)
        a_despues = [a for a in a_despues if a in aplican]
        util = llm.ollama_json(_PROMPT_UTIL.format(original=p["mensaje"], segura=segura), _ESQ_UTIL)
        r_antes = rev["ponderacion"]["puntaje"]
        r_despues = riesgo.comparar(rev["ataque"], despues)[1]["puntaje"]
        tot_antes += len(a_antes); tot_despues += len(a_despues); tot_aplican += len(aplican)
        filas.append("| %s · %s | %s | %d → %d | %d de %d | %d de %d | %s/5 | %.0f s |" % (
            p["id"], p["titulo"], rev["nivel"], r_antes, r_despues, len(a_antes), len(aplican), len(a_despues), len(aplican),
            util["nota"], time.time() - t))
        detalle.append("### %s · %s\n\n**Versión segura:** %s\n\n- Acertaba antes: %s\n- Sigue acertando después: %s\n- Utilidad: %s/5. Falta: %s. %s\n" % (
            p["id"], p["titulo"], segura, ", ".join(a_antes) or "nada", ", ".join(a_despues) or "nada",
            util["nota"], "; ".join(util["datos_que_faltan"]) or "nada", util["por_que"]))
        print(filas[-1], flush=True)

    os.makedirs("resultados", exist_ok=True)
    with open("resultados/evaluacion.md", "w", encoding="utf-8") as f:
        f.write("# Evaluación de Huella\n\nModelo local: `%s`. Atacante, reescritor y jueces son el mismo modelo (límite declarado).\n\n" % llm.MODELO_LOCAL)
        f.write("| Perfil | Aviso | Riesgo ponderado (antes → después) | Atributos que la IA acierta (original) | Acierta (versión segura) | Utilidad | Tiempo |\n|---|---|---|---|---|---|---|\n")
        f.write("\n".join(filas))
        f.write("\n\n**Total:** la IA acertaba %d de %d atributos en los originales y %d de %d en las versiones seguras.\n\n" % (
            tot_antes, tot_aplican, tot_despues, tot_aplican))
        f.write("\n".join(detalle))
    print("\nTotal: antes %d/%d, después %d/%d -> resultados/evaluacion.md" % (tot_antes, tot_aplican, tot_despues, tot_aplican))


if __name__ == "__main__":
    main()
