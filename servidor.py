"""Servidor local de Huella. Solo escucha en 127.0.0.1: nada entra desde la red.

Uso:  python3 servidor.py      y abrir http://127.0.0.1:8765
Opcional: ANTHROPIC_API_KEY=... para que el chatbot final sea Claude (créditos del evento).
"""
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from huella import llm, pipeline

PUERTO = int(os.environ.get("HUELLA_PUERTO", "8765"))
RAIZ = os.path.dirname(os.path.abspath(__file__))


class Manejador(BaseHTTPRequestHandler):
    def _json(self, codigo, datos):
        cuerpo = json.dumps(datos, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            with open(os.path.join(RAIZ, "static", "index.html"), "rb") as f:
                cuerpo = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(cuerpo)))
            self.end_headers()
            self.wfile.write(cuerpo)
        elif self.path == "/api/estado":
            self._json(200, {"destino": llm.destino_chatbot(), "modelo_local": llm.MODELO_LOCAL,
                             "boveda": pipeline.boveda.cantidad()})
        elif self.path == "/api/perfiles":
            with open(os.path.join(RAIZ, "datos", "perfiles.json"), encoding="utf-8") as f:
                self._json(200, json.load(f))
        else:
            self._json(404, {"error": "no existe"})

    def do_POST(self):
        largo = int(self.headers.get("Content-Length") or 0)
        try:
            datos = json.loads(self.rfile.read(largo) or b"{}")
            mensaje = (datos.get("mensaje") or "").strip()
            if self.path == "/api/pistas":
                self._json(200, pipeline.pistas_rapidas(mensaje))
            elif self.path == "/api/revisar":
                self._json(200, pipeline.revisar(mensaje))
            elif self.path == "/api/verificar":
                self._json(200, pipeline.verificar(mensaje, datos.get("ataque_antes") or {}))
            elif self.path == "/api/enviar":
                self._json(200, pipeline.enviar(mensaje))
            elif self.path == "/api/borrar":
                pipeline.boveda.borrar()
                self._json(200, {"ok": True})
            else:
                self._json(404, {"error": "no existe"})
        except Exception as e:  # el error se muestra en pantalla, sin el mensaje de la persona
            self._json(500, {"error": "%s: %s" % (type(e).__name__, e)})

    def log_message(self, formato, *args):
        # No se registran los mensajes: solo metodo y ruta.
        sys.stderr.write("%s %s\n" % (self.command, self.path))


if __name__ == "__main__":
    servidor = ThreadingHTTPServer(("127.0.0.1", PUERTO), Manejador)
    print("Huella en http://127.0.0.1:%d  ·  chatbot final: %s" % (PUERTO, llm.destino_chatbot()))
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        pipeline.boveda.borrar()
        print("\nBóveda borrada. Chao.")
