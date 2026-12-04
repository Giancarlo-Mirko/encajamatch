"""Configuración de la API: variables de entorno y parámetros del matching.

Variables: docs/arquitectura.md §10.1. Pesos y calibración: §8.3.
"""
import os
from functools import cache

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
EMBEDDING_MODEL = os.environ.get("EMBEDDING_MODEL", "text-embedding-3-small")
LLM_MODEL = os.environ.get("LLM_MODEL", "")  # lo define EM-19
# "fake" por defecto: nadie gasta en OpenAI por accidente. Producción usa "real".
IA_MODO = os.environ.get("IA_MODO", "fake")

DIMENSIONES = 1536  # text-embedding-3-small

# Puntaje = 100 × Σ peso × componente. Los pesos deben sumar 1.
PESOS = {"similitud": 0.5, "obligatorias": 0.2, "horario": 0.15, "cercania": 0.15}
# La similitud de coseno se normaliza a 0–1 con este rango. Se calibra con el set de evaluación (EM-8).
SIM_MIN, SIM_MAX = 0.2, 0.7


@cache
def supabase():
    """Cliente único con la service role key: se salta la RLS, así que cada endpoint comprueba el permiso."""
    from supabase import create_client

    return create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
