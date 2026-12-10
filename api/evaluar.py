"""EM-32 · Mide el matching con el set de evaluación de EM-8 (api/tests/evaluacion.json).

Para cada par (estudiante, oferta correcta) pide las recomendaciones al mismo endpoint que usa la web
y cuenta si la oferta correcta queda en el top 3 y si queda primera (un empate en el primer puesto
no cuenta como primera).

Uso, contra Supabase local con el seed y los embeddings ya generados:
    flask --app app regenerar-embeddings
    python evaluar.py
Con IA_MODO=fake los embeddings son al azar: es la línea base sin IA.
"""
import json
from pathlib import Path

from flask import g

import config
import ia
from app import app, endpoint_match_estudiante

SET = Path(__file__).parent / "tests" / "evaluacion.json"
# Solo cuentan las ofertas del seed: en local, los E2E dejan ofertas de prueba que no son parte del set.
PREFIJO_SEED = "00000000-0000-4000-b000-"


def ranking(id_estudiante: str) -> list[dict]:
    """Las recomendaciones del estudiante, como las ve la web, sin pedir explicaciones."""
    with app.test_request_context("/api/match/estudiante?limite=50"):
        g.usuario = {"id": id_estudiante, "rol": "estudiante"}
        resultados = endpoint_match_estudiante.__wrapped__()["resultados"]
    return [r for r in resultados if r["oferta_id"].startswith(PREFIJO_SEED)]


def evaluar(par: dict) -> tuple[bool, bool, str]:
    """(en el top 3, primera sin empate, detalle para imprimir)."""
    lista = ranking(par["estudiante_id"])
    ids = [r["oferta_id"] for r in lista]
    if par["oferta_id"] not in ids:
        return False, False, "no aparece"
    pos = ids.index(par["oferta_id"])
    puntaje = lista[pos]["puntaje"]
    empatada = sum(r["puntaje"] == puntaje for r in lista) > 1
    primera = pos == 0 and not empatada
    otro = f", 1.º {lista[0]['oferta_id'][-2:]} con {lista[0]['puntaje']}" if pos else ""
    return pos < 3, primera, f"puesto {pos + 1} de {len(lista)} con {puntaje}{' (empate)' if empatada else ''}{otro}"


def main():
    # La explicación no cambia el orden y, con IA real, costaría una llamada al LLM por oferta.
    ia.explicar = lambda datos: None
    pares = json.loads(SET.read_text(encoding="utf-8"))
    top3 = primeras = 0
    print(f"IA_MODO={config.IA_MODO} · SIM_MIN={config.SIM_MIN} · SIM_MAX={config.SIM_MAX}")
    for par in pares:
        en_top3, primera, detalle = evaluar(par)
        top3 += en_top3
        primeras += primera
        print(f"  estudiante …{par['estudiante_id'][-2:]} → oferta …{par['oferta_id'][-2:]}: {detalle}")
    print(f"{top3} de {len(pares)} en top 3 · {primeras} de {len(pares)} en primer lugar")


if __name__ == "__main__":
    main()
