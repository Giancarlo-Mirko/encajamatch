"""EM-16 · Extracción segura de texto del CV y regeneración del embedding."""
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace

import config
import cv


RUTA_FIXTURES = Path(__file__).parent / "fixtures"
ID_ESTUDIANTE = "00000000-0000-4000-a000-0000000000e1"
ID_ORGANIZACION = "00000000-0000-4000-a000-0000000000a1"


class TablaFalsa:
    def __init__(self, datos, nombre):
        self.datos = datos
        self.nombre = nombre
        self.columnas = "*"
        self.filtros = []
        self.accion = "select"
        self.payload = None
        self.uno = False

    def select(self, columnas="*"):
        self.columnas = columnas
        self.accion = "select"
        return self

    def eq(self, columna, valor):
        self.filtros.append((columna, valor))
        return self

    def maybe_single(self):
        self.uno = True
        return self

    def update(self, payload):
        self.accion = "update"
        self.payload = payload
        return self

    def delete(self):
        self.accion = "delete"
        return self

    def execute(self):
        filas = self.datos[self.nombre]
        coinciden = [
            fila
            for fila in filas
            if all(fila.get(columna) == valor for columna, valor in self.filtros)
        ]
        if self.accion == "update":
            for fila in coinciden:
                fila.update(deepcopy(self.payload))
            resultado = coinciden
        elif self.accion == "delete":
            self.datos[self.nombre] = [fila for fila in filas if fila not in coinciden]
            resultado = coinciden
        else:
            if self.columnas != "*":
                campos = [campo.strip() for campo in self.columnas.split(",")]
                coinciden = [{campo: fila.get(campo) for campo in campos} for fila in coinciden]
            resultado = coinciden[0] if self.uno and coinciden else (None if self.uno else coinciden)
        return SimpleNamespace(data=resultado)


class StorageFalsa:
    def __init__(self, pdf_bytes):
        self.pdf_bytes = pdf_bytes
        self.bucket = None
        self.ruta = None

    def from_(self, bucket):
        self.bucket = bucket
        return self

    def download(self, ruta):
        self.ruta = ruta
        return self.pdf_bytes


class SupabaseFalso:
    def __init__(self, pdf_bytes, cv_path=f"{ID_ESTUDIANTE}/cv.pdf"):
        self.datos = {
            "perfiles": [
                {"id": ID_ESTUDIANTE, "rol": "estudiante"},
                {"id": ID_ORGANIZACION, "rol": "organizacion"},
            ],
            "estudiantes": [
                {
                    "id": ID_ESTUDIANTE,
                    "carrera": "ingenieria-de-sistemas",
                    "habilidades": ["python", "sql"],
                    "presentacion": "Busco una práctica ficticia.",
                    "cv_path": cv_path,
                    "cv_texto": None,
                    "embedding_estado": "pendiente",
                }
            ],
            "explicaciones": [
                {"estudiante_id": ID_ESTUDIANTE, "oferta_id": "oferta-1"}
            ],
        }
        self.storage = StorageFalsa(pdf_bytes)

    @property
    def auth(self):
        return self

    def get_user(self, token):
        usuarios = {
            "token-estudiante": ID_ESTUDIANTE,
            "token-organizacion": ID_ORGANIZACION,
        }
        if token not in usuarios:
            raise RuntimeError("token inválido")
        return SimpleNamespace(user=SimpleNamespace(id=usuarios[token]))

    def table(self, nombre):
        return TablaFalsa(self.datos, nombre)


def instalar_supabase(monkeypatch, pdf_bytes, cv_path=f"{ID_ESTUDIANTE}/cv.pdf"):
    supabase = SupabaseFalso(pdf_bytes, cv_path)
    monkeypatch.setattr(config, "supabase", lambda: supabase)
    return supabase


def test_extraer_texto_desde_pdf_con_texto_y_normaliza_espacios():
    pdf_bytes = (RUTA_FIXTURES / "cv_texto.pdf").read_bytes()

    texto = cv.extraer_texto(pdf_bytes)

    assert len(texto) >= 100
    assert "  " not in texto
    assert "CV ficticio de prueba" in texto


def test_extraer_texto_lanza_error_para_pdf_de_solo_imagen():
    pdf_bytes = (RUTA_FIXTURES / "cv_imagen.pdf").read_bytes()

    try:
        cv.extraer_texto(pdf_bytes)
    except cv.CvSinTexto as error:
        assert str(error) == "Tu CV parece una imagen escaneada; sube un PDF con texto."
    else:
        raise AssertionError("Se esperaba CvSinTexto para el PDF de solo imagen.")


def test_extraer_texto_trunca_a_veinte_mil_caracteres(monkeypatch):
    pdf_bytes = (RUTA_FIXTURES / "cv_texto.pdf").read_bytes()
    texto_largo = "Texto ficticio extenso de CV. " * 1_000

    # El test del límite aísla la lógica del PDF y controla la longitud extraída.
    class PaginaFalsa:
        def extract_text(self):
            return texto_largo

    class LectorFalso:
        pages = [PaginaFalsa()]

    monkeypatch.setattr(cv, "PdfReader", lambda _bytes: LectorFalso())
    assert len(cv.extraer_texto(pdf_bytes)) == 20_000


def test_endpoint_ignora_cv_path_manipulado_y_descarga_solo_ruta_propia(cliente, monkeypatch):
    pdf_bytes = (RUTA_FIXTURES / "cv_texto.pdf").read_bytes()
    supabase = instalar_supabase(monkeypatch, pdf_bytes, cv_path="otro-estudiante/cv.pdf")

    respuesta = cliente.post(
        "/api/cv/procesar",
        headers={"Authorization": "Bearer token-estudiante"},
    )

    estudiante = supabase.datos["estudiantes"][0]
    assert respuesta.status_code == 200
    assert respuesta.get_json() == {"embedding_estado": "listo"}
    assert estudiante["cv_texto"] and len(estudiante["cv_texto"]) >= 100
    assert estudiante["embedding_estado"] == "listo"
    assert estudiante["embedding_modelo"] == config.EMBEDDING_MODEL
    assert len(estudiante["embedding"]) == config.DIMENSIONES
    assert supabase.storage.bucket == "cvs"
    assert supabase.storage.ruta == f"{ID_ESTUDIANTE}/cv.pdf"
    assert supabase.datos["explicaciones"] == []


def test_pdf_escaneado_responde_422_y_rehace_el_vector_solo_con_el_perfil(cliente, monkeypatch):
    pdf_bytes = (RUTA_FIXTURES / "cv_imagen.pdf").read_bytes()
    supabase = instalar_supabase(monkeypatch, pdf_bytes)
    supabase.datos["estudiantes"][0]["cv_texto"] = "Texto del CV anterior que ya fue reemplazado."

    respuesta = cliente.post(
        "/api/cv/procesar",
        headers={"Authorization": "Bearer token-estudiante"},
    )

    assert respuesta.status_code == 422
    assert respuesta.get_json() == {
        "error": "Tu CV parece una imagen escaneada; sube un PDF con texto."
    }
    # EM-38: el estudiante no se queda sin recomendaciones por un PDF escaneado.
    assert supabase.datos["estudiantes"][0]["embedding_estado"] == "listo"
    assert supabase.datos["estudiantes"][0]["cv_texto"] is None


def test_organizacion_recibe_403(cliente, monkeypatch):
    pdf_bytes = (RUTA_FIXTURES / "cv_texto.pdf").read_bytes()
    supabase = instalar_supabase(monkeypatch, pdf_bytes)

    respuesta = cliente.post(
        "/api/cv/procesar",
        headers={"Authorization": "Bearer token-organizacion"},
    )

    assert respuesta.status_code == 403
    assert supabase.storage.ruta is None


def test_estudiante_sin_cv_recibe_404(cliente, monkeypatch):
    pdf_bytes = (RUTA_FIXTURES / "cv_texto.pdf").read_bytes()
    supabase = instalar_supabase(monkeypatch, pdf_bytes, cv_path=None)

    respuesta = cliente.post(
        "/api/cv/procesar",
        headers={"Authorization": "Bearer token-estudiante"},
    )

    assert respuesta.status_code == 404
    assert respuesta.get_json() == {"error": "Todavía no subiste tu CV."}
