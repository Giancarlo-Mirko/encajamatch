"""Llamadas de IA: embeddings y explicación (docs/arquitectura.md §8).

Solo este módulo habla con OpenAI. Con IA_MODO=fake no hay red ni costo:
el embedding sale de un hash del texto (siempre igual para el mismo texto).
"""
import hashlib
import math
import random
from functools import cache

import config


def embedding(texto: str) -> list[float]:
    """Vector normalizado de config.DIMENSIONES números que representa el significado del texto."""
    if config.IA_MODO == "fake":
        azar = random.Random(hashlib.sha256(texto.encode("utf-8")).digest())
        vector = [azar.gauss(0, 1) for _ in range(config.DIMENSIONES)]
        norma = math.sqrt(sum(x * x for x in vector))
        return [x / norma for x in vector]

    respuesta = _openai().embeddings.create(model=config.EMBEDDING_MODEL, input=texto)
    return respuesta.data[0].embedding


def explicar(datos: dict) -> str:
    """2 o 3 líneas que explican por qué encaja un match. La versión real llega con EM-19."""
    if config.IA_MODO == "fake":
        return "Explicación de prueba: coincides en varias habilidades y tu horario encaja con la oferta."
    raise NotImplementedError("La explicación con LLM llega con EM-19")


@cache
def _openai():
    from openai import OpenAI

    return OpenAI(api_key=config.OPENAI_API_KEY)
