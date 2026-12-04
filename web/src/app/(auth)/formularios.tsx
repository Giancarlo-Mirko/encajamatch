"use client";

import Link from "next/link";
import { useActionState, useId, useState, type ComponentProps } from "react";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { crearCuenta, iniciarSesion, type EstadoFormulario } from "./acciones";

const INICIAL: EstadoFormulario = {};

/** `volver` viene de ?volver=. La acción solo lo usa si es una ruta de esta app. */
export function FormularioLogin({ volver }: { volver?: string }) {
  const [estado, accion, pendiente] = useActionState(iniciarSesion, INICIAL);
  return (
    <form action={accion} className="space-y-5">
      {volver && <input type="hidden" name="volver" value={volver} />}
      <Campo nombre="email" etiqueta="Correo" type="email" autoComplete="email" defaultValue={estado.valores?.email} />
      <Campo nombre="password" etiqueta="Contraseña" type="password" autoComplete="current-password" />
      <Mensaje error={estado.error} />
      <Button type="submit" disabled={pendiente} className="h-11 w-full">
        {pendiente ? "Entrando…" : "Iniciar sesión"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="font-medium text-primary underline-offset-4 hover:underline">
          Crea una
        </Link>
      </p>
    </form>
  );
}

const ROLES = [
  { valor: "estudiante", titulo: "Soy estudiante", descripcion: "Busco prácticas o voluntariados." },
  { valor: "organizacion", titulo: "Soy organización", descripcion: "Publico ofertas y busco candidatos." },
] as const;

export function FormularioRegistro() {
  const [estado, accion, pendiente] = useActionState(crearCuenta, INICIAL);
  const v = estado.valores;
  return (
    <form action={accion} className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">¿Cómo usarás EncajaMatch?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ROLES.map(({ valor, titulo, descripcion }) => (
            <label
              key={valor}
              className="flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 transition-colors has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="rol"
                value={valor}
                required
                defaultChecked={v?.rol === valor}
                aria-labelledby={`rol-${valor}`}
                aria-describedby={`rol-${valor}-detalle`}
                className="mt-0.5 size-5 shrink-0 accent-primary"
              />
              <span>
                <span id={`rol-${valor}`} className="block font-semibold">
                  {titulo}
                </span>
                <span id={`rol-${valor}-detalle`} className="block text-sm text-muted-foreground">
                  {descripcion}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo nombre="nombre" etiqueta="Nombre" autoComplete="given-name" maxLength={50} defaultValue={v?.nombre} />
        <Campo
          nombre="apellidos"
          etiqueta="Apellidos"
          autoComplete="family-name"
          maxLength={50}
          defaultValue={v?.apellidos}
        />
      </div>
      <Campo nombre="email" etiqueta="Correo" type="email" autoComplete="email" defaultValue={v?.email} />
      <Campo
        nombre="password"
        etiqueta="Contraseña"
        type="password"
        autoComplete="new-password"
        minLength={8}
        ayuda="Mínimo 8 caracteres."
      />
      <Campo
        nombre="confirmacion"
        etiqueta="Confirmación de contraseña"
        type="password"
        autoComplete="new-password"
        minLength={8}
      />
      <Mensaje error={estado.error} aviso={estado.aviso} />
      <Button type="submit" disabled={pendiente} className="h-11 w-full">
        {pendiente ? "Creando tu cuenta…" : "Crear cuenta"}
      </Button>
      {/* Texto A de docs/consentimientos.md, tal cual. */}
      <p className="text-sm text-muted-foreground">
        Al crear tu cuenta confirmas que tienes 18 años o más. EncajaMatch usa tu nombre y tu correo para darte acceso
        a la plataforma. Más información en la{" "}
        <Link href="/privacidad" className="font-medium text-primary underline underline-offset-4">
          Política de privacidad
        </Link>
        .
      </p>
      <p className="text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </form>
  );
}

/**
 * `nombre` es el name del campo. El id sale de useId(): Next conserva oculta la página anterior
 * (<Activity>), y un id fijo como "email" quedaría repetido entre /login y /registro.
 * Los campos de contraseña llevan un botón de ojo (44 × 44 px) para mostrarla u ocultarla.
 */
export function Campo({
  nombre,
  etiqueta,
  ayuda,
  type,
  ...props
}: { nombre: string; etiqueta: string; ayuda?: string } & ComponentProps<typeof Input>) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const esContrasena = type === "password";
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      <div className="relative">
        <Input
          id={id}
          name={nombre}
          required
          type={esContrasena && visible ? "text" : type}
          className={cn("h-11 text-base", esContrasena && "pr-12")}
          aria-describedby={ayuda ? `${id}-ayuda` : undefined}
          {...props}
        />
        {esContrasena && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Mostrar ${etiqueta.toLowerCase()}`}
            aria-pressed={visible}
            aria-controls={id}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 right-0 size-11 text-muted-foreground"
          >
            {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </Button>
        )}
      </div>
      {ayuda && (
        <p id={`${id}-ayuda`} className="text-sm text-muted-foreground">
          {ayuda}
        </p>
      )}
    </div>
  );
}

/** Errores con ícono, no solo con color (docs/diseno.md). aria-live los anuncia al aparecer. */
function Mensaje({ error, aviso }: { error?: string; aviso?: string }) {
  return (
    <div aria-live="polite">
      {error && (
        <p className="flex items-center gap-1.5 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      {aviso && <p className="text-sm">{aviso}</p>}
    </div>
  );
}
