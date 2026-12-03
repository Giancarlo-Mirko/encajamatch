"""EM-18 · Reglas unitarias de matching y contratos de los endpoints."""
from copy import deepcopy
from math import isclose
from types import SimpleNamespace

import config
import matching


ID_ESTUDIANTE = "00000000-0000-4000-a000-0000000000e1"
ID_ESTUDIANTE_OCULTO = "00000000-0000-4000-a000-0000000000e2"
ID_ORGANIZACION = "00000000-0000-4000-a000-0000000000a1"
ID_OFERTA = "00000000-0000-4000-b000-000000000001"
ID_OFERTA_2 = "00000000-0000-4000-b000-000000000002"


def estudiante(**cambios):
    base = {
        "id": ID_ESTUDIANTE,
        "carrera": "ingenieria-de-sistemas",
        "ciclo": 8,
        "habilidades": ["python", "sql", "git"],
        "tipos_buscados": ["practica_preprofesional"],
        "modalidades": ["remoto", "hibrido", "presencial"],
        "ubigeo": "150122",
        "bloques": ["lun-tarde", "mie-tarde"],
        "horas_disponibles": 20,
        "visible_para_organizaciones": True,
        "embedding_estado": "listo",
        "perfil": {"nombre": "Estudiante ficticio"},
        "carrera_catalogo": {"nombre": "Ingeniería de Sistemas"},
    }
    return {**base, **cambios}


def oferta(**cambios):
    base = {
        "id": ID_OFERTA,
        "organizacion_id": ID_ORGANIZACION,
        "tipo": "practica_preprofesional",
        "titulo": "Práctica ficticia de datos",
        "carreras": ["ingenieria-de-sistemas"],
        "ciclo_min": 6,
        "habilidades_obligatorias": ["python", "excel"],
        "habilidades_deseables": ["git"],
        "bloques": ["lun-tarde", "mar-tarde"],
        "horas_semana": 16,
        "modalidad": "remoto",
        "ubigeo": None,
        "estado": "publicada",
        "fecha_limite": "2099-12-31",
        "embedding_estado": "listo",
        "organizacion": {"nombre": "Organización ficticia", "verificada": True},
        "ubicacion": None,
    }
    return {**base, **cambios}


def test_estudiante_que_solo_acepta_remoto_descarta_oferta_presencial():
    est = estudiante(modalidades=["remoto"])

    assert not matching.pasa_filtros(est, oferta(modalidad="presencial", ubigeo="150122"))
    assert matching.pasa_filtros(est, oferta(modalidad="remoto", ubigeo=None))


def test_sin_bloques_en_comun_se_descarta():
    assert not matching.pasa_filtros(
        estudiante(bloques=["lun-manana"]), oferta(bloques=["vie-noche"])
    )


def test_horas_de_oferta_mayores_a_disponibilidad_se_descartan():
    assert not matching.pasa_filtros(
        estudiante(horas_disponibles=12), oferta(horas_semana=13)
    )


def test_sin_horas_disponibles_registradas_no_filtra_por_horas():
    assert matching.pasa_filtros(
        estudiante(horas_disponibles=None), oferta(horas_semana=40)
    )


def test_ciclo_menor_al_minimo_se_descarta():
    assert not matching.pasa_filtros(estudiante(ciclo=5), oferta(ciclo_min=6))


def test_carrera_no_aceptada_se_descarta():
    assert not matching.pasa_filtros(
        estudiante(carrera="psicologia"), oferta(carreras=["ingenieria-de-sistemas"])
    )


def test_modalidad_presencial_o_hibrida_de_otro_departamento_se_descarta():
    est = estudiante(ubigeo="150122")

    assert not matching.pasa_filtros(est, oferta(modalidad="presencial", ubigeo="040103"))
    assert not matching.pasa_filtros(est, oferta(modalidad="hibrido", ubigeo="040103"))


def test_cercania_usa_remoto_distrito_provincia_y_departamento():
    est = estudiante(ubigeo="150122")

    assert matching.cercania(est, oferta(modalidad="remoto", ubigeo=None)) == 1.0
    assert matching.cercania(est, oferta(modalidad="presencial", ubigeo="150122")) == 1.0
    assert matching.cercania(est, oferta(modalidad="hibrido", ubigeo="150101")) == 0.7
    assert matching.cercania(est, oferta(modalidad="presencial", ubigeo="150201")) == 0.4
    assert matching.cercania(est, oferta(modalidad="presencial", ubigeo="040103")) == 0.0


def test_puntaje_esta_en_rango_y_devuelve_los_cuatro_componentes():
    puntaje, desglose = matching.puntuar(estudiante(), oferta(), similitud=0.55)

    assert 0 <= puntaje <= 100
    assert set(desglose) == {"similitud", "obligatorias", "horario", "cercania"}
    assert all(0 <= valor <= 1 for valor in desglose.values())
    assert matching.faltantes(estudiante(), oferta()) == ["excel"]


def test_pesos_del_puntaje_suman_uno():
    assert isclose(sum(config.PESOS.values()), 1)


class TablaFalsa:
    def __init__(self, supabase, nombre):
        self.supabase = supabase
        self.nombre = nombre
        self.filtros = []
        self.columnas = "*"
        self.uno = False

    def select(self, columnas="*"):
        self.columnas = columnas
        return self

    def eq(self, columna, valor):
        self.filtros.append((columna, "eq", valor))
        return self

    def in_(self, columna, valores):
        self.filtros.append((columna, "in", list(valores)))
        self.supabase.consultas_in.append((self.nombre, columna, list(valores)))
        return self

    def maybe_single(self):
        self.uno = True
        return self

    def execute(self):
        filas = [
            fila
            for fila in self.supabase.datos[self.nombre]
            if all(
                (fila.get(columna) == valor if tipo == "eq" else fila.get(columna) in valor)
                for columna, tipo, valor in self.filtros
            )
        ]
        resultado = filas[0] if self.uno and filas else (None if self.uno else filas)
        return SimpleNamespace(data=deepcopy(resultado))


class SupabaseFalso:
    def __init__(self, datos, rpc_data):
        self.datos = datos
        self.rpc_data = rpc_data
        self.consultas_in = []
        self.rpc_llamadas = []
        self.tablas_consultadas = []

    @property
    def auth(self):
        return self

    def get_user(self, token):
        ids = {"token-estudiante": ID_ESTUDIANTE, "token-organizacion": ID_ORGANIZACION}
        if token not in ids:
            raise RuntimeError("token inválido")
        return SimpleNamespace(user=SimpleNamespace(id=ids[token]))

    def table(self, nombre):
        self.tablas_consultadas.append(nombre)
        return TablaFalsa(self, nombre)

    def rpc(self, nombre, parametros):
        self.rpc_llamadas.append((nombre, parametros))
        return SimpleNamespace(
            execute=lambda: SimpleNamespace(data=deepcopy(self.rpc_data.get(nombre, [])))
        )


def instalar_supabase(monkeypatch, datos, rpc_data):
    import config

    supabase = SupabaseFalso(datos, rpc_data)
    monkeypatch.setattr(config, "supabase", lambda: supabase)
    return supabase


def base_endpoint():
    return {
        "perfiles": [
            {"id": ID_ESTUDIANTE, "rol": "estudiante"},
            {"id": ID_ORGANIZACION, "rol": "organizacion"},
        ],
        "estudiantes": [
            estudiante(),
            estudiante(
                id=ID_ESTUDIANTE_OCULTO,
                visible_para_organizaciones=False,
                perfil={"nombre": "No visible"},
            ),
        ],
        "ofertas": [
            oferta(),
            oferta(
                id=ID_OFERTA_2,
                titulo="Práctica ficticia alternativa",
                organizacion={"nombre": "ONG ficticia", "verificada": False},
            ),
        ],
        "postulaciones": [{"estudiante_id": ID_ESTUDIANTE, "oferta_id": ID_OFERTA}],
        "habilidades": [
            {"slug": "python", "nombre": "Python"},
            {"slug": "sql", "nombre": "SQL"},
            {"slug": "git", "nombre": "Git"},
            {"slug": "excel", "nombre": "Excel"},
        ],
    }


def test_endpoint_estudiante_ordena_y_devuelve_explicacion_nula(cliente, monkeypatch):
    datos = base_endpoint()
    supabase = instalar_supabase(
        monkeypatch,
        datos,
        {
            "similitud_ofertas": [
                {"oferta_id": ID_OFERTA, "similitud": 0.3},
                {"oferta_id": ID_OFERTA_2, "similitud": 0.7},
            ]
        },
    )

    respuesta = cliente.get(
        "/api/match/estudiante?limite=50",
        headers={"Authorization": "Bearer token-estudiante"},
    )

    resultados = respuesta.get_json()["resultados"]
    assert respuesta.status_code == 200
    assert [fila["oferta_id"] for fila in resultados] == [ID_OFERTA_2, ID_OFERTA]
    assert resultados[0]["puntaje"] > resultados[1]["puntaje"]
    assert resultados[0]["explicacion"] is None
    assert resultados[0]["faltantes"] == ["Excel"]
    assert set(resultados[0]["desglose"]) == {"similitud", "obligatorias", "horario", "cercania"}
    assert supabase.consultas_in == [("ofertas", "id", [ID_OFERTA, ID_OFERTA_2])]
    assert supabase.tablas_consultadas.count("habilidades") == 1


def test_endpoint_candidatos_solo_devuelve_visibles_y_exige_duena(cliente, monkeypatch):
    datos = base_endpoint()
    supabase = instalar_supabase(
        monkeypatch,
        datos,
        {
            "similitud_estudiantes": [
                {"estudiante_id": ID_ESTUDIANTE, "similitud": 0.7},
                {"estudiante_id": ID_ESTUDIANTE_OCULTO, "similitud": 0.8},
            ]
        },
    )

    respuesta = cliente.get(
        f"/api/match/ofertas/{ID_OFERTA}",
        headers={"Authorization": "Bearer token-organizacion"},
    )
    resultados = respuesta.get_json()["resultados"]
    assert respuesta.status_code == 200
    assert [fila["estudiante_id"] for fila in resultados] == [ID_ESTUDIANTE]
    assert resultados[0]["postulo"] is True
    assert resultados[0]["explicacion"] is None
    assert resultados[0]["habilidades"] == ["Python", "SQL", "Git"]
    assert resultados[0]["coincidentes"] == ["Python", "Git"]
    assert ("estudiantes", "id", [ID_ESTUDIANTE, ID_ESTUDIANTE_OCULTO]) in supabase.consultas_in
    assert supabase.tablas_consultadas.count("habilidades") == 1


def test_organizacion_que_no_es_duena_recibe_403_sin_llamar_rpc(cliente, monkeypatch):
    datos = base_endpoint()
    datos["ofertas"][0]["organizacion_id"] = "00000000-0000-4000-a000-0000000000a2"
    supabase = instalar_supabase(monkeypatch, datos, {"similitud_estudiantes": []})

    respuesta = cliente.get(
        f"/api/match/ofertas/{ID_OFERTA}",
        headers={"Authorization": "Bearer token-organizacion"},
    )

    assert respuesta.status_code == 403
    assert supabase.rpc_llamadas == []


def test_limite_invalido_se_rechaza_antes_de_consultar_el_matching(cliente, monkeypatch):
    datos = base_endpoint()
    supabase = instalar_supabase(monkeypatch, datos, {"similitud_ofertas": []})

    respuesta = cliente.get(
        "/api/match/estudiante?limite=0",
        headers={"Authorization": "Bearer token-estudiante"},
    )

    assert respuesta.status_code == 400
    assert supabase.rpc_llamadas == []
    assert "estudiantes" not in supabase.tablas_consultadas
