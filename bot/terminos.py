"""
Términos del nicho para los mensajes de WhatsApp del bot.

El sistema sirve a distintas prácticas (psicología, nutrición, fisioterapia,
tutorías, coaching...). El bot solo necesita unas cuantas palabras para sus
mensajes: cómo se llama quien recibe la atención, quien la da, la cita, etc.

Se configuran con variables de entorno (en bot/.env):
  NICHO                 Preset de palabras. Debe ser el mismo valor que
                        NEXT_PUBLIC_NICHO del panel web. Por defecto: generico.
  TERMINO_PROFESIONAL   (opcional) Sobrescribe la palabra del profesional.
  TERMINO_SESION        (opcional) Sobrescribe la palabra de la cita (singular).
  NOMBRE_ORGANIZACION   (opcional) Nombre que aparece en los mensajes.
                        Si no se define, se usa ORG_NAME.

Los presets son una copia reducida de web/src/config/nichos.ts: si agregas
un nicho allá, agrégalo también aquí (solo las palabras de abajo).
"""

from dataclasses import dataclass, replace
import logging

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class Terminos:
    persona: str        # quien recibe la atención: "paciente", "estudiante"
    profesional: str    # quien la da: "terapeuta", "docente"
    sesion: str         # la cita, singular: "sesión", "clase" (femenino)
    sesiones: str       # la cita, plural: "sesiones", "clases"
    servicio: str       # lo que se ofrece: "atención psicológica"
    proceso: str        # el proceso completo: "proceso terapéutico"
    bienvenida: str     # saludo: "Bienvenidx", "Te damos la bienvenida"
    organizacion: str   # nombre de la organización (se llena al cargar)


# Palabras de cada preset. Mismos ids que en web/src/config/nichos.ts.
PRESETS: dict[str, dict[str, str]] = {
    "psicologia-comunitaria": {
        "persona": "usuarix", "profesional": "terapeutx",
        "sesion": "sesión", "sesiones": "sesiones",
        "servicio": "atención psicológica", "proceso": "proceso terapéutico",
        "bienvenida": "Bienvenidx",
    },
    "psicologia": {
        "persona": "paciente", "profesional": "terapeuta",
        "sesion": "sesión", "sesiones": "sesiones",
        "servicio": "atención psicológica", "proceso": "proceso terapéutico",
        "bienvenida": "Te damos la bienvenida",
    },
    "nutricion": {
        "persona": "paciente", "profesional": "especialista",
        "sesion": "consulta", "sesiones": "consultas",
        "servicio": "atención nutricional", "proceso": "plan de alimentación",
        "bienvenida": "Te damos la bienvenida",
    },
    "fisioterapia": {
        "persona": "paciente", "profesional": "fisioterapeuta",
        "sesion": "sesión", "sesiones": "sesiones",
        "servicio": "fisioterapia y rehabilitación", "proceso": "tratamiento",
        "bienvenida": "Te damos la bienvenida",
    },
    "tutorias": {
        "persona": "estudiante", "profesional": "docente",
        "sesion": "clase", "sesiones": "clases",
        "servicio": "tutorías y regularización", "proceso": "plan de estudio",
        "bienvenida": "Te damos la bienvenida",
    },
    "coaching": {
        "persona": "cliente", "profesional": "coach",
        "sesion": "sesión", "sesiones": "sesiones",
        "servicio": "coaching", "proceso": "proceso de coaching",
        "bienvenida": "Te damos la bienvenida",
    },
    "generico": {
        "persona": "cliente", "profesional": "profesional",
        "sesion": "sesión", "sesiones": "sesiones",
        "servicio": "atención profesional", "proceso": "proceso",
        "bienvenida": "Te damos la bienvenida",
    },
}


def cargar_terminos(
    nicho: str = "",
    termino_profesional: str = "",
    termino_sesion: str = "",
    nombre_organizacion: str = "",
) -> Terminos:
    """Arma los términos a partir del preset y las sobrescrituras opcionales.

    Es una función aparte (sin leer variables de entorno) para poder probarla.
    Un nicho desconocido usa "generico" y deja un aviso en el log.
    """
    clave = (nicho or "").strip() or "generico"
    if clave not in PRESETS:
        logger.warning('NICHO="%s" no existe; se usa "generico". Válidos: %s', clave, ", ".join(PRESETS))
        clave = "generico"

    t = Terminos(organizacion=nombre_organizacion.strip(), **PRESETS[clave])

    # Sobrescrituras sueltas. Para la sesión solo se recibe el singular, así
    # que el plural se arma agregando "s" o "es" (sesión -> sesiones).
    if termino_profesional.strip():
        t = replace(t, profesional=termino_profesional.strip())
    if termino_sesion.strip():
        singular = termino_sesion.strip()
        plural = singular + ("es" if singular[-1] not in "aeiouáéíóú" else "s")
        plural = plural.replace("ónes", "ones")  # sesión -> sesiones
        t = replace(t, sesion=singular, sesiones=plural)
    return t


def mayuscula(texto: str) -> str:
    """Primera letra en mayúscula ("paciente" -> "Paciente")."""
    return texto[:1].upper() + texto[1:]


def _desde_config() -> Terminos:
    """Lee los valores de config.settings (que a su vez lee bot/.env)."""
    from config import settings  # import local: así este módulo se puede probar solo

    return cargar_terminos(
        settings.nicho,
        settings.termino_profesional,
        settings.termino_sesion,
        settings.nombre_organizacion or settings.org_name,
    )


# Términos activos. Úsalos así:  from terminos import T  ->  T.sesion
T: Terminos = _desde_config()
