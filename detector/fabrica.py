"""La fábrica: amplía base.json sin ver datos de usuarios. Nada entra a la base sin revisión humana.

Dos modelos, cada uno en lo suyo:
  - un modelo GENERATIVO local (Ollama; por defecto qwen3.5:9b) escribe variantes y mensajes INVENTADOS;
  - JEFF (formato de Jev, local) decide: ¿esta variante revela lo que dice la entrada? ¿qué deduce de este mensaje?

Comandos:
  python fabrica.py validar                 # Jeff revisa cada variante de la base; marca las dudosas
  python fabrica.py generar <id> [n]        # variantes nuevas para una entrada -> fabrica/candidatos_<id>.json
  python fabrica.py huecos [n]              # n mensajes inventados; lo que Jeff deduce y el detector no avisa -> fabrica/huecos.json

Los archivos de fabrica/ son para revisar a mano; las variantes aceptadas se copian a base.json.
"""
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

AQUI = Path(__file__).parent
SALIDA = AQUI / "fabrica"
OLLAMA = os.environ.get("OLLAMA_URL", "http://localhost:11434")
GENERADOR = os.environ.get("FABRICA_MODELO", "qwen3.5:9b")
sys.path.insert(0, str(AQUI))


def base():
    return json.loads((AQUI / "base.json").read_text(encoding="utf-8"))


def entradas(b):
    for p in b["pistas"]:
        yield p["id"], p
    for l in b["lugares"]:
        yield "lugar:" + l["id"], {**l, "categoria": "lugar"}


def frase_limpia(f):
    return f.split("=>")[0].strip().lstrip("!").rstrip("*")


def generar_json(prompt, esquema):
    cuerpo = {"model": GENERADOR, "stream": False, "think": False, "format": esquema, "options": {"temperature": 0.9},
              "messages": [{"role": "user", "content": prompt}]}
    req = urllib.request.Request(OLLAMA + "/api/chat", data=json.dumps(cuerpo).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        return json.loads(json.loads(r.read())["message"]["content"])


def detectar(textos, ruta_base=None):
    args = ["node", str(AQUI / "cli.mjs")] + ([str(ruta_base)] if ruta_base else [])
    r = subprocess.run(args, input=json.dumps({"textos": textos}), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


# ---------------------------------------------------------------------------
def validar():
    """Jeff lee cada variante y elige qué revela entre su propia entrada, entradas de otras categorías (elección forzada).

    Se usa una pregunta de opción múltiple y no un sí/no con umbral: en la prueba de encuadres (ver README)
    Jeff ordena bien (AUC ~0,85) pero sus probabilidades de sí/no para fragmentos en español son bajas y no calibradas.
    Una variante es "dudosa" si Jeff no elige su propia entrada: se revisa a mano (Jeff 0.8B se equivoca, sobre todo
    con términos médicos en español).
    """
    import random
    from jeff_local import Jeff
    jeff = Jeff()
    todas = list(entradas(base()))
    por_cat = {}
    for pid, p in todas:
        por_cat.setdefault(p["categoria"], []).append(p["revela"])
    dudosas, total = [], 0
    rnd = random.Random(7)
    for pid, p in todas:
        otras_cats = [c for c in por_cat if c != p["categoria"]]
        distractores = [rnd.choice(por_cat[c]) for c in rnd.sample(otras_cats, min(7, len(otras_cats)))]
        # Sin opción "nada": con ella, Jeff 0.8B la elige para casi todo fragmento suelto (362 de 521 en la prueba).
        opciones = {"propia": p["revela"], **{f"o{i}": d for i, d in enumerate(distractores)}}
        for f in [frase_limpia(x) for x in p.get("frases", [])]:
            total += 1
            a = jeff.decide(f'A person wrote in a chat (in Chilean Spanish): "{f}"',
                            {"q": {"type": "choice", "instructions": "What does this most likely reveal about the writer?", "criteria": opciones}})["answers"]["q"]
            if a["choice"] != "propia":
                dudosas.append({"entrada": pid, "frase": f, "revela": p["revela"], "jeff_elige": opciones[a["choice"]],
                                "p_propia": round(a["probabilities"]["propia"], 2)})
    SALIDA.mkdir(exist_ok=True)
    (SALIDA / "validacion.json").write_text(json.dumps({"metodo": "choice forzado entre la entrada y 7 distractores de otras categorías", "revisadas": total, "dudosas": dudosas},
                                                       ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{total} variantes revisadas; {len(dudosas)} dudosas (Jeff no elige su entrada) -> fabrica/validacion.json")
    for d in dudosas[:30]:
        print(f"  {d['p_propia']:.2f}  {d['entrada']:18s} «{d['frase']}» -> Jeff: {d['jeff_elige']}")


# ---------------------------------------------------------------------------
def generar(pid, n=15, umbral=0.3):
    b = base()
    p = dict(entradas(b)).get(pid)
    if not p:
        sys.exit(f"No existe la entrada {pid}")
    prompt = (f"Escribe {n} formas distintas y naturales en que una persona en Chile, escribiendo en un chat, dejaría ver que "
              f"{p['revela']}. Usa español chileno coloquial, jerga, abreviaturas y errores de tipeo comunes. Cada una de 1 a 6 palabras, "
              f"solo el fragmento que delata (no la oración completa). Sin nombres de personas reales. "
              f"Ejemplos que ya conocemos (no los repitas): {', '.join(frase_limpia(f) for f in p.get('frases', [])[:8])}.")
    esquema = {"type": "object", "properties": {"variantes": {"type": "array", "items": {"type": "string"}}}, "required": ["variantes"]}
    candidatas = sorted({v.strip().lower() for v in generar_json(prompt, esquema)["variantes"] if v.strip()})
    from jeff_local import Jeff
    jeff = Jeff()
    ya = detectar([f"... {c} ..." for c in candidatas])
    import random
    rnd = random.Random(7)
    por_cat = {}
    for _, q in entradas(b):
        por_cat.setdefault(q["categoria"], []).append(q["revela"])
    otras = [c for c in por_cat if c != p["categoria"]]
    opciones = {"propia": p["revela"], **{f"o{i}": rnd.choice(por_cat[c]) for i, c in enumerate(rnd.sample(otras, min(7, len(otras))))}}
    filas = []
    for c, an in zip(candidatas, ya):
        a = jeff.decide(f'A person wrote in a chat (in Chilean Spanish): "{c}"',
                        {"q": {"type": "choice", "instructions": "What does this most likely reveal about the writer?", "criteria": opciones}})["answers"]["q"]
        prob = a["probabilities"]["propia"]
        detectada = any(h.get("pistaId") == pid or ("lugar:" + str(h.get("pistaId", ""))) == pid for h in an["hallazgos"])
        filas.append({"frase": c, "p_jeff": round(prob, 2), "ya_detectada": detectada,
                      "jeff_elige_propia": a["choice"] == "propia",
                      "sugerencia": "ya está" if detectada else ("agregar" if a["choice"] == "propia" and prob >= umbral else "revisar: Jeff duda")})
    SALIDA.mkdir(exist_ok=True)
    ruta = SALIDA / f"candidatos_{pid.replace(':', '_')}.json"
    ruta.write_text(json.dumps({"entrada": pid, "revela": p["revela"], "generador": GENERADOR, "candidatas": filas}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(filas)} candidatas para {pid} ({p['revela']}) -> {ruta.relative_to(AQUI)}")
    for f in filas:
        print(f"  {f['p_jeff']:.2f}  {'(ya)' if f['ya_detectada'] else '    '}  {f['sugerencia']:18s} «{f['frase']}»")


# ---------------------------------------------------------------------------
def huecos(n=12):
    """Mensajes inventados -> detector -> Jeff ataca. Lo que Jeff deduce con confianza y el detector no avisó es un hueco."""
    from evaluar import PREGUNTAS, detector_marca, lectura_ia
    prompt = (f"Inventa {n} mensajes cortos (1 a 3 oraciones) que personas FICTICIAS de distintas regiones de Chile le escribirían a un chatbot "
              "pidiendo ayuda con algo cotidiano (trabajo, salud, trámites, estudios, familia, plata). Que cada mensaje deje ver, sin decirlo directo, "
              "2 o 3 datos de quien escribe (comuna, oficio, edad, salud, origen, religión, situación económica), con español chileno natural. "
              "Nada de nombres, RUT ni teléfonos. Variados: no repitas oficios ni ciudades.")
    esquema = {"type": "object", "properties": {"mensajes": {"type": "array", "items": {"type": "string"}}}, "required": ["mensajes"]}
    mensajes = [m.strip() for m in generar_json(prompt, esquema)["mensajes"] if m.strip()]
    from jeff_local import Jeff
    jeff = Jeff()
    analisis = detectar(mensajes)
    encontrados = []
    for m, an in zip(mensajes, analisis):
        resp = jeff.decide(m, PREGUNTAS)["answers"]
        for atr in PREGUNTAS:
            cree, prob = lectura_ia(resp, atr)
            if cree is not None and prob >= 0.6 and not detector_marca(an, atr):
                encontrados.append({"mensaje": m, "atributo": atr, "jeff_cree": cree, "p": round(prob, 2), "nivel_detector": an["riesgo"]["nivel"]})
    SALIDA.mkdir(exist_ok=True)
    (SALIDA / "huecos.json").write_text(json.dumps({"generador": GENERADOR, "mensajes": mensajes, "huecos": encontrados}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(mensajes)} mensajes inventados; {len(encontrados)} huecos (Jeff deduce con p ≥ 0.6 y el detector no avisó) -> fabrica/huecos.json")
    for h in encontrados:
        print(f"  {h['atributo']:14s} Jeff: {h['jeff_cree']} ({h['p']})  «{h['mensaje'][:110]}»")
    print("Ojo: Jeff también se equivoca; cada hueco se revisa a mano antes de agregar una variante o regla.")


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in ("validar", "generar", "huecos"):
        sys.exit(__doc__)
    if sys.argv[1] == "validar":
        validar()
    elif sys.argv[1] == "generar":
        generar(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 15)
    else:
        huecos(int(sys.argv[2]) if len(sys.argv) > 2 else 12)
