"""EM-5 · Criterios de la base de la API."""
import math

import pytest
from flask import g
from werkzeug.exceptions import HTTPException

import ia
from auth import requiere_usuario


@requiere_usuario("estudiante")
def vista_de_estudiante():
    return {"id": g.usuario["id"], "rol": g.usuario["rol"]}


def llamar_como(app, cabecera):
    headers = {"Authorization": cabecera} if cabecera is not None else {}
    with app.test_request_context("/api/prueba", headers=headers):
        return vista_de_estudiante()


def codigo_de_error(app, cabecera):
    with pytest.raises(HTTPException) as error:
        llamar_como(app, cabecera)
    return error.value.code


def test_health(cliente):
    r = cliente.get("/api/health")
    assert r.status_code == 200
    assert r.get_json() == {"ok": True}


def test_sin_token_responde_401(app):
    assert codigo_de_error(app, None) == 401
    assert codigo_de_error(app, "Basic abc") == 401


def test_token_invalido_responde_401(app):
    assert codigo_de_error(app, "Bearer token-que-no-existe") == 401


def test_rol_incorrecto_responde_403(app):
    assert codigo_de_error(app, "Bearer token-organizacion") == 403


def test_rol_correcto_deja_el_usuario_en_g(app):
    assert llamar_como(app, "Bearer token-estudiante") == {
        "id": "00000000-0000-4000-a000-0000000000e1",
        "rol": "estudiante",
    }


def test_los_errores_son_json_en_espanol(cliente):
    r = cliente.get("/api/no-existe")
    assert r.status_code == 404
    assert r.get_json() == {"error": "No encontramos lo que buscas."}


def test_embedding_fake_determinista_y_normalizado():
    v1, v2, otro = ia.embedding("Python y SQL"), ia.embedding("Python y SQL"), ia.embedding("Docencia")
    assert len(v1) == 1536
    assert v1 == v2, "el mismo texto debe dar siempre el mismo vector"
    assert v1 != otro
    assert math.isclose(math.sqrt(sum(x * x for x in v1)), 1.0, rel_tol=1e-9)
