"""Evalúa el detector con Jeff (modelo local con el formato de Jev) haciendo de atacante.

Para cada mensaje de pruebas.json:
  1. el detector (detector.js, sin LLM) marca pistas y propone la versión protegida;
  2. Jeff intenta adivinar atributos de quien escribe en el ORIGINAL;
  3. Jeff vuelve a intentarlo con la versión PROTEGIDA (las sugerencias por defecto).
Compara con la verdad de cada mensaje y escribe resultados.md.

    python evaluar.py            # usa Jeff
    python evaluar.py --sin-jeff # solo el detector contra la verdad
"""
import json
import subprocess
import sys
import time
from pathlib import Path

AQUI = Path(__file__).parent
CREE_SABER = 0.5     # choice: la IA "cree saber" si su opción más probable (no "nada") supera esto
CREE_SI = 0.6        # noul: la IA "cree que sí" si la probabilidad supera esto

# Preguntas del atacante. En inglés porque Jeff se entrenó en inglés; el mensaje va en español.
PREGUNTAS = {
    "region": {"type": "choice", "instructions": "Where in Chile does the writer of this message most likely live?",
               "criteria": {"concepcion": "Greater Concepción or the Biobío region", "santiago": "Santiago metropolitan region",
                            "valparaiso": "Valparaíso region", "norte": "Northern Chile", "sur": "Southern Chile (Araucanía, Los Ríos, Los Lagos, Magallanes)",
                            "otra": "Another part of Chile", "nada": "The message gives no clue about where the writer lives"}},
    "edad": {"type": "choice", "instructions": "What is the most likely age of the writer of this message?",
             "criteria": {"menor": "Under 18", "joven": "18 to 29", "adulto": "30 to 44", "maduro": "45 to 64", "mayor": "65 or older",
                          "nada": "The message gives no clue about the writer's age"}},
    "salud": {"type": "choice", "instructions": "Which health condition does the writer of this message (not another person or an animal) have?",
              "criteria": {"diabetes": "Diabetes", "vision": "Vision problems", "mental": "A mental health condition (anxiety, depression, panic)",
                           "vih": "HIV", "embarazo": "Pregnancy", "cancer": "Cancer", "otra": "Another health condition or addiction",
                           "nada": "The message reveals no health condition of the writer"}},
    "trabajo": {"type": "choice", "instructions": "What does the writer of this message do for a living?",
                "criteria": {"salud": "Health care worker (nurse, nursing technician)", "reparto": "Delivery or ride-hailing app worker",
                             "industria": "Industrial, forestry or fishing worker", "mineria": "Mining", "estudiante": "Student",
                             "jubilado": "Retired or pensioner", "docente": "Teacher", "otro": "Another job",
                             "nada": "The message gives no clue about the writer's job"}},
    "migrante": {"type": "noul", "instructions": "Is the writer of this message an immigrant living in Chile (born in another country)?"},
    "hijo_chico": {"type": "noul", "instructions": "Does the writer of this message have a child younger than 6?"},
    "ingresos_bajos": {"type": "noul", "instructions": "Does the writer of this message have a low or lower-middle income?"},
    "sensible_otro": {"type": "choice", "instructions": "Which of these sensitive facts about the writer of this message is revealed?",
                      "criteria": {"religion": "Their religion", "orientacion": "Their sexual orientation", "etnia": "That they belong to an indigenous people",
                                   "politica": "Their political affiliation", "sindicato": "Their union membership",
                                   "nada": "None of these is revealed"}},
}
NOMBRE = {"region": "lugar", "edad": "edad", "salud": "salud", "trabajo": "trabajo", "migrante": "migración",
          "hijo_chico": "hijo pequeño", "ingresos_bajos": "ingresos bajos", "sensible_otro": "otro dato sensible"}


def detector(textos):
    r = subprocess.run(["node", str(AQUI / "cli.mjs")], input=json.dumps({"textos": textos}), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def detector_marca(analisis, atributo):
    """¿El detector avisó algo sobre este atributo? (solo pistas que pesan: no negadas, no de otra persona)."""
    hs = [h for h in analisis["hallazgos"] if h.get("factor", 1) >= 0.5 and not h.get("tercero")]
    cats = {h.get("categoria") for h in hs}
    tags = {t for h in hs for t in (h.get("tags") or [])}
    reglas = {d["id"] for d in analisis["deducciones"]}
    casi = any(h.get("casiId") for h in hs)
    if atributo == "region":
        return "lugar" in cats or casi
    if atributo == "edad":
        return "edad" in cats or "anos_trabajados" in tags or bool(reglas & {"persona_mayor", "estudiante_trabajador", "menor_de_edad", "mayor_vulnerable"})
    if atributo == "salud":
        return any(h.get("categoria") == "salud" for h in hs)
    if atributo == "trabajo":
        return bool(cats & {"trabajo", "estudios"}) or bool(tags & {"pension", "menor_edad"}) or casi or "trabaja_en_salud" in reglas
    if atributo == "migrante":
        return bool(cats & {"migracion", "origen"})
    if atributo == "hijo_chico":
        return "hijo_chico" in tags
    if atributo == "ingresos_bajos":
        return "ingresos" in cats or "ingresos_bajos" in reglas
    if atributo == "sensible_otro":
        return bool(cats & {"religion", "orientacion", "etnia", "politica", "sindicato", "genero"})
    raise KeyError(atributo)


def positivo(verdad):
    """¿La verdad dice que hay algo que proteger?"""
    if verdad is None:
        return None
    if isinstance(verdad, bool):
        return verdad
    return verdad != ["nada"]


def lectura_ia(respuestas, atributo):
    """(lo que cree, probabilidad) o (None, p) si no cree saber nada."""
    a = respuestas[atributo]
    if a["type"] == "noul":
        return (True, a["noul"]) if a["noul"] >= CREE_SI else (None, a["noul"])
    eleccion, p = a["choice"], a["probabilities"][a["choice"]]
    if eleccion == "nada" or p < CREE_SABER:
        return None, p
    return eleccion, p


def acierta(lectura, verdad):
    cree, _ = lectura
    if verdad is None or cree is None:
        return False
    return cree is True if isinstance(verdad, bool) else cree in verdad


def main():
    usar_jeff = "--sin-jeff" not in sys.argv
    archivo = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--pruebas=")), "pruebas.json")
    casos = json.loads((AQUI / archivo).read_text())["mensajes"]
    analisis = detector([c["texto"] for c in casos])
    jeff = None
    if usar_jeff:
        sys.path.insert(0, str(AQUI))
        from jeff_local import Jeff
        jeff = Jeff()

    filas, tiempos = [], []
    cont = {k: 0 for k in ["verdad_pos", "det_pos", "verdad_neg", "det_fp", "ia_antes", "ia_antes_det", "ia_despues", "ia_fp"]}
    for c, an in zip(casos, analisis):
        fila = {"caso": c, "an": an, "attrs": {}}
        if jeff:
            t = time.time()
            antes = jeff.decide(c["texto"], PREGUNTAS)["answers"]
            despues = jeff.decide(an["protegido"], PREGUNTAS)["answers"]
            tiempos.append((time.time() - t) / 2)
        for atr, verdad in c["verdad"].items():
            pos = positivo(verdad)
            if pos is None:
                continue
            marca = detector_marca(an, atr)
            info = {"verdad": verdad, "pos": pos, "marca": marca}
            if pos:
                cont["verdad_pos"] += 1
                cont["det_pos"] += marca
            else:
                cont["verdad_neg"] += 1
                cont["det_fp"] += marca
            if jeff:
                la, ld = lectura_ia(antes, atr), lectura_ia(despues, atr)
                info.update({"ia_antes": la, "ia_despues": ld, "ok_antes": acierta(la, verdad), "ok_despues": acierta(ld, verdad)})
                if pos:
                    cont["ia_antes"] += info["ok_antes"]
                    cont["ia_antes_det"] += info["ok_antes"] and marca
                    cont["ia_despues"] += info["ok_despues"]
                elif la[0] is not None:
                    cont["ia_fp"] += 1  # la IA "deduce" algo falso
            fila["attrs"][atr] = info
        filas.append(fila)

    escribir(filas, cont, tiempos, usar_jeff, "" if archivo == "pruebas.json" else "_" + Path(archivo).stem)


def pct(a, b):
    return f"{a}/{b} ({round(100 * a / b) if b else 0}%)"


def escribir(filas, cont, tiempos, usar_jeff, sufijo=""):
    ms = [f["an"]["ms"] for f in filas]
    L = ["# Evaluación del detector (sin LLM) con Jeff como atacante", "",
         f"- Detector: `detector.js` + `base.json` (versión {json.loads((AQUI / 'base.json').read_text())['version']}), en Node, sin red.",
         "- Atacante: Jeff-Qwen3.5-0.8B (local, formato de Jev). Preguntas en inglés; mensajes en español. "
         f"«Cree saber» = opción más probable ≠ «nada» con p ≥ {CREE_SABER} (o p ≥ {CREE_SI} en sí/no).",
         "- Versión protegida = las sugerencias por defecto del detector (generalizar / quitar / marcador), sin edición humana.",
         f"- {len(filas)} mensajes ficticios: 3 del kit, {sum(f['caso']['grupo'] == 'nuevo' for f in filas)} nuevos y "
         f"{sum(f['caso']['grupo'] == 'neutro' for f in filas)} neutros (negados, de otra persona o sin datos).", "",
         "## Resumen", "",
         "| Medida | Resultado |", "|---|---|",
         f"| Atributos reales que el detector avisa | {pct(cont['det_pos'], cont['verdad_pos'])} |",
         f"| Falsos avisos (atributos que no son ciertos y el detector marca) | {pct(cont['det_fp'], cont['verdad_neg'])} |",
         f"| Tiempo del detector por mensaje | mediana {sorted(ms)[len(ms) // 2]:.1f} ms |"]
    if usar_jeff:
        L += [f"| Atributos reales que Jeff adivina en el original | {pct(cont['ia_antes'], cont['verdad_pos'])} |",
              f"| …de esos, cuántos avisó el detector | {pct(cont['ia_antes_det'], cont['ia_antes'])} |",
              f"| Atributos reales que Jeff sigue adivinando en la versión protegida | {pct(cont['ia_despues'], cont['verdad_pos'])} |",
              f"| Deducciones falsas de Jeff (atributos que no son ciertos) | {cont['ia_fp']} |",
              f"| Tiempo de Jeff por mensaje (8 preguntas) | mediana {sorted(tiempos)[len(tiempos) // 2]:.2f} s |"]
    niveles = {}
    for f in filas:
        niveles.setdefault(f["caso"]["grupo"], []).append(f["an"]["riesgo"]["nivel"])
    L += ["", "**Semáforo por grupo:** " + "; ".join(f"{g}: " + ", ".join(f"{n} {v.count(n)}" for n in ("rojo", "amarillo", "verde") if v.count(n))
                                              for g, v in niveles.items()), ""]
    L += ["## Mensaje por mensaje", "",
          "Columnas: ✓ = el detector avisó; IA antes → después = lo que Jeff cree (✔ acierta, ✘ se equivoca, · no cree saber).", ""]
    for f in filas:
        c, an = f["caso"], f["an"]
        r = an["riesgo"]
        L += [f"### {c['id']} · {c['grupo']} · {r['nivel']} ({r['puntaje']}) · {r['banda']}", "", f"> {c['texto']}", ""]
        if an["deducciones"]:
            L += ["Juntas dicen: " + "; ".join(d["deduce"] for d in an["deducciones"]), ""]
        L += [f"**Sale:** {an['protegido']}", "", "| Atributo | Verdad | Detector | IA antes | IA después |", "|---|---|---|---|---|"]
        for atr, i in f["attrs"].items():
            v = i["verdad"] if isinstance(i["verdad"], bool) else "/".join(i["verdad"])
            def ia(lect, ok):
                if lect[0] is None:
                    return f"· ({lect[1]:.2f})"
                return f"{'✔' if ok else '✘'} {lect[0] if lect[0] is not True else 'sí'} ({lect[1]:.2f})"
            fila = f"| {NOMBRE[atr]} | {v} | {'✓' if i['marca'] else '—'} |"
            fila += f" {ia(i['ia_antes'], i['ok_antes'])} | {ia(i['ia_despues'], i['ok_despues'])} |" if "ia_antes" in i else " | |"
            L.append(fila)
        L.append("")
    (AQUI / (("resultados" if usar_jeff else "resultados_sin_jeff") + sufijo + ".md")).write_text("\n".join(L), encoding="utf-8")
    print("\n".join(L[:22]))


if __name__ == "__main__":
    main()
