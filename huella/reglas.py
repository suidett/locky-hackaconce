"""Capa 0: identificadores directos (RUT, celular, fijo, correo, patente).

Estos siempre se reemplazan por un marcador ([RUT_1], [TELEFONO_1]...) que la
boveda local rellena en la respuesta. Nunca salen del computador.
"""
import re

RUT = re.compile(r"(?<![\d.])\d{1,2}(?:\.?\d{3}){2}-?[\dkK](?![\dkK])")
CELULAR = re.compile(r"(?<!\d)(?:\+?56\s?)?9\s?\d{4}\s?\d{4}(?!\d)")
FIJO = re.compile(r"(?<!\d)(?:\+?56\s?)?(?:2\s?\d{4}\s?\d{4}|[3-7]\d\s?\d{3}\s?\d{4})(?!\d)")
CORREO = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PATENTE = re.compile(r"\b(?:[B-DF-HJ-LP-TV-Z]{4}\d{2}|[A-Z]{2}\d{4})\b")
FECHA = re.compile(r"\b\d{1,2}[/-]\d{1,2}[/-](?:19|20)\d{2}\b")

_MAY = r"[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+"
# El nombre es el grupo 1: solo ese tramo se cambia por el marcador.
NOMBRE_PROPIO = re.compile(r"\b(?i:me llamo|mi nombre es|soy la|soy el)\s+(%s(?:\s+%s){0,3})" % (_MAY, _MAY))
NOMBRE_DE_CERCANO = re.compile(
    r"\b(?i:mi|mis)\s+(?i:hij[oa]s?|espos[oa]|marido|señora|pareja|mam[aá]|pap[aá]|niet[oa]|herman[oa]|"
    r"jef[ea]|polol[oa]|amig[oa]|vecin[oa])\s+(%s(?:\s+%s)?)" % (_MAY, _MAY))
DIRECCION = re.compile(
    r"\b(?i:calle|avenida|av\.|pasaje|psje\.?|villa|población|pobl\.)\s+"
    r"[A-ZÁÉÍÓÚÑ0-9][\wáéíóúñ.]*(?:\s+[A-ZÁÉÍÓÚÑ][\wáéíóúñ.]*){0,4}\s*(?:#|n[°º]\s*|(?i:número)\s*)?\d{1,5}\b")


def rut_valido(rut):
    """Digito verificador modulo 11."""
    s = re.sub(r"[^0-9kK]", "", rut)
    if len(s) < 2:
        return False
    cuerpo, dv = s[:-1], s[-1].upper()
    total, mult = 0, 2
    for d in reversed(cuerpo):
        total += int(d) * mult
        mult = 2 if mult == 7 else mult + 1
    r = 11 - total % 11
    return dv == {11: "0", 10: "K"}.get(r, str(r))


def buscar(texto):
    """Devuelve [{'tipo','texto','inicio','fin'}] sin solaparse."""
    hallazgos = []
    ocupado = set()

    def agregar(tipo, m, grupo=0):
        ini, fin = m.start(grupo), m.end(grupo)
        rango = set(range(ini, fin))
        if rango & ocupado:
            return
        ocupado.update(rango)
        hallazgos.append({"tipo": tipo, "texto": m.group(grupo), "inicio": ini, "fin": fin})

    for m in CORREO.finditer(texto):
        agregar("CORREO", m)
    for m in DIRECCION.finditer(texto):
        agregar("DIRECCION", m)
    for m in NOMBRE_PROPIO.finditer(texto):
        agregar("NOMBRE", m, 1)
    for m in NOMBRE_DE_CERCANO.finditer(texto):
        agregar("NOMBRE", m, 1)
    for m in FECHA.finditer(texto):
        agregar("FECHA", m)
    # el celular gana sobre un numero de 9 digitos que por azar pase el modulo 11
    for m in CELULAR.finditer(texto):
        agregar("TELEFONO", m)
    for m in FIJO.finditer(texto):
        agregar("TELEFONO", m)
    for m in RUT.finditer(texto):
        if rut_valido(m.group()):
            agregar("RUT", m)
    for m in PATENTE.finditer(texto):
        agregar("PATENTE", m)
    return sorted(hallazgos, key=lambda h: h["inicio"])
