"""EM-18 · Reglas unitarias de matching y contratos de los endpoints."""
from copy import deepcopy
from math import isclose
from types import SimpleNamespace

import config
import ia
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
        self.upsert_datos = None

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

    def upsert(self, datos):
        self.upsert_datos = deepcopy(datos)
        return self

    def execute(self):
        if self.upsert_datos is not None:
            filas = self.supabase.datos[self.nombre]
            llave = ("estudiante_id", "oferta_id")
            existente = next(
                (
                    fila
                    for fila in filas
                    if all(fila.get(campo) == self.upsert_datos[campo] for campo in llave)
                ),
                None,
            )
            if existente:
                existente.update(self.upsert_datos)
            else:
                filas.append(self.upsert_datos)
            return SimpleNamespace(data=deepcopy(self.upsert_datos))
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
        "explicaciones": [],
        "habilidades": [
            {"slug": "python", "nombre": "Python"},
            {"slug": "sql", "nombre": "SQL"},
            {"slug": "git", "nombre": "Git"},
            {"slug": "excel", "nombre": "Excel"},
        ],
    }


def test_endpoint_estudiante_ordena_y_devuelve_explicacion_nula(cliente, monkeypatch):
    monkeypatch.setattr(config, "IA_MODO", "fake")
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
    assert "Python" in resultados[0]["explicacion"]
    assert "Excel" in resultados[0]["explicacion"]
    assert resultados[0]["faltantes"] == ["Excel"]
    assert set(resultados[0]["desglose"]) == {"similitud", "obligatorias", "horario", "cercania"}
    assert supabase.consultas_in == [("ofertas", "id", [ID_OFERTA, ID_OFERTA_2])]
    assert supabase.tablas_consultadas.count("habilidades") == 1


def test_endpoint_candidatos_solo_devuelve_visibles_y_exige_duena(cliente, monkeypatch):
    monkeypatch.setattr(config, "IA_MODO", "fake")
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
    assert "Python" in resultados[0]["explicacion"]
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


def test_endpoint_explica_solo_top5_y_reutiliza_cache_fake(cliente, monkeypatch):
    monkeypatch.setattr(config, "IA_MODO", "fake")
    datos = base_endpoint()
    ofertas = [datos["ofertas"][0]]
    for numero in range(2, 8):
        ofertas.append(
            oferta(
                id=f"00000000-0000-4000-b000-{numero:012d}",
                titulo=f"Oferta ficticia {numero}",
            )
        )
    datos["ofertas"] = ofertas
    datos["estudiantes"][0]["cv_texto"] = "Texto de CV que nunca debe llegar al LLM."
    similitudes = [
        {"oferta_id": fila["id"], "similitud": 0.5} for fila in ofertas
    ]
    supabase = instalar_supabase(monkeypatch, datos, {"similitud_ofertas": similitudes})
    explicaciones_original = ia.explicar
    entradas = []

    def contar_llamadas(datos_estructurados):
        entradas.append(deepcopy(datos_estructurados))
        return explicaciones_original(datos_estructurados)

    monkeypatch.setattr(ia, "explicar", contar_llamadas)
    headers = {"Authorization": "Bearer token-estudiante"}

    primera = cliente.get("/api/match/estudiante?limite=50", headers=headers)
    resultados = primera.get_json()["resultados"]

    assert primera.status_code == 200
    assert len(resultados) == 7
    assert all(fila["explicacion"] for fila in resultados[:5])
    assert all(fila["explicacion"] is None for fila in resultados[5:])
    assert len(entradas) == 5
    assert len(supabase.datos["explicaciones"]) == 5
    assert all("cv_texto" not in datos for datos in entradas)
    assert all("Texto de CV" not in str(datos) for datos in entradas)

    segunda = cliente.get("/api/match/estudiante?limite=50", headers=headers)

    assert segunda.status_code == 200
    assert len(entradas) == 5
    assert [fila["explicacion"] for fila in segunda.get_json()["resultados"][:5]] == [
        fila["explicacion"] for fila in resultados[:5]
    ]


def test_endpoint_candidatos_explica_solo_top5_y_reutiliza_cache_fake(cliente, monkeypatch):
    monkeypatch.setattr(config, "IA_MODO", "fake")
    datos = base_endpoint()
    estudiantes = [datos["estudiantes"][0]]
    for numero in range(2, 8):
        estudiantes.append(
            estudiante(
                id=f"00000000-0000-4000-a000-{numero:012d}",
                perfil={"nombre": f"Estudiante ficticio {numero}"},
            )
        )
    datos["estudiantes"] = estudiantes
    similitudes = [
        {"estudiante_id": fila["id"], "similitud": 0.5} for fila in estudiantes
    ]
    supabase = instalar_supabase(
        monkeypatch, datos, {"similitud_estudiantes": similitudes}
    )
    explicaciones_original = ia.explicar
    llamadas = []

    def contar_llamadas(datos_estructurados):
        llamadas.append(deepcopy(datos_estructurados))
        return explicaciones_original(datos_estructurados)

    monkeypatch.setattr(ia, "explicar", contar_llamadas)
    headers = {"Authorization": "Bearer token-organizacion"}
    ruta = f"/api/match/ofertas/{ID_OFERTA}?limite=50"

    primera = cliente.get(ruta, headers=headers)
    resultados = primera.get_json()["resultados"]

    assert primera.status_code == 200
    assert len(resultados) == 7
    assert all(fila["explicacion"] for fila in resultados[:5])
    assert all(fila["explicacion"] is None for fila in resultados[5:])
    assert len(llamadas) == 5
    assert len(supabase.datos["explicaciones"]) == 5

    segunda = cliente.get(ruta, headers=headers)

    assert segunda.status_code == 200
    assert len(llamadas) == 5
    assert [fila["explicacion"] for fila in segunda.get_json()["resultados"][:5]] == [
        fila["explicacion"] for fila in resultados[:5]
    ]


def test_fallo_del_llm_deja_explicacion_nula_y_no_rompe_endpoint(
    cliente, monkeypatch, caplog
):
    datos = base_endpoint()
    instalar_supabase(
        monkeypatch,
        datos,
        {"similitud_ofertas": [{"oferta_id": ID_OFERTA, "similitud": 0.5}]},
    )

    def fallar(_datos):
        raise TimeoutError("timeout simulado")

    monkeypatch.setattr(ia, "explicar", fallar)
    respuesta = cliente.get(
        "/api/match/estudiante",
        headers={"Authorization": "Bearer token-estudiante"},
    )

    assert respuesta.status_code == 200
    assert respuesta.get_json()["resultados"][0]["explicacion"] is None
    assert "No se pudo generar o recuperar la explicación" in caplog.text


# EM-38 · Correcciones de la revisión de punta a punta.


def test_id_de_oferta_que_no_es_uuid_responde_404_sin_consultar(cliente, monkeypatch):
    supabase = instalar_supabase(monkeypatch, base_endpoint(), {"similitud_estudiantes": []})

    for ruta in ("/api/match/ofertas/abc", "/api/embeddings/ofertas/abc"):
        metodo = cliente.get if "match" in ruta else cliente.post
        respuesta = metodo(ruta, headers={"Authorization": "Bearer token-organizacion"})
        assert respuesta.status_code == 404
        assert respuesta.get_json() == {"error": "No encontramos lo que buscas."}
    assert supabase.rpc_llamadas == []


def test_estudiante_sin_carrera_recibe_409_aunque_tenga_vector(cliente, monkeypatch):
    datos = base_endpoint()
    datos["estudiantes"][0]["carrera"] = None  # la fila existe solo porque subió el CV
    supabase = instalar_supabase(monkeypatch, datos, {"similitud_ofertas": []})

    respuesta = cliente.get("/api/match/estudiante", headers={"Authorization": "Bearer token-estudiante"})

    assert respuesta.status_code == 409
    assert respuesta.get_json() == {"error": "Completa tu perfil para ver recomendaciones."}
    assert supabase.rpc_llamadas == []


def test_la_explicacion_recibe_la_modalidad_legible():
    import app

    datos = app._datos_explicacion(estudiante(), oferta(modalidad="hibrido"))
    assert datos["modalidad"] == "híbrida"
    assert "híbrida" in ia.explicar(datos)


def test_hoy_en_lima_usa_la_hora_de_peru_y_no_la_del_servidor(monkeypatch):
    import app
    from datetime import datetime as real, timezone

    class Reloj(real):
        @classmethod
        def now(cls, tz=None):
            # 11 dic a las 02:00 UTC = 10 dic a las 21:00 en Lima.
            return real(2026, 12, 11, 2, 0, tzinfo=timezone.utc).astimezone(tz)

    monkeypatch.setattr(app, "datetime", Reloj)
    assert app.hoy_en_lima() == "2026-12-10"


def test_candidatos_de_una_oferta_vencida_responde_409_con_su_motivo(cliente, monkeypatch):
    datos = base_endpoint()
    datos["ofertas"][0]["fecha_limite"] = "2020-01-31"
    supabase = instalar_supabase(monkeypatch, datos, {"similitud_estudiantes": []})

    respuesta = cliente.get(f"/api/match/ofertas/{ID_OFERTA}", headers={"Authorization": "Bearer token-organizacion"})

    assert respuesta.status_code == 409
    assert "ya cerró sus postulaciones" in respuesta.get_json()["error"]
    assert supabase.rpc_llamadas == []
