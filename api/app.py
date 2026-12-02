"""API de IA de EncajaMatch (Flask). Contrato: docs/api/openapi.yaml.

Vercel detecta la variable `app`. En local: flask --app app run --port 5328
"""
from flask import Blueprint, Flask, abort, g
import click
from werkzeug.exceptions import HTTPException

import config
import cv
import ia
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
        supabase.table("estudiantes").update(
            {"cv_texto": None, "embedding_estado": "error"}
        ).eq("id", g.usuario["id"]).execute()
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
