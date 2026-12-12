"""Boveda cifrada de marcadores (parte de Danilo).

Antes de enviar, los identificadores directos (RUT, nombre, telefono, correo,
direccion...) se cambian por marcadores como [RUT_1]. El chatbot nunca ve el dato
real. Cuando responde, la boveda rellena los marcadores EN ESTE COMPUTADOR.

Cifrado:
- Cada dato real se guarda cifrado con AES-256-GCM. El marcador va como "dato
  asociado": un texto cifrado no se puede mover a otro marcador sin que falle.
- Para saber si un dato ya tiene marcador no se guarda el dato: se guarda su
  HMAC-SHA256 con la misma llave.
- Modo memoria (por defecto): la llave es aleatoria, vive solo en RAM y muere al
  cerrar. Nada toca el disco.
- Modo guardado (HUELLA_GUARDAR=1): la boveda cifrada se guarda en
  ~/.huella/boveda.json (permisos 600) y la llave en el Llavero de macOS.
- Borrar = borrado criptografico: se destruye la llave, y cualquier copia del
  archivo queda ilegible para siempre.

Lo que NO hace: no cifra lo que se le envia al chatbot (el chatbot tiene que
leerlo para responder). Por eso, lo que sale va sin identificadores directos y
con las pistas generalizadas.
"""
import base64
import hashlib
import hmac
import json
import os
import subprocess
import threading

try:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
except ImportError:  # sin la libreria, Huella no arranca la boveda: mejor fallar que guardar en claro
    AESGCM = None

_SERVICIO = "huella-boveda"
_CUENTA = "huella"
_ARCHIVO = os.environ.get("HUELLA_ARCHIVO") or os.path.join(os.path.expanduser("~"), ".huella", "boveda.json")


def _b64(b):
    return base64.b64encode(b).decode("ascii")


def _unb64(s):
    return base64.b64decode(s.encode("ascii"))


# --- llave en el Llavero de macOS (solo en modo guardado) ---
def _llave_del_llavero():
    r = subprocess.run(["security", "find-generic-password", "-a", _CUENTA, "-s", _SERVICIO, "-w"],
                       capture_output=True, text=True)
    if r.returncode == 0 and r.stdout.strip():
        return _unb64(r.stdout.strip())
    llave = AESGCM.generate_key(bit_length=256)
    # La llave entra por stdin, nunca como argumento: asi no aparece en `ps` ni en mensajes de error.
    r = subprocess.run(["security", "add-generic-password", "-a", _CUENTA, "-s", _SERVICIO, "-U", "-w"],
                       input="%s\n%s\n" % (_b64(llave), _b64(llave)), capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError("No se pudo guardar la llave en el Llavero de macOS (código %d)." % r.returncode)
    return llave


def _borrar_del_llavero():
    subprocess.run(["security", "delete-generic-password", "-a", _CUENTA, "-s", _SERVICIO],
                   capture_output=True)


class Boveda:
    def __init__(self, guardar=None):
        if AESGCM is None:
            raise RuntimeError("Falta la librería de cifrado: pip install -r requirements.txt")
        self.guardar = (os.environ.get("HUELLA_GUARDAR") == "1") if guardar is None else guardar
        self._lock = threading.Lock()
        self._iniciar()

    def _iniciar(self):
        self._llave = _llave_del_llavero() if self.guardar else AESGCM.generate_key(bit_length=256)
        self._aes = AESGCM(self._llave)
        self._cifrados = {}     # marcador -> {"n": nonce, "c": texto cifrado}
        self._indice = {}       # hmac(dato) -> marcador
        self._contador = {}
        if self.guardar and os.path.exists(_ARCHIVO):
            with open(_ARCHIVO, encoding="utf-8") as f:
                d = json.load(f)
            self._cifrados, self._indice, self._contador = d["cifrados"], d["indice"], d["contador"]

    # --- piezas de cifrado ---
    def _huella(self, valor):
        return hmac.new(self._llave, valor.encode("utf-8"), hashlib.sha256).hexdigest()

    def _cifrar(self, marcador, valor):
        nonce = os.urandom(12)
        c = self._aes.encrypt(nonce, valor.encode("utf-8"), marcador.encode("utf-8"))
        return {"n": _b64(nonce), "c": _b64(c)}

    def _descifrar(self, marcador, caja):
        return self._aes.decrypt(_unb64(caja["n"]), _unb64(caja["c"]), marcador.encode("utf-8")).decode("utf-8")

    def _persistir(self):
        if not self.guardar:
            return
        os.makedirs(os.path.dirname(_ARCHIVO), mode=0o700, exist_ok=True)
        tmp = _ARCHIVO + ".tmp"
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump({"cifrados": self._cifrados, "indice": self._indice, "contador": self._contador}, f)
        os.replace(tmp, _ARCHIVO)

    # --- lo que usa el harness ---
    def _marcador(self, tipo, valor):
        h = self._huella(valor)
        if h in self._indice:
            return self._indice[h]
        n = self._contador.get(tipo, 0) + 1
        self._contador[tipo] = n
        m = "[%s_%d]" % (tipo, n)
        self._cifrados[m] = self._cifrar(m, valor)
        self._indice[h] = m
        return m

    def proteger(self, texto, hallazgos):
        """Reemplaza cada hallazgo {'tipo','texto','inicio','fin'} por su marcador."""
        with self._lock:
            partes, ultimo = [], 0
            for h in sorted(hallazgos, key=lambda h: h["inicio"]):
                partes.append(texto[ultimo:h["inicio"]])
                partes.append(self._marcador(h["tipo"], h["texto"]))
                ultimo = h["fin"]
            partes.append(texto[ultimo:])
            if hallazgos:
                self._persistir()
            return "".join(partes)

    def rellenar(self, texto):
        with self._lock:
            for m, caja in self._cifrados.items():
                if m in texto:
                    texto = texto.replace(m, self._descifrar(m, caja))
            return texto

    def cantidad(self):
        return len(self._cifrados)

    def vista_cifrada(self):
        """Lo que veria alguien que robe la boveda: marcadores y bytes ilegibles."""
        with self._lock:
            return {m: caja["c"][:24] + "…" for m, caja in self._cifrados.items()}

    def borrar(self):
        """Borrado criptografico: se destruye la llave y se crea una nueva."""
        with self._lock:
            if self.guardar:
                if os.path.exists(_ARCHIVO):
                    os.remove(_ARCHIVO)
                _borrar_del_llavero()
            self._iniciar()
