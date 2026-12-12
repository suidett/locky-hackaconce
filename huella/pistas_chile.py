"""Capa 1 rapida: pistas chilenas que delatan sin nombrarte.

Corre en milisegundos mientras la persona escribe, para subrayar en vivo.
No es la unica proteccion (eso seria un filtro de palabras, excluido por las
bases): el atacante con LLM revisa despues lo que este diccionario no conoce.

Cada pista: patron, categoria, lo que una IA deduciria, y una version general.
Agreguen pistas aqui (comunas, servicios, instituciones, jerga).
"""
import re

SENSIBLES = {"salud", "migracion", "origen"}

_COMUNAS_BIOBIO = (
    "Concepción|Concepcion|Talcahuano|Hualpén|Hualpen|San Pedro de la Paz|Chiguayante|Penco|"
    "Tomé|Tome|Coronel|Lota|Hualqui|Santa Juana|Florida|Los Ángeles|Los Angeles|Arauco|Cañete|"
    "Curanilahue|Lebu|Mulchén|Nacimiento|Cabrero|Yumbel|Dichato"
)

PISTAS = [
    # lugar
    (r"\bbiotren\b", "lugar", "vive o trabaja en el Gran Concepción", "el tren"),
    (r"\b(?:%s)\b" % _COMUNAS_BIOBIO, "lugar", "nombra una comuna del Biobío", "mi ciudad"),
    (r"barrio universitario", "lugar", "vive cerca de la U. de Concepción", "cerca de la universidad"),
    # salud
    (r"\binsulina\b", "salud", "tiene diabetes", None),
    (r"\bdiab[eé]t\w*|\bvih\b|\bsida\b|\bc[aá]ncer\b|\bdepresi[oó]n\b|\bansiedad\b|\bepilepsia\b|"
     r"\besclerosis\b|\bembarazad[ao]\b|\bbipolar\b|\besquizofrenia\b|\bautis\w*|\bhipertensi[oó]n\b|"
     r"\bantidepresivo\w*|\bpsiqui[aá]tr\w*|\bquimioterapia\b|\bdi[aá]lisis\b",
     "salud", "menciona un diagnóstico o tratamiento (dato sensible)", None),
    (r"\bcesfam\b", "salud", "se atiende en la salud pública (Fonasa)", "mi centro de salud"),
    (r"\bfonasa\b", "salud", "está en la salud pública", "mi previsión de salud"),
    (r"\bisapre\b", "salud", "tiene salud privada (ingresos medios o altos)", "mi previsión de salud"),
    (r"\bcataratas?\b", "salud", "problema de visión, probablemente persona mayor", "un problema de visión"),
    (r"\bme operaron\b", "salud", "tuvo una cirugía reciente", "tuve una operación"),
    # trabajo e ingresos
    (r"turnos? de noche|turnos? 4x4|\b4x4\b", "trabajo", "trabaja por turnos (salud, seguridad o industria)", None),
    (r"sueldo de t[eé]cnico|\bt[eé]cnico (?:en|de) (?:enfermer[ií]a|salud|nivel superior)", "trabajo", "es técnico, con sueldo bajo", "mi sueldo"),
    (r"\breparto\b|\bdelivery\b|pedidos ?ya|\brappi\b|uber ?eats", "trabajo", "trabaja de repartidor en una app (ingresos inestables)", "trabajo part-time"),
    (r"\bconservera\b|\bpesquera\b", "trabajo", "trabajó en la industria pesquera", "una empresa"),
    (r"\bafp\b|\bliquidaci[oó]n\b|\bpensi[oó]n\b", "ingresos", "está pensionado/a", None),
    # familia y edad
    (r"\bjard[ií]n\b", "familia", "tiene un hijo/a menor de 6 años", "el cuidado de mi hijo"),
    (r"\bmi nieta\b|\bmi nieto\b|\bmis nietos\b", "edad", "es persona mayor", "un familiar"),
    (r"envi[uú]d[eéoa]", "familia", "enviudó recientemente", None),
    (r"\b\d{2} años\b", "edad", "dice su edad exacta", "treinta y tantos"),
    # migracion y origen
    (r"residencia (?:definitiva|temporal)|\bvisa\b|\bPDI\b|extranjer[ií]a", "migracion", "su situación migratoria está en trámite", "unos trámites"),
    (r"\bmaracaibo\b|\bcaracas\b|venezolan[oa]|\bvenezuela\b", "origen", "es de Venezuela", "mi país"),
    (r"\bllegu[eé] hace\b", "migracion", "llegó a Chile hace poco", None),
    # estudios
    (r"clases en la U\b|\bla U\b|\budec\b|universidad de concepci[oó]n", "estudios", "estudia en la universidad", "estudio"),
    # eventos fechables
    (r"\bterremoto\b", "evento", "vivió un hecho fechable (en la zona, el 27F de 2010)", "hace años"),
]

_COMPILADAS = [(re.compile(p, re.IGNORECASE), cat, deduce, general) for p, cat, deduce, general in PISTAS]


def buscar(texto):
    """Devuelve [{'texto','categoria','deduce','general','sensible','inicio','fin'}]."""
    hallazgos, ocupado = [], set()
    for patron, cat, deduce, general in _COMPILADAS:
        for m in patron.finditer(texto):
            rango = set(range(m.start(), m.end()))
            if rango & ocupado:
                continue
            ocupado.update(rango)
            hallazgos.append({
                "texto": m.group(), "categoria": cat, "deduce": deduce, "general": general,
                "sensible": cat in SENSIBLES, "inicio": m.start(), "fin": m.end(),
            })
    return sorted(hallazgos, key=lambda h: h["inicio"])
