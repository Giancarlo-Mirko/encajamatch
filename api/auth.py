"""Autenticación de la API: valida el JWT de Supabase y el rol (docs/arquitectura.md §6.2)."""
from functools import wraps

from flask import abort, g, request

import config


def requiere_usuario(*roles: str):
    """Exige un token válido de Supabase y uno de los roles indicados.

    Sin token o con un token inválido → 401. Con otro rol → 403.
    Deja en g.usuario el id y el rol de quien llama.
    """

    def decorador(vista):
        @wraps(vista)
        def envoltura(*args, **kwargs):
            cabecera = request.headers.get("Authorization", "")
            token = cabecera.removeprefix("Bearer ").strip() if cabecera.startswith("Bearer ") else ""
            if not token:
                abort(401)

            try:
                usuario = config.supabase().auth.get_user(token).user
            except Exception:  # token vencido, mal formado o firmado por otro proyecto
                usuario = None
            if usuario is None:
                abort(401)

            fila = config.supabase().table("perfiles").select("rol").eq("id", usuario.id).maybe_single().execute()
            rol = fila.data["rol"] if fila is not None and fila.data else None
            if rol not in roles:
                abort(403)

            g.usuario = {"id": usuario.id, "rol": rol}
            return vista(*args, **kwargs)

        return envoltura

    return decorador
