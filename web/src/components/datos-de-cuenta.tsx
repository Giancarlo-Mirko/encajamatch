"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Campo } from "@/app/(auth)/formularios";
import { Seccion } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { crearClienteNavegador } from "@/lib/supabase/client";

/** Las mismas reglas que el registro (EM-9, `(auth)/acciones.ts`): espacios juntos, NFC y solo letras. */
const limpiar = (texto: string) => texto.normalize("NFC").replace(/\s+/g, " ").trim();
const esNombre = (texto: string) => /^[\p{L} '’-]+$/u.test(texto) && /\p{L}/u.test(texto);
const MAX_NOMBRE = 101; // nombre (50) + espacio + apellidos (50), como en el registro

type Resultado = { ok?: string; error?: string };

/** EM-33. "Mi cuenta": cambiar el nombre (perfiles.nombre) y la contraseña. Va al final de los perfiles. */
export function DatosDeCuenta({ nombre }: { nombre: string }) {
  return (
    <Seccion titulo="Mi cuenta">
      <FormularioNombre nombre={nombre} />
      <hr className="border-border" />
      <FormularioContrasena />
    </Seccion>
  );
}

function FormularioNombre({ nombre }: { nombre: string }) {
  const router = useRouter();
  const [resultado, setResultado] = useState<Resultado>({});
  const [pendiente, setPendiente] = useState(false);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const nuevo = limpiar(String(new FormData(evento.currentTarget).get("nombre") ?? ""));
    if (!nuevo || nuevo.length > MAX_NOMBRE) {
      return setResultado({ error: `Escribe tu nombre y apellidos (hasta ${MAX_NOMBRE} caracteres).` });
    }
    if (!esNombre(nuevo)) return setResultado({ error: "Usa solo letras en tu nombre y apellidos." });

    setPendiente(true);
    const supabase = crearClienteNavegador();
    const { data } = await supabase.auth.getUser();
    const { error } = await supabase.from("perfiles").update({ nombre: nuevo }).eq("id", data.user?.id ?? "");
    setPendiente(false);
    if (error) return setResultado({ error: "No pudimos guardar tu nombre. Inténtalo de nuevo." });
    setResultado({ ok: "Nombre guardado." });
    router.refresh();
  }

  return (
    <form noValidate onSubmit={guardar} className="space-y-4">
      <h3 className="font-semibold">Nombre y apellidos</h3>
      <Campo
        nombre="nombre"
        etiqueta="Nombre y apellidos"
        autoComplete="name"
        maxLength={MAX_NOMBRE}
        defaultValue={nombre}
        onChange={() => setResultado({})}
      />
      <Mensaje {...resultado} />
      <div className="flex sm:justify-end">
        <Button type="submit" variant="outline" disabled={pendiente} className="h-11 w-full sm:w-auto sm:px-6">
          {pendiente ? "Guardando…" : "Guardar nombre"}
        </Button>
      </div>
    </form>
  );
}

function FormularioContrasena() {
  const [resultado, setResultado] = useState<Resultado>({});
  const [pendiente, setPendiente] = useState(false);

  async function cambiar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const actual = String(datos.get("actual") ?? "");
    const nueva = String(datos.get("nueva") ?? "");
    if (!actual) return setResultado({ error: "Escribe tu contraseña actual." });
    if (nueva.length < 8) return setResultado({ error: "La contraseña nueva debe tener al menos 8 caracteres." });
    if (nueva !== datos.get("confirmacion")) return setResultado({ error: "Las contraseñas nuevas no coinciden." });

    setPendiente(true);
    const supabase = crearClienteNavegador();
    const { data } = await supabase.auth.getUser();
    // Supabase no pide la contraseña actual para cambiarla: se comprueba antes iniciando sesión con ella.
    const comprobacion = await supabase.auth.signInWithPassword({ email: data.user?.email ?? "", password: actual });
    if (comprobacion.error) {
      setPendiente(false);
      return setResultado({ error: "La contraseña actual no es correcta" });
    }
    const { error } = await supabase.auth.updateUser({ password: nueva });
    setPendiente(false);
    if (error) {
      return setResultado({
        error:
          error.code === "same_password"
            ? "La contraseña nueva tiene que ser distinta de la actual."
            : "No pudimos cambiar tu contraseña. Inténtalo de nuevo.",
      });
    }
    formulario.reset(); // que no queden las contraseñas escritas (Next conserva la página oculta)
    setResultado({ ok: "Contraseña cambiada." });
  }

  return (
    <form noValidate onSubmit={cambiar} className="space-y-4">
      <h3 className="font-semibold">Cambiar contraseña</h3>
      <Campo nombre="actual" etiqueta="Contraseña actual" type="password" autoComplete="current-password" />
      <Campo
        nombre="nueva"
        etiqueta="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        ayuda="Al menos 8 caracteres."
      />
      <Campo nombre="confirmacion" etiqueta="Repite la contraseña nueva" type="password" autoComplete="new-password" />
      <Mensaje {...resultado} />
      <div className="flex sm:justify-end">
        <Button type="submit" variant="outline" disabled={pendiente} className="h-11 w-full sm:w-auto sm:px-6">
          {pendiente ? "Cambiando…" : "Cambiar contraseña"}
        </Button>
      </div>
    </form>
  );
}

/** Errores con ícono, no solo con color. aria-live los anuncia al aparecer. */
function Mensaje({ ok, error }: Resultado) {
  return (
    <div aria-live="polite">
      {error && (
        <p className="flex items-center gap-1.5 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      {ok && (
        <p className="flex items-center gap-1.5 text-sm text-primary">
          <CircleCheck className="size-4 shrink-0" aria-hidden />
          {ok}
        </p>
      )}
    </div>
  );
}
