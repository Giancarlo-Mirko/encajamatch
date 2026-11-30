"""EM-8: mantiene íntegro el set manual de evaluación del matching."""

import json
from pathlib import Path


RAIZ_REPO = Path(__file__).resolve().parents[2]
ARCHIVO_EVALUACION = Path(__file__).with_name("evaluacion.json")
ARCHIVO_SEED = RAIZ_REPO / "supabase" / "seed.sql"
ARCHIVO_TEST_DB = RAIZ_REPO / "supabase" / "tests" / "em8_evaluacion_test.sql"


def test_evaluacion_tiene_diez_pares_validos_presentes_en_el_seed():
    pares = json.loads(ARCHIVO_EVALUACION.read_text(encoding="utf-8"))
    seed = ARCHIVO_SEED.read_text(encoding="utf-8")
    test_db = ARCHIVO_TEST_DB.read_text(encoding="utf-8")
    inicio_estudiantes = seed.index("insert into public.estudiantes (")
    inicio_ofertas = seed.index("insert into public.ofertas (")
    inicio_postulaciones = seed.index("-- ───────────────────── Postulaciones ─────────────────────")
    sql_estudiantes = seed[inicio_estudiantes:inicio_ofertas]
    sql_ofertas = seed[inicio_ofertas:inicio_postulaciones]

    assert len(pares) == 10
    assert len({par["estudiante_id"] for par in pares}) == 10
    for par in pares:
        assert set(par) == {"estudiante_id", "oferta_id", "por_que"}
        assert par["por_que"].strip()
        assert "-a000-" in par["estudiante_id"]
        assert "-b000-" in par["oferta_id"]
        assert par["estudiante_id"] in sql_estudiantes
        assert par["oferta_id"] in sql_ofertas
        assert par["estudiante_id"] in test_db
