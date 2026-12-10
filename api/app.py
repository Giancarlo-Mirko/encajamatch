"""API de IA de EncajaMatch (Flask). Contrato: docs/api/openapi.yaml.

Vercel detecta la variable `app`. En local: flask --app app run --port 5328
"""
from datetime import datetime, timedelta, timezone
from uuid import UUID

from flask import Blueprint, Flask, abort, g, request
import click
from werkzeug.exceptions import HTTPException

import config
import cv
import ia
import matching
from auth import requiere_usuario

# Mensajes para el usuario cuando el error no trae uno propio (los de Werkzeug vienen en inglés).
MENSAJES = {
    400: "La solicitud no es válida.",
    401: "Tu sesión expiró; vuelve a iniciar sesión.",
    403: "No tienes permiso para esta acción.",
    404: "No encontramos lo que buscas.",
    405: "Método no permitido.",
    503: "No pudimos actualizar tus recomendaciones; reintenta en unos minutos.",  # IaNoDisponible del contrato
}

api = Blueprint("api", __name__, url_prefix="/api")


@api.get("/health")
def health():
    return {"ok": True}


app = Flask(__name__)
app.json.ensure_ascii = False  # "Método" en vez de "Método"


def hoy_en_lima() -> str:
    """La fecha de hoy en Perú ("2026-12-10"), comparable con fecha_limite. El servidor corre en UTC."""
    # Perú no cambia de hora desde 1994: UTC-5 fijo, sin depender de la base de zonas (tzdata) del sistema.
    return datetime.now(timezone(timedelta(hours=-5))).date().isoformat()


def exigir_uuid(valor: str) -> None:
    """Un id que no es UUID no existe: 404, como dice el contrato (sin esto, Postgres da 22P02 y sale un 500)."""
    try:
        UUID(valor)
    except ValueError:
        abort(404)


class ErrorGenerandoEmbedding(Exception):
    """La generación del vector falló y el estado ya quedó marcado como error."""


def regenerar_estudiante(id_estudiante: str) -> bool:
    """Actualiza el vector de un estudiante y elimina su caché de explicaciones."""
    supabase = config.supabase()
    resultado = (
        supabase.table("estudiantes")
        .select("*")
        .eq("id", id_estudiante)
        .maybe_single()
        .execute()
    )
    estudiante = resultado.data if resultado else None
    if not estudiante:
        return False

    supabase.table("explicaciones").delete().eq("estudiante_id", id_estudiante).execute()
    try:
        vector = ia.embedding(ia.texto_estudiante(estudiante))
    except Exception as error:
        supabase.table("estudiantes").update({"embedding_estado": "error"}).eq(
            "id", id_estudiante
        ).execute()
        app.logger.exception("Falló la generación del embedding del estudiante %s", id_estudiante)
        raise ErrorGenerandoEmbedding from error

    supabase.table("estudiantes").update(
        {
            "embedding": vector,
            "embedding_modelo": config.EMBEDDING_MODEL,
            "embedding_estado": "listo",
        }
    ).eq("id", id_estudiante).execute()
    return True


def regenerar_oferta(id_oferta: str) -> bool:
    """Actualiza el vector de una oferta y elimina su caché de explicaciones."""
    supabase = config.supabase()
    resultado = (
        supabase.table("ofertas")
        .select("*")
        .eq("id", id_oferta)
        .maybe_single()
        .execute()
    )
    oferta = resultado.data if resultado else None
    if not oferta:
        return False

    supabase.table("explicaciones").delete().eq("oferta_id", id_oferta).execute()
    try:
        vector = ia.embedding(ia.texto_oferta(oferta))
    except Exception as error:
        supabase.table("ofertas").update({"embedding_estado": "error"}).eq(
            "id", id_oferta
        ).execute()
        app.logger.exception("Falló la generación del embedding de la oferta %s", id_oferta)
        raise ErrorGenerandoEmbedding from error

    supabase.table("ofertas").update(
        {
            "embedding": vector,
            "embedding_modelo": config.EMBEDDING_MODEL,
            "embedding_estado": "listo",
        }
    ).eq("id", id_oferta).execute()
    return True


@api.post("/embeddings/estudiante")
@requiere_usuario("estudiante")
def endpoint_embedding_estudiante():
    try:
        if not regenerar_estudiante(g.usuario["id"]):
            abort(404, description="Primero guarda tu perfil.")
    except ErrorGenerandoEmbedding:
        abort(503)
    return {"embedding_estado": "listo"}


@api.post("/cv/procesar")
@requiere_usuario("estudiante")
def endpoint_procesar_cv():
    supabase = config.supabase()
    resultado = (
        supabase.table("estudiantes")
        .select("cv_path")
        .eq("id", g.usuario["id"])
        .maybe_single()
        .execute()
    )
    estudiante = resultado.data if resultado else None
    if not estudiante or not estudiante.get("cv_path"):
        abort(404, description="Todavía no subiste tu CV.")

    ruta_cv = f"{g.usuario['id']}/cv.pdf"
    pdf_bytes = supabase.storage.from_("cvs").download(ruta_cv)
    try:
        texto = cv.extraer_texto(pdf_bytes)
    except cv.CvSinTexto as error:
        # Se descarta el texto del CV y el vector se rehace solo con el perfil: así un PDF escaneado
        # no deja al estudiante sin recomendaciones (antes quedaba en "error" y veía «Completa tu perfil»).
        supabase.table("estudiantes").update({"cv_texto": None}).eq("id", g.usuario["id"]).execute()
        try:
            regenerar_estudiante(g.usuario["id"])
        except ErrorGenerandoEmbedding:
            pass  # El estado ya quedó en "error"; el 422 explica lo que sí puede arreglar el estudiante.
        abort(422, description=str(error))

    supabase.table("estudiantes").update(
        {"cv_texto": texto, "embedding_estado": "pendiente"}
    ).eq("id", g.usuario["id"]).execute()
    try:
        regenerar_estudiante(g.usuario["id"])
    except ErrorGenerandoEmbedding:
        abort(503)
    return {"embedding_estado": "listo"}


@api.post("/embeddings/ofertas/<id_oferta>")
@requiere_usuario("organizacion")
def endpoint_embedding_oferta(id_oferta: str):
    exigir_uuid(id_oferta)
    resultado = (
        config.supabase()
        .table("ofertas")
        .select("organizacion_id")
        .eq("id", id_oferta)
        .maybe_single()
        .execute()
    )
    oferta = resultado.data if resultado else None
    if not oferta:
        abort(404)
    if oferta["organizacion_id"] != g.usuario["id"]:
        abort(403)
    try:
        regenerar_oferta(id_oferta)
    except ErrorGenerandoEmbedding:
        abort(503)
    return {"embedding_estado": "listo"}


def _limite_resultados() -> int:
    """Lee limite según el contrato (1–50, por defecto 20)."""
    try:
        limite = int(request.args.get("limite", "20"))
    except (TypeError, ValueError):
        abort(400)
    if not 1 <= limite <= 50:
        abort(400)
    return limite


def _relacion(fila: dict, nombre: str) -> dict:
    """Obtiene una relación PostgREST cuando viene como objeto o como arreglo."""
    valor = fila.get(nombre)
    if isinstance(valor, list):
        return valor[0] if valor else {}
    return valor or {}


def _catalogo_habilidades(supabase) -> dict[str, str]:
    """Lee una vez el catálogo para traducir slugs al texto que consume la web."""
    filas = supabase.table("habilidades").select("slug,nombre").execute().data or []
    return {fila["slug"]: fila["nombre"] for fila in filas}


# Cómo se lee la modalidad en la explicación (en la BD va el valor del enum, sin tilde).
MODALIDADES = {"presencial": "presencial", "remoto": "remota", "hibrido": "híbrida"}


def _datos_explicacion(estudiante: dict, oferta: dict) -> dict:
    """Prepara solo hechos del match; nunca incluye CV, perfil ni datos personales."""
    habilidades_estudiante = matching.valores(estudiante.get("habilidades"))
    habilidades_obligatorias = matching.valores(oferta.get("habilidades_obligatorias"))
    habilidades_deseables = matching.valores(oferta.get("habilidades_deseables"))
    solicitadas = set(habilidades_obligatorias + habilidades_deseables)
    bloques_oferta = set(matching.valores(oferta.get("bloques")))
    return {
        "habilidades_coincidentes": [
            slug for slug in habilidades_estudiante if slug in solicitadas
        ],
        "habilidades_faltantes": matching.faltantes(estudiante, oferta),
        "habilidades_obligatorias": habilidades_obligatorias,
        "bloques_coincidentes": [
            bloque
            for bloque in matching.valores(estudiante.get("bloques"))
            if bloque in bloques_oferta
        ],
        "modalidad": MODALIDADES.get(oferta.get("modalidad"), oferta.get("modalidad")),
    }


def _explicacion_cacheada(
    supabase, id_estudiante: str, id_oferta: str, datos: dict
) -> str | None:
    """Lee, genera y guarda la explicación. Un fallo nunca interrumpe el endpoint."""
    try:
        consulta = (
            supabase.table("explicaciones")
            .select("texto")
            .eq("estudiante_id", id_estudiante)
            .eq("oferta_id", id_oferta)
            .maybe_single()
            .execute()
        )
        fila = consulta.data if consulta else None
        if fila and fila.get("texto"):
            return fila["texto"]

        texto = ia.explicar(datos)
        if not texto:
            return None

        supabase.table("explicaciones").upsert(
            {
                "estudiante_id": id_estudiante,
                "oferta_id": id_oferta,
                "texto": texto,
            }
        ).execute()
        return texto
    except Exception:
        app.logger.exception("No se pudo generar o recuperar la explicación del match")
        return None


def _ubicacion(fila: dict) -> str | None:
    """Formatea la ubicación contractual o devuelve null para ofertas remotas."""
    if fila.get("modalidad") == "remoto":
        return None
    ubigeo = _relacion(fila, "ubicacion")
    partes = [ubigeo.get("distrito"), ubigeo.get("provincia"), ubigeo.get("departamento")]
    return ", ".join(parte for parte in partes if parte) or None


@api.get("/match/estudiante")
@requiere_usuario("estudiante")
def endpoint_match_estudiante():
    limite = _limite_resultados()
    supabase = config.supabase()
    id_estudiante = g.usuario["id"]
    estudiante_resultado = (
        supabase.table("estudiantes")
        .select(
            "id,carrera,ciclo,habilidades,tipos_buscados,modalidades,ubigeo,bloques,"
            "horas_disponibles,embedding_estado"
        )
        .eq("id", id_estudiante)
        .maybe_single()
        .execute()
    )
    estudiante = estudiante_resultado.data if estudiante_resultado else None
    # Sin carrera no hay perfil: la fila puede existir solo con el CV (si lo subió antes de llenar el perfil).
    if not estudiante or not estudiante.get("carrera") or estudiante.get("embedding_estado") != "listo":
        abort(409, description="Completa tu perfil para ver recomendaciones.")

    similitudes = (
        supabase.rpc("similitud_ofertas", {"p_estudiante": id_estudiante}).execute().data
        or []
    )
    por_oferta = {fila["oferta_id"]: float(fila["similitud"]) for fila in similitudes}
    ids_ofertas = list(por_oferta)
    ofertas = []
    if ids_ofertas:
        ofertas = (
            supabase.table("ofertas")
            .select(
                "id,tipo,titulo,carreras,ciclo_min,habilidades_obligatorias,"
                "habilidades_deseables,bloques,horas_semana,modalidad,ubigeo,"
                "organizacion:organizaciones(nombre,verificada),"
                "ubicacion:ubigeos(departamento,provincia,distrito)"
            )
            .in_("id", ids_ofertas)
            .execute()
            .data
            or []
        )

    resultados = []
    datos_explicacion_por_oferta = {}
    for oferta in ofertas:
        if not matching.pasa_filtros(estudiante, oferta):
            continue
        puntaje, desglose = matching.puntuar(estudiante, oferta, por_oferta[oferta["id"]])
        organizacion = _relacion(oferta, "organizacion")
        datos_explicacion_por_oferta[oferta["id"]] = _datos_explicacion(estudiante, oferta)
        resultados.append(
            {
                "oferta_id": oferta["id"],
                "titulo": oferta["titulo"],
                "organizacion": organizacion.get("nombre", ""),
                "organizacion_verificada": bool(organizacion.get("verificada", False)),
                "tipo": oferta["tipo"],
                "modalidad": oferta["modalidad"],
                "ubicacion": _ubicacion(oferta),
                "horas_semana": oferta["horas_semana"],
                "puntaje": puntaje,
                "desglose": desglose,
                "faltantes": datos_explicacion_por_oferta[oferta["id"]][
                    "habilidades_faltantes"
                ],
                "explicacion": None,
            }
        )

    resultados.sort(key=lambda resultado: (-resultado["puntaje"], resultado["oferta_id"]))
    if resultados:
        catalogo_habilidades = _catalogo_habilidades(supabase)
        for resultado in resultados:
            resultado["faltantes"] = matching.nombres_habilidades(
                resultado["faltantes"], catalogo_habilidades
            )
            datos = datos_explicacion_por_oferta[resultado["oferta_id"]]
            for campo in (
                "habilidades_coincidentes",
                "habilidades_faltantes",
                "habilidades_obligatorias",
            ):
                datos[campo] = matching.nombres_habilidades(datos[campo], catalogo_habilidades)
        for resultado in resultados[: min(5, limite)]:
            resultado["explicacion"] = _explicacion_cacheada(
                supabase,
                id_estudiante,
                resultado["oferta_id"],
                datos_explicacion_por_oferta[resultado["oferta_id"]],
            )
    return {"resultados": resultados[:limite]}


@api.get("/match/ofertas/<id_oferta>")
@requiere_usuario("organizacion")
def endpoint_match_oferta(id_oferta: str):
    exigir_uuid(id_oferta)
    limite = _limite_resultados()
    supabase = config.supabase()
    oferta_resultado = (
        supabase.table("ofertas")
        .select(
            "id,organizacion_id,tipo,titulo,carreras,ciclo_min,habilidades_obligatorias,"
            "habilidades_deseables,bloques,horas_semana,modalidad,ubigeo,estado,"
            "fecha_limite,embedding_estado"
        )
        .eq("id", id_oferta)
        .maybe_single()
        .execute()
    )
    oferta = oferta_resultado.data if oferta_resultado else None
    if not oferta:
        abort(404, description="No encontramos esa oferta.")
    if oferta["organizacion_id"] != g.usuario["id"]:
        abort(403)
    fecha_limite = oferta.get("fecha_limite")
    if fecha_limite and fecha_limite < hoy_en_lima():
        abort(409, description="Esta oferta ya cerró sus postulaciones: no buscamos candidatos para ofertas vencidas.")
    if oferta.get("estado") != "publicada" or oferta.get("embedding_estado") != "listo":
        abort(409, description="La oferta todavía no está lista para buscar candidatos.")

    similitudes = (
        supabase.rpc("similitud_estudiantes", {"p_oferta": id_oferta}).execute().data or []
    )
    por_estudiante = {
        fila["estudiante_id"]: float(fila["similitud"]) for fila in similitudes
    }
    ids_estudiantes = list(por_estudiante)
    estudiantes = []
    if ids_estudiantes:
        estudiantes = (
            supabase.table("estudiantes")
            .select(
                "id,carrera,ciclo,habilidades,tipos_buscados,modalidades,ubigeo,bloques,"
                "horas_disponibles,visible_para_organizaciones,"
                "perfil:perfiles(nombre),carrera_catalogo:carreras(nombre)"
            )
            .in_("id", ids_estudiantes)
            .eq("visible_para_organizaciones", True)
            .execute()
            .data
            or []
        )

    postulaciones = (
        supabase.table("postulaciones")
        .select("estudiante_id")
        .eq("oferta_id", id_oferta)
        .execute()
        .data
        or []
    )
    ids_postulados = {fila["estudiante_id"] for fila in postulaciones}

    resultados = []
    datos_explicacion_por_estudiante = {}
    for estudiante in estudiantes:
        if not matching.pasa_filtros(estudiante, oferta):
            continue
        puntaje, desglose = matching.puntuar(
            estudiante, oferta, por_estudiante[estudiante["id"]]
        )
        perfil = _relacion(estudiante, "perfil")
        carrera_catalogo = _relacion(estudiante, "carrera_catalogo")
        habilidades_pedidas = set(
            matching.valores(oferta.get("habilidades_obligatorias"))
            + matching.valores(oferta.get("habilidades_deseables"))
        )
        datos_explicacion_por_estudiante[estudiante["id"]] = _datos_explicacion(
            estudiante, oferta
        )
        resultados.append(
            {
                "estudiante_id": estudiante["id"],
                "nombre": perfil.get("nombre", ""),
                "carrera": carrera_catalogo.get("nombre") or estudiante.get("carrera"),
                "ciclo": estudiante.get("ciclo"),
                "habilidades": matching.valores(estudiante.get("habilidades")),
                "coincidentes": [
                    habilidad
                    for habilidad in matching.valores(estudiante.get("habilidades"))
                    if habilidad in habilidades_pedidas
                ],
                "puntaje": puntaje,
                "desglose": desglose,
                "explicacion": None,
                "postulo": estudiante["id"] in ids_postulados,
            }
        )

    resultados.sort(key=lambda resultado: (-resultado["puntaje"], resultado["estudiante_id"]))
    if resultados:
        catalogo_habilidades = _catalogo_habilidades(supabase)
        for resultado in resultados:
            resultado["habilidades"] = matching.nombres_habilidades(
                resultado["habilidades"], catalogo_habilidades
            )
            resultado["coincidentes"] = matching.nombres_habilidades(
                resultado["coincidentes"], catalogo_habilidades
            )
            datos = datos_explicacion_por_estudiante[resultado["estudiante_id"]]
            datos["habilidades_coincidentes"] = resultado["coincidentes"]
            for campo in ("habilidades_faltantes", "habilidades_obligatorias"):
                datos[campo] = matching.nombres_habilidades(datos[campo], catalogo_habilidades)
        for resultado in resultados[: min(5, limite)]:
            resultado["explicacion"] = _explicacion_cacheada(
                supabase,
                resultado["estudiante_id"],
                id_oferta,
                datos_explicacion_por_estudiante[resultado["estudiante_id"]],
            )
    return {"resultados": resultados[:limite]}


@app.cli.command("regenerar-embeddings")
def comando_regenerar_embeddings():
    """Regenera los vectores de todos los estudiantes y ofertas publicadas."""
    supabase = config.supabase()
    estudiantes = supabase.table("estudiantes").select("id").execute().data or []
    ofertas = (
        supabase.table("ofertas")
        .select("id")
        .eq("estado", "publicada")
        .execute()
        .data
        or []
    )

    errores = 0
    for estudiante in estudiantes:
        try:
            if not regenerar_estudiante(estudiante["id"]):
                errores += 1
        except ErrorGenerandoEmbedding:
            errores += 1
    for oferta in ofertas:
        try:
            if not regenerar_oferta(oferta["id"]):
                errores += 1
        except ErrorGenerandoEmbedding:
            errores += 1

    procesados_estudiantes = len(estudiantes)
    procesadas_ofertas = len(ofertas)
    click.echo(
        f"Embeddings: {procesados_estudiantes} estudiantes y "
        f"{procesadas_ofertas} ofertas publicadas; {errores} errores."
    )
    if errores:
        raise click.ClickException(f"No se pudieron generar {errores} embeddings.")


app.register_blueprint(api)


@app.errorhandler(HTTPException)
def error_http(e: HTTPException):
    """Todo error responde {"error": "..."}: nunca HTML."""
    propio = e.description != type(e).description  # abort(422, "mensaje") trae su propio texto
    return {"error": e.description if propio else MENSAJES.get(e.code, e.description)}, e.code


@app.errorhandler(Exception)
def error_inesperado(e: Exception):
    app.logger.exception("Error inesperado en la API")
    return {"error": "Algo salió mal. Reintenta en unos minutos."}, 500
