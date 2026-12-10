"""Llamadas de IA: embeddings y explicación (docs/arquitectura.md §8).

Solo este módulo habla con OpenAI. Con IA_MODO=fake no hay red ni costo:
el embedding sale de un hash del texto (siempre igual para el mismo texto).
"""
import hashlib
import json
import math
import random
import re
from functools import cache
from pathlib import Path

import config


CAMPOS_EXPLICACION = (
    "habilidades_coincidentes",
    "habilidades_faltantes",
    "habilidades_obligatorias",
    "bloques_coincidentes",
    "modalidad",
)


def _texto_lista(valor) -> str:
    """Convierte campos de catálogo (o texto) a una lista legible y estable."""
    if valor is None:
        return ""
    if isinstance(valor, (list, tuple, set)):
        return ", ".join(str(elemento) for elemento in valor if elemento)
    return str(valor)


def _bloques_legibles(valor) -> list[str]:
    """Traduce los slugs de disponibilidad a nombres de días y franjas."""
    if not valor:
        return []
    bloques = valor if isinstance(valor, (list, tuple, set)) else [valor]
    dias = {
        "lun": "lunes",
        "mar": "martes",
        "mie": "miércoles",
        "jue": "jueves",
        "vie": "viernes",
        "sab": "sábado",
        "dom": "domingo",
    }
    franjas = {"manana": "la mañana", "tarde": "la tarde", "noche": "la noche"}
    legibles = []
    for bloque in bloques:
        partes = str(bloque).split("-", maxsplit=1)
        if len(partes) == 2 and partes[0] in dias and partes[1] in franjas:
            legibles.append(f"{dias[partes[0]]} por {franjas[partes[1]]}")
        else:
            legibles.append(str(bloque))
    return legibles


def texto_estudiante(est: dict) -> str:
    """Arma el texto semántico del estudiante sin consultar ni incluir su perfil personal."""
    partes = [
        f"Carrera: {_texto_lista(est.get('carrera'))}",
        f"Habilidades: {_texto_lista(est.get('habilidades'))}",
        f"Presentación: {_texto_lista(est.get('presentacion'))}",
        f"CV: {(est.get('cv_texto') or '')[:20_000]}",
    ]
    return "\n".join(parte for parte in partes if parte.split(": ", 1)[-1])


def texto_oferta(oferta: dict) -> str:
    """Arma el texto semántico de la oferta usando solo su contenido profesional."""
    partes = [
        f"Título: {_texto_lista(oferta.get('titulo'))}",
        f"Actividades: {_texto_lista(oferta.get('actividades'))}",
        f"Responsabilidades: {_texto_lista(oferta.get('responsabilidades'))}",
        f"Carreras: {_texto_lista(oferta.get('carreras'))}",
        f"Habilidades obligatorias: {_texto_lista(oferta.get('habilidades_obligatorias'))}",
        f"Habilidades deseables: {_texto_lista(oferta.get('habilidades_deseables'))}",
    ]
    return "\n".join(parte for parte in partes if parte.split(": ", 1)[-1])


def embedding(texto: str) -> list[float]:
    """Vector normalizado de config.DIMENSIONES números que representa el significado del texto."""
    if config.IA_MODO == "fake":
        azar = random.Random(hashlib.sha256(texto.encode("utf-8")).digest())
        vector = [azar.gauss(0, 1) for _ in range(config.DIMENSIONES)]
        norma = math.sqrt(sum(x * x for x in vector))
        return [x / norma for x in vector]

    respuesta = _openai().embeddings.create(model=config.EMBEDDING_MODEL, input=texto)
    return respuesta.data[0].embedding


def explicar(datos: dict) -> str | None:
    """Redacta una explicación basada solo en habilidades, horario y modalidad estructurados."""
    datos_permitidos = {
        campo: datos[campo] for campo in CAMPOS_EXPLICACION if campo in datos
    }
    if "bloques_coincidentes" in datos_permitidos:
        datos_permitidos["bloques_coincidentes"] = _bloques_legibles(
            datos_permitidos["bloques_coincidentes"]
        )
    if config.IA_MODO == "fake":
        coincidentes = _texto_lista(datos_permitidos.get("habilidades_coincidentes"))
        faltantes = _texto_lista(datos_permitidos.get("habilidades_faltantes"))
        obligatorias = _texto_lista(datos_permitidos.get("habilidades_obligatorias"))
        bloques = _texto_lista(datos_permitidos.get("bloques_coincidentes"))
        modalidad = str(datos_permitidos.get("modalidad") or "indicada")
        lineas = []
        if coincidentes:
            lineas.append(f"Las habilidades de {coincidentes} coinciden con las que pide la oferta.")
        lineas.append(
            f"Los horarios coinciden en {bloques} y la modalidad de la oferta es {modalidad}."
        )
        if faltantes:
            lineas.append(f"Entre las habilidades obligatorias indicadas, falta {faltantes}.")
        elif obligatorias:
            lineas.append("Las habilidades coinciden con las obligatorias indicadas.")
        else:
            lineas.append("La oferta no indica habilidades obligatorias.")
        return "\n".join(lineas)

    cliente = _openai().with_options(timeout=10, max_retries=0)
    respuesta = cliente.chat.completions.create(
        model=config.LLM_MODEL,
        messages=[
            {"role": "system", "content": _prompt_explicacion()},
            {
                "role": "user",
                "content": json.dumps(
                    datos_permitidos, ensure_ascii=False, separators=(",", ":")
                ),
            },
        ],
        temperature=0.2,
        timeout=10,
    )
    contenido = respuesta.choices[0].message.content
    if not contenido or not contenido.strip():
        return None
    # El modelo a veces junta las oraciones en un párrafo: se separan por oración, no por línea.
    oraciones = [o.strip() for o in re.split(r"\n|(?<=[.!?])\s+", contenido) if o.strip()]
    if not 2 <= len(oraciones) <= 3:
        raise ValueError("El LLM no devolvió 2 o 3 oraciones de explicación.")
    return "\n".join(oraciones)


@cache
def _prompt_explicacion() -> str:
    """Carga el prompt versionado que se distribuye con la API."""
    return (Path(__file__).parent / "prompts" / "explicacion.txt").read_text(encoding="utf-8")


@cache
def _openai():
    from openai import OpenAI

    return OpenAI(api_key=config.OPENAI_API_KEY)
