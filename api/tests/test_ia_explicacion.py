"""EM-19 · Prompt y llamada al modelo de explicación."""
import json
from types import SimpleNamespace

import config
import ia
import pytest


def datos_ejemplo():
    return {
        "habilidades_coincidentes": ["Python", "SQL"],
        "habilidades_faltantes": ["Power BI"],
        "habilidades_obligatorias": ["SQL", "Power BI"],
        "bloques_coincidentes": ["lun-tarde", "mie-tarde"],
        "modalidad": "remoto",
    }


def test_explicar_fake_usa_datos_dados_y_no_inventa(monkeypatch):
    monkeypatch.setattr(config, "IA_MODO", "fake")
    datos = datos_ejemplo()
    datos["cv_texto"] = "No debe incorporarse a la explicación."

    explicacion = ia.explicar(datos)

    assert "Python, SQL" in explicacion
    assert "Power BI" in explicacion
    assert "lunes por la tarde, miércoles por la tarde" in explicacion
    assert "remoto" in explicacion
    assert "Tus " not in explicacion
    assert "Tu " not in explicacion
    assert "Te falta" not in explicacion
    assert "No debe incorporarse" not in explicacion
    assert len(explicacion.splitlines()) in (2, 3)


def test_explicar_real_usa_modelo_temperatura_baja_datos_estructurados_y_timeout(monkeypatch):
    llamadas = []
    opciones = []

    class Completions:
        def create(self, **parametros):
            llamadas.append(parametros)
            return SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content="Primera línea.\nSegunda línea."))]
            )

    class ClienteFalso:
        chat = SimpleNamespace(completions=Completions())

        def with_options(self, **parametros):
            opciones.append(parametros)
            return self

    cliente_falso = ClienteFalso()
    datos = datos_ejemplo()
    datos["cv_texto"] = "CV privado que no debe enviarse."

    monkeypatch.setattr(config, "IA_MODO", "real")
    monkeypatch.setattr(config, "LLM_MODEL", "gpt-4o-mini")
    monkeypatch.setattr(ia, "_openai", lambda: cliente_falso)
    explicacion = ia.explicar(datos)

    llamada = llamadas[0]
    assert explicacion == "Primera línea.\nSegunda línea."
    assert llamada["model"] == "gpt-4o-mini"
    assert llamada["temperature"] <= 0.3
    assert llamada["timeout"] == 10
    assert opciones == [{"timeout": 10, "max_retries": 0}]
    assert "v1" in llamada["messages"][0]["content"]
    datos_enviados = json.loads(llamada["messages"][1]["content"])
    assert datos_enviados == {
        campo: valor for campo, valor in datos.items() if campo in ia.CAMPOS_EXPLICACION
    } | {"bloques_coincidentes": ["lunes por la tarde", "miércoles por la tarde"]}
    assert "CV privado" not in llamada["messages"][1]["content"]


def test_explicar_real_rechaza_respuesta_que_no_tenga_2_o_3_oraciones(monkeypatch):
    class Completions:
        def create(self, **_parametros):
            return SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content="Una sola línea."))]
            )

    class ClienteFalso:
        chat = SimpleNamespace(completions=Completions())

        def with_options(self, **_parametros):
            return self

    cliente_falso = ClienteFalso()
    monkeypatch.setattr(config, "IA_MODO", "real")
    monkeypatch.setattr(ia, "_openai", lambda: cliente_falso)

    with pytest.raises(ValueError, match="2 o 3 oraciones"):
        ia.explicar(datos_ejemplo())


def test_explicar_real_separa_en_lineas_un_parrafo_de_3_oraciones(monkeypatch):
    """Con IA real, gpt-4o-mini suele devolver las oraciones en un solo párrafo (EM-32)."""
    parrafo = "Coinciden Figma y Diseño gráfico. Comparten la tarde del martes. La modalidad es remota."

    class Completions:
        def create(self, **_parametros):
            return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=parrafo))])

    class ClienteFalso:
        chat = SimpleNamespace(completions=Completions())

        def with_options(self, **_parametros):
            return self

    monkeypatch.setattr(config, "IA_MODO", "real")
    monkeypatch.setattr(ia, "_openai", lambda: ClienteFalso())

    assert ia.explicar(datos_ejemplo()) == (
        "Coinciden Figma y Diseño gráfico.\nComparten la tarde del martes.\nLa modalidad es remota."
    )
