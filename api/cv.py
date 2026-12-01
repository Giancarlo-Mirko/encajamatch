"""Extracción y limpieza básica del texto de CV en PDF."""
from io import BytesIO

from pypdf import PdfReader


MAX_CARACTERES = 20_000
MIN_CARACTERES = 100


class CvSinTexto(Exception):
    """El PDF no contiene suficiente texto para procesar el CV."""


def extraer_texto(pdf_bytes: bytes) -> str:
    """Extrae, normaliza y limita el texto útil de un PDF."""
    lector = PdfReader(BytesIO(pdf_bytes))
    texto = " ".join(pagina.extract_text() or "" for pagina in lector.pages)
    texto = " ".join(texto.split())[:MAX_CARACTERES].strip()
    if len(texto) < MIN_CARACTERES:
        raise CvSinTexto("Tu CV parece una imagen escaneada; sube un PDF con texto.")
    return texto
