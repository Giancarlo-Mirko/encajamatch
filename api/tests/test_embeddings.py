"""EM-17 · Regeneración segura de embeddings."""
from copy import deepcopy
from types import SimpleNamespace

import config
import ia


ID_ESTUDIANTE = "00000000-0000-4000-a000-0000000000e1"
ID_ORGANIZACION = "00000000-0000-4000-a000-0000000000a1"
ID_OFERTA = "00000000-0000-4000-b000-000000000001"
ID_OTRA_OFERTA = "00000000-0000-4000-b000-000000000002"


class TablaFalsa:
    """Implementa el subconjunto de supabase-py utilizado por EM-17."""

    def __init__(self, datos, nombre):
        self.datos = datos
        self.nombre = nombre
        self.filtros = []
        self.accion = "select"
        self.payload = None
        self.uno = False

    def select(self, *_columnas):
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
            data = coinciden
        elif self.accion == "delete":
            self.datos[self.nombre] = [fila for fila in filas if fila not in coinciden]
            data = coinciden
        else:
            data = coinciden[0] if self.uno and coinciden else (None if self.uno else coinciden)
        return SimpleNamespace(data=data)


class SupabaseFalso:
    def __init__(self, datos):
        self.datos = datos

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


def crear_base():
    return {
        "perfiles": [
            {"id": ID_ESTUDIANTE, "rol": "estudiante"},
            {"id": ID_ORGANIZACION, "rol": "organizacion"},
        ],
        "estudiantes": [
            {
                "id": ID_ESTUDIANTE,
                "carrera": "software",
                "habilidades": ["python", "sql"],
                "presentacion": "Busco prácticas de desarrollo.",
                "cv_texto": "Proyecto académico ficticio.",
                "embedding_estado": "pendiente",
            }
        ],
        "ofertas": [
            {
                "id": ID_OFERTA,
                "organizacion_id": ID_ORGANIZACION,
                "estado": "publicada",
                "titulo": "Prácticas de desarrollo",
                "actividades": "Crear herramientas internas.",
                "responsabilidades": "Documentar los cambios.",
                "carreras": [],
                "habilidades_obligatorias": ["python"],
                "habilidades_deseables": ["sql"],
                "embedding_estado": "pendiente",
            },
            {
                "id": ID_OTRA_OFERTA,
                "organizacion_id": "00000000-0000-4000-a000-0000000000b2",
                "estado": "publicada",
                "titulo": "Oferta de otra organización",
                "embedding_estado": "pendiente",
            },
        ],
        "explicaciones": [
            {"estudiante_id": ID_ESTUDIANTE, "oferta_id": ID_OFERTA, "texto": "caché estudiante"},
            {"estudiante_id": ID_ESTUDIANTE, "oferta_id": ID_OTRA_OFERTA, "texto": "otra caché"},
        ],
    }


def instalar_base(monkeypatch, datos):
    supabase = SupabaseFalso(datos)
    monkeypatch.setattr(config, "supabase", lambda: supabase)
    return supabase


def test_texto_estudiante_no_incluye_datos_personales_y_trunca_cv():
    estudiante = {
        "carrera": "software",
        "habilidades": ["python", "sql"],
        "presentacion": "Me interesan los datos.",
        "cv_texto": "x" * 20_001,
        "nombre": "Nombre personal omitido",
        "edad": 99,
        "genero": "dato omitido",
        "foto": "foto-privada.jpg",
        "correo": "correo-privado@example.test",
    }

    texto = ia.texto_estudiante(estudiante)

    assert "software" in texto and "python" in texto and "Me interesan" in texto
    assert texto.endswith("x" * 20_000)
    for dato_personal in ("Nombre personal omitido", "99", "dato omitido", "foto-privada", "correo-privado"):
        assert dato_personal not in texto


def test_texto_oferta_usa_solo_campos_semanticos():
    oferta = {
        "titulo": "Prácticas de datos",
        "actividades": "Analizar información.",
        "responsabilidades": "Documentar resultados.",
        "carreras": ["software", "estadistica"],
        "habilidades_obligatorias": ["python"],
        "habilidades_deseables": ["sql"],
        "nombre_contacto": "Contacto omitido",
        "correo": "privado@example.test",
        "direccion": "Dirección omitida",
    }

    texto = ia.texto_oferta(oferta)

    assert all(dato in texto for dato in ("Prácticas de datos", "Analizar información", "software", "python", "sql"))
    assert "Contacto omitido" not in texto
    assert "privado@example.test" not in texto
    assert "Dirección omitida" not in texto


def test_endpoint_estudiante_guarda_modelo_y_borra_explicaciones(cliente, monkeypatch):
    datos = crear_base()
    instalar_base(monkeypatch, datos)
    monkeypatch.setattr(ia, "embedding", lambda _texto: [0.25, -0.5])
    monkeypatch.setattr(config, "EMBEDDING_MODEL", "modelo-prueba")

    respuesta = cliente.post(
        "/api/embeddings/estudiante",
        headers={"Authorization": "Bearer token-estudiante"},
    )

    assert respuesta.status_code == 200
    assert respuesta.get_json() == {"embedding_estado": "listo"}
    estudiante = datos["estudiantes"][0]
    assert estudiante["embedding"] == [0.25, -0.5]
    assert estudiante["embedding_modelo"] == "modelo-prueba"
    assert estudiante["embedding_estado"] == "listo"
    assert datos["explicaciones"] == []


def test_endpoint_oferta_regenera_y_borra_solo_sus_explicaciones(cliente, monkeypatch):
    datos = crear_base()
    instalar_base(monkeypatch, datos)
    monkeypatch.setattr(ia, "embedding", lambda _texto: [1.0])

    respuesta = cliente.post(
        f"/api/embeddings/ofertas/{ID_OFERTA}",
        headers={"Authorization": "Bearer token-organizacion"},
    )

    assert respuesta.status_code == 200
    oferta = datos["ofertas"][0]
    assert oferta["embedding"] == [1.0]
    assert oferta["embedding_modelo"] == config.EMBEDDING_MODEL
    assert oferta["embedding_estado"] == "listo"
    assert [fila["oferta_id"] for fila in datos["explicaciones"]] == [ID_OTRA_OFERTA]


def test_organizacion_ajena_recibe_403(cliente, monkeypatch):
    datos = crear_base()
    instalar_base(monkeypatch, datos)
    llamada = []
    monkeypatch.setattr(ia, "embedding", lambda _texto: llamada.append(_texto) or [1.0])

    respuesta = cliente.post(
        f"/api/embeddings/ofertas/{ID_OTRA_OFERTA}",
        headers={"Authorization": "Bearer token-organizacion"},
    )

    assert respuesta.status_code == 403
    assert llamada == []


def test_oferta_inexistente_responde_404(cliente, monkeypatch):
    instalar_base(monkeypatch, crear_base())

    respuesta = cliente.post(
        "/api/embeddings/ofertas/00000000-0000-4000-b000-000000000099",
        headers={"Authorization": "Bearer token-organizacion"},
    )

    assert respuesta.status_code == 404


def test_fallo_de_ia_marca_error_y_borra_cache(cliente, monkeypatch):
    datos = crear_base()
    instalar_base(monkeypatch, datos)

    def falla(_texto):
        raise RuntimeError("proveedor temporalmente no disponible")

    monkeypatch.setattr(ia, "embedding", falla)
    respuesta = cliente.post(
        "/api/embeddings/estudiante",
        headers={"Authorization": "Bearer token-estudiante"},
    )

    assert respuesta.status_code == 503
    assert respuesta.get_json() == {"error": "No pudimos actualizar tus recomendaciones; reintenta en unos minutos."}
    assert datos["estudiantes"][0]["embedding_estado"] == "error"
    assert datos["explicaciones"] == []


def test_comando_regenera_todos_los_estudiantes_y_solo_ofertas_publicadas(app, monkeypatch):
    datos = crear_base()
    datos["estudiantes"].append(
        {"id": "estudiante-2", "carrera": "civil", "embedding_estado": "pendiente"}
    )
    datos["ofertas"].append(
        {
            "id": "oferta-borrador",
            "organizacion_id": ID_ORGANIZACION,
            "estado": "borrador",
            "titulo": "No regenerar",
            "embedding_estado": "pendiente",
        }
    )
    instalar_base(monkeypatch, datos)
    monkeypatch.setattr(ia, "embedding", lambda _texto: [0.5])

    resultado = app.test_cli_runner().invoke(args=["regenerar-embeddings"])

    assert resultado.exit_code == 0, resultado.output
    assert "2 estudiantes y 2 ofertas publicadas; 0 errores" in resultado.output
    assert all(fila["embedding_estado"] == "listo" for fila in datos["estudiantes"])
    assert all(
        fila["embedding_estado"] == "listo"
        for fila in datos["ofertas"]
        if fila["estado"] == "publicada"
    )
    assert next(f for f in datos["ofertas"] if f["id"] == "oferta-borrador")["embedding_estado"] == "pendiente"
