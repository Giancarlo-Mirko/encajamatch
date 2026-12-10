"""Configuración de la API: variables de entorno y parámetros del matching.

Variables: docs/arquitectura.md §10.1. Pesos y calibración: §8.3.
"""
import os
from functools import cache

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
EMBEDDING_MODEL = os.environ.get("EMBEDDING_MODEL", "text-embedding-3-small")
LLM_MODEL = os.environ.get("LLM_MODEL") or "gpt-4o-mini"
# "fake" por defecto: nadie gasta en OpenAI por accidente. Producción usa "real".
IA_MODO = os.environ.get("IA_MODO", "fake")

DIMENSIONES = 1536  # text-embedding-3-small

# Puntaje = 100 × Σ peso × componente. Los pesos deben sumar 1.
PESOS = {"similitud": 0.5, "obligatorias": 0.2, "horario": 0.15, "cercania": 0.15}
# La similitud de coseno se normaliza a 0–1 con este rango. Calibrado en EM-32 con el seed y
# text-embedding-3-small: va de 0.32 a 0.81, y las ofertas correctas del set, de 0.745 a 0.813.
SIM_MIN, SIM_MAX = 0.35, 0.85


@cache
def supabase():
    """Cliente único con la service role key: se salta la RLS, así que cada endpoint comprueba el permiso."""
    from supabase import create_client

    return create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
