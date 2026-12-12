"""Arma demo_autonomo.html: la demo con detector.js y base.json adentro, para abrirla como archivo (sin servidor).

    python3 construir_demo.py
"""
import json
import re
from pathlib import Path

AQUI = Path(__file__).parent
demo = (AQUI / "demo.html").read_text(encoding="utf-8")
detector = (AQUI / "detector.js").read_text(encoding="utf-8")
base = json.loads((AQUI / "base.json").read_text(encoding="utf-8"))

codigo = re.sub(r"^export\s+", "", detector, flags=re.M)
importar = 'import { analizar, aplicar, rellenar } from "./detector.js";'
cargar = 'const base = await (await fetch("./base.json")).json();'
assert importar in demo and cargar in demo, "demo.html cambió: actualizar construir_demo.py"
salida = demo.replace(importar, "// detector.js (incluido)\n" + codigo).replace(
    cargar, "const base = " + json.dumps(base, ensure_ascii=False).replace("</", "<\\/") + ";")
(AQUI / "demo_autonomo.html").write_text(salida, encoding="utf-8")
print("demo_autonomo.html listo (%d KB)" % (len(salida.encode()) // 1024))
