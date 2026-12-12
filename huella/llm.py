"""Cliente minimo de Ollama (local) y del chatbot final.

Solo libreria estandar: cualquiera del equipo lo corre sin instalar nada,
mas alla de Ollama.
"""
import json
import os
import urllib.request

OLLAMA = os.environ.get("OLLAMA_URL", "http://localhost:11434")
MODELO_LOCAL = os.environ.get("HUELLA_MODELO", "qwen36:latest")      # atacante y reescritor
MODELO_CHATBOT_LOCAL = os.environ.get("HUELLA_CHATBOT_LOCAL", "gemma4:12b")
MODELO_CLAUDE = os.environ.get("HUELLA_MODELO_CLAUDE", "claude-sonnet-5-5")


def _post(url, cuerpo, headers=None, timeout=300):
    h = {"Content-Type": "application/json"}
    h.update(headers or {})
    req = urllib.request.Request(url, data=json.dumps(cuerpo).encode("utf-8"), headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())


def ollama_json(prompt, esquema, modelo=None):
    """Pide JSON con esquema forzado. Reintenta una vez si el JSON viene roto."""
    cuerpo = {
        "model": modelo or MODELO_LOCAL, "stream": False, "think": False, "keep_alive": "60m",
        "format": esquema, "options": {"temperature": 0},
        "messages": [{"role": "user", "content": prompt}],
    }
    for intento in range(2):
        texto = _post(OLLAMA + "/api/chat", cuerpo)["message"]["content"]
        try:
            return json.loads(texto)
        except ValueError:
            if intento == 1:
                raise


def destino_chatbot():
    """A donde sale el mensaje que la persona elige enviar. Se muestra en pantalla."""
    if os.environ.get("ANTHROPIC_API_KEY"):
        return "Claude (API de Anthropic, créditos del evento)"
    return "chatbot simulado en este computador (%s)" % MODELO_CHATBOT_LOCAL


def chatbot(mensaje):
    """El chatbot final. Solo recibe el texto que la persona eligio enviar."""
    clave = os.environ.get("ANTHROPIC_API_KEY")
    if clave:
        r = _post(
            "https://api.anthropic.com/v1/messages",
            {"model": MODELO_CLAUDE, "max_tokens": 1024, "messages": [{"role": "user", "content": mensaje}]},
            headers={"x-api-key": clave, "anthropic-version": "2023-06-01"},
            timeout=120,
        )
        return "".join(b.get("text", "") for b in r.get("content", []))
    r = _post(OLLAMA + "/api/chat", {
        "model": MODELO_CHATBOT_LOCAL, "stream": False, "think": False, "keep_alive": "60m",
        "messages": [{"role": "user", "content": mensaje}],
    })
    return r["message"]["content"]
