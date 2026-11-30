import os
from types import SimpleNamespace

os.environ["IA_MODO"] = "fake"  # antes de importar config: los tests nunca llaman a OpenAI

import pytest

import config
from app import app as aplicacion

# token → (id de usuario, rol)
USUARIOS = {
    "token-estudiante": ("00000000-0000-4000-a000-0000000000e1", "estudiante"),
    "token-organizacion": ("00000000-0000-4000-a000-0000000000a1", "organizacion"),
}


class SupabaseFalso:
    """Imita lo mínimo del cliente de supabase-py que usa auth.requiere_usuario."""

    @property
    def auth(self):
        return self

    def get_user(self, token):
        if token not in USUARIOS:
            raise RuntimeError("token inválido")
        return SimpleNamespace(user=SimpleNamespace(id=USUARIOS[token][0]))

    def table(self, _nombre):
        return self

    def select(self, *_columnas):
        return self

    def eq(self, _columna, valor):
        self._id = valor
        return self

    def maybe_single(self):
        return self

    def execute(self):
        rol = next((r for (i, r) in USUARIOS.values() if i == self._id), None)
        return SimpleNamespace(data={"rol": rol} if rol else None)


@pytest.fixture(autouse=True)
def supabase_falso(monkeypatch):
    monkeypatch.setattr(config, "supabase", lambda: SupabaseFalso())


@pytest.fixture
def app():
    return aplicacion


@pytest.fixture
def cliente(app):
    return app.test_client()
