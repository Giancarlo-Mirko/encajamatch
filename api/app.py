"""API de IA de EncajaMatch (Flask). Contrato: docs/api/openapi.yaml.

Vercel detecta la variable `app`. En local: flask --app app run --port 5328
"""
from flask import Blueprint, Flask
from werkzeug.exceptions import HTTPException

# Mensajes para el usuario cuando el error no trae uno propio (los de Werkzeug vienen en inglés).
MENSAJES = {
    400: "La solicitud no es válida.",
    401: "Tu sesión expiró; vuelve a iniciar sesión.",
    403: "No tienes permiso para esta acción.",
    404: "No encontramos lo que buscas.",
    405: "Método no permitido.",
}

api = Blueprint("api", __name__, url_prefix="/api")


@api.get("/health")
def health():
    return {"ok": True}


app = Flask(__name__)
app.json.ensure_ascii = False  # "Método" en vez de "Método"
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
