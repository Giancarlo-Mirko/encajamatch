"""EM-8: mantiene íntegro el set manual de evaluación del matching."""

import json
from pathlib import Path


RAIZ_REPO = Path(__file__).resolve().parents[2]
ARCHIVO_EVALUACION = Path(__file__).with_name("evaluacion.json")
ARCHIVO_SEED = RAIZ_REPO / "supabase" / "seed.sql"


def test_evaluacion_tiene_diez_pares_validos_presentes_en_el_seed():
    pares = json.loads(ARCHIVO_EVALUACION.read_text(encoding="utf-8"))
    seed = ARCHIVO_SEED.read_text(encoding="utf-8")

    assert len(pares) == 10
    for par in pares:
        assert set(par) == {"estudiante_id", "oferta_id", "por_que"}
        assert par["por_que"].strip()
        assert par["estudiante_id"] in seed
        assert par["oferta_id"] in seed
