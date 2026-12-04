"""Filtros duros y puntuación de compatibilidad (docs/arquitectura.md §8.2–8.3)."""
import config


def valores(valor) -> list:
    """Devuelve un campo multivalor como lista, incluso si viene vacío o nulo."""
    valor = valor or []
    return list(valor) if isinstance(valor, (list, tuple, set)) else [valor]


def nombres_habilidades(slugs, catalogo: dict[str, str]) -> list[str]:
    """Traduce slugs a nombres visibles, conservando el orden y evitando fallos de catálogo."""
    return [catalogo.get(slug, slug) for slug in valores(slugs)]


def pasa_filtros(est: dict, oferta: dict) -> bool:
    """Indica si la oferta satisface todas las condiciones obligatorias del estudiante."""
    tipos = valores(est.get("tipos_buscados"))
    modalidades = valores(est.get("modalidades"))
    if oferta.get("tipo") not in tipos or oferta.get("modalidad") not in modalidades:
        return False

    bloques_estudiante = set(valores(est.get("bloques")))
    bloques_oferta = set(valores(oferta.get("bloques")))
    if not bloques_estudiante.intersection(bloques_oferta):
        return False

    disponibles = est.get("horas_disponibles")
    requeridas = oferta.get("horas_semana")
    if requeridas is None or (disponibles is not None and requeridas > disponibles):
        return False

    ciclo = est.get("ciclo")
    ciclo_minimo = oferta.get("ciclo_min")
    if ciclo is None or ciclo_minimo is None or ciclo < ciclo_minimo:
        return False

    carreras = valores(oferta.get("carreras"))
    if carreras and est.get("carrera") not in carreras:
        return False

    if oferta.get("modalidad") != "remoto":
        ubigeo_estudiante = str(est.get("ubigeo") or "").strip()
        ubigeo_oferta = str(oferta.get("ubigeo") or "").strip()
        if len(ubigeo_estudiante) < 2 or len(ubigeo_oferta) < 2:
            return False
        if ubigeo_estudiante[:2] != ubigeo_oferta[:2]:
            return False

    return True


def cercania(est: dict, oferta: dict) -> float:
    """Calcula cercanía con UBIGEO: remoto/distrito 1, provincia .7, departamento .4."""
    if oferta.get("modalidad") == "remoto":
        return 1.0

    codigo_estudiante = str(est.get("ubigeo") or "").strip()
    codigo_oferta = str(oferta.get("ubigeo") or "").strip()
    if len(codigo_estudiante) < 2 or len(codigo_oferta) < 2:
        return 0.0
    if codigo_estudiante == codigo_oferta:
        return 1.0
    if len(codigo_estudiante) >= 4 and len(codigo_oferta) >= 4:
        if codigo_estudiante[:4] == codigo_oferta[:4]:
            return 0.7
    if codigo_estudiante[:2] == codigo_oferta[:2]:
        return 0.4
    return 0.0


def faltantes(est: dict, oferta: dict) -> list[str]:
    """Lista las habilidades obligatorias de la oferta que no tiene el estudiante."""
    habilidades = set(valores(est.get("habilidades")))
    return [
        habilidad
        for habilidad in valores(oferta.get("habilidades_obligatorias"))
        if habilidad not in habilidades
    ]


def puntuar(est: dict, oferta: dict, similitud: float) -> tuple[int, dict[str, float]]:
    """Devuelve el puntaje entero de 0–100 y sus cuatro componentes normalizados."""
    rango = config.SIM_MAX - config.SIM_MIN
    similitud_normalizada = 0.0 if rango <= 0 else (similitud - config.SIM_MIN) / rango
    similitud_normalizada = min(1.0, max(0.0, similitud_normalizada))

    habilidades_estudiante = set(valores(est.get("habilidades")))
    obligatorias = valores(oferta.get("habilidades_obligatorias"))
    obligatorias_cubiertas = (
        1.0
        if not obligatorias
        else len(habilidades_estudiante.intersection(obligatorias)) / len(obligatorias)
    )

    bloques_estudiante = set(valores(est.get("bloques")))
    bloques_oferta = valores(oferta.get("bloques"))
    solape_horario = (
        len(bloques_estudiante.intersection(bloques_oferta)) / len(bloques_oferta)
        if bloques_oferta
        else 0.0
    )

    desglose = {
        "similitud": round(similitud_normalizada, 4),
        "obligatorias": round(obligatorias_cubiertas, 4),
        "horario": round(solape_horario, 4),
        "cercania": round(cercania(est, oferta), 4),
    }
    total = sum(config.PESOS[nombre] * valor for nombre, valor in desglose.items())
    return int(round(100 * total)), desglose
