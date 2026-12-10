"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { CircleCheck, FileText } from "lucide-react";
import { Campo, Seccion } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ErrorApi, procesarCv, regenerarEmbeddingEstudiante, type EstadoEmbedding } from "@/lib/api";
import { crearClienteNavegador } from "@/lib/supabase/client";

/** null: no hay CV. */
type Estado = EstadoEmbedding | "procesando" | null;

const MAXIMO = 2 * 1024 * 1024; // el bucket `cvs` tiene el mismo límite (EM-2)

const TEXTO_ESTADO: Record<Exclude<Estado, null>, string> = {
  pendiente: "Pendiente",
  procesando: "Procesando…",
  listo: "Listo",
  error: "Error",
};

/** El navegador valida antes de subir; el bucket lo vuelve a validar. */
function validarArchivo(archivo: File | null) {
  if (!archivo) return "Elige tu CV en PDF.";
  if (archivo.type !== "application/pdf") return "Tu CV tiene que ser un archivo PDF.";
  if (archivo.size > MAXIMO) return "Tu CV pesa más de 2 MB. Sube un PDF más liviano.";
}

type Props = { estudianteId: string; filaExiste: boolean; estadoInicial: Estado };

/** EM-11. Sube, reemplaza y elimina `cvs/{id}/cv.pdf` con el consentimiento (texto B de docs/consentimientos.md). */
export function GestorCv({ estudianteId, filaExiste, estadoInicial }: Props) {
  const id = useId();
  const ruta = `${estudianteId}/cv.pdf`;
  const [existe, setExiste] = useState(filaExiste);
  const [estado, setEstado] = useState<Estado>(estadoInicial);
  // Si ya hay un CV, el consentimiento ya se dio al subirlo.
  const [consentido, setConsentido] = useState(estadoInicial !== null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [error, setError] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const selector = useRef<HTMLInputElement>(null);

  function elegir(nuevo: File | null) {
    setArchivo(nuevo);
    setAviso(undefined);
    setError(nuevo ? validarArchivo(nuevo) : undefined);
  }

  async function procesar() {
    setEstado("procesando");
    try {
      await procesarCv();
      setEstado("listo");
    } catch (e) {
      setEstado("error");
      // El 422 trae "Tu CV parece una imagen escaneada; sube un PDF con texto." (contrato).
      setError(e instanceof ErrorApi ? e.message : "No pudimos procesar tu CV. Inténtalo de nuevo.");
    }
  }

  async function subir(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setAviso(undefined);
    const motivo = validarArchivo(archivo);
    setError(motivo);
    if (motivo || !archivo) return;

    setOcupado(true);
    const supabase = crearClienteNavegador();
    const subida = await supabase.storage.from("cvs").upload(ruta, archivo, { upsert: true, contentType: "application/pdf" });
    const fila = { cv_path: ruta, consentimiento_cv_en: new Date().toISOString() };
    // No es upsert: el upsert pide permiso de UPDATE sobre `id`, y los permisos por columna (EM-2) no lo dan.
    const actualizar = () => supabase.from("estudiantes").update(fila).eq("id", estudianteId);
    let guardado = subida.error
      ? subida
      : existe
        ? await actualizar()
        : await supabase.from("estudiantes").insert({ id: estudianteId, ...fila });
    // Next conserva esta página oculta (Activity): si la fila se creó después al guardar el perfil, `existe` quedó viejo.
    if (guardado.error && "code" in guardado.error && guardado.error.code === "23505") guardado = await actualizar();
    if (guardado.error) {
      setError("No pudimos subir tu CV. Revisa tu conexión e inténtalo de nuevo.");
      setOcupado(false);
      return;
    }
    setExiste(true);
    elegir(null);
    if (selector.current) selector.current.value = "";
    await procesar();
    setOcupado(false);
  }

  async function eliminar() {
    setConfirmar(false);
    setOcupado(true);
    setError(undefined);
    setAviso(undefined);
    const supabase = crearClienteNavegador();
    const borrado = await supabase.storage.from("cvs").remove([ruta]);
    const limpio = borrado.error
      ? borrado
      : await supabase
          .from("estudiantes")
          .update({ cv_path: null, cv_texto: null, consentimiento_cv_en: null })
          .eq("id", estudianteId);
    if (limpio.error) {
      setError("No pudimos eliminar tu CV. Revisa tu conexión e inténtalo de nuevo.");
      setOcupado(false);
      return;
    }
    setEstado(null);
    setConsentido(false);
    try {
      await regenerarEmbeddingEstudiante();
      setAviso("Eliminamos tu CV.");
    } catch {
      setAviso("Eliminamos tu CV. No pudimos actualizar tus recomendaciones; reintenta guardando tu perfil.");
    }
    setOcupado(false);
  }

  return (
    <div className="space-y-6">
      {estado !== null && (
        <Seccion titulo="Tu CV">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm">
              <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <span>
                cv.pdf · Estado: <span className="font-medium">{TEXTO_ESTADO[estado]}</span>
              </span>
            </p>
            <Button
              type="button"
              variant="destructive"
              className="h-11 w-full sm:w-auto"
              disabled={ocupado}
              onClick={() => setConfirmar(true)}
            >
              Eliminar CV
            </Button>
          </div>
        </Seccion>
      )}

      <form noValidate onSubmit={subir}>
        <Seccion titulo={estado === null ? "Sube tu CV" : "Reemplaza tu CV"}>
          {/* Texto B de docs/consentimientos.md. Obligatorio para subir. */}
          <div className="space-y-2">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={consentido}
                onChange={(e) => setConsentido(e.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-primary"
              />
              <span>
                Autorizo a EncajaMatch a guardar y analizar mi CV para recomendarme ofertas, y a mostrarlo solo a las
                organizaciones a cuyas ofertas postule.
              </span>
            </label>
            <p className="pl-8 text-sm text-muted-foreground">
              Tu CV se analiza con inteligencia artificial para calcular qué ofertas encajan contigo. La IA solo
              recomienda: quien decide es la organización. Puedes eliminar tu CV cuando quieras. No incluyas tu DNI, tu
              dirección exacta, datos de salud ni foto.{" "}
              <Link href="/privacidad#cv" className="font-medium text-primary underline-offset-4 hover:underline">
                Más información
              </Link>
            </p>
          </div>

          <Campo id={`${id}archivo`} etiqueta="Archivo PDF, hasta 2 MB" error={error}>
            <Input
              ref={selector}
              type="file"
              accept="application/pdf,.pdf"
              disabled={!consentido || ocupado}
              onChange={(e) => elegir(e.target.files?.[0] ?? null)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}archivo-error` : undefined}
              className="h-11 py-2.5"
            />
          </Campo>

          <Button type="submit" disabled={!consentido || ocupado} className="h-11 w-full sm:w-auto sm:px-6">
            {ocupado ? "Subiendo…" : estado === null ? "Subir CV" : "Reemplazar CV"}
          </Button>
        </Seccion>
      </form>

      <div aria-live="polite">
        {aviso && (
          <p className="flex items-center gap-1.5 text-sm text-primary">
            <CircleCheck className="size-4 shrink-0" aria-hidden />
            {aviso}
          </p>
        )}
      </div>

      <Dialog open={confirmar} onOpenChange={setConfirmar}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>¿Eliminar tu CV?</DialogTitle>
            <DialogDescription>
              Borramos el archivo y su texto, y tus recomendaciones dejan de usarlo. No se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" className="h-11" />}>Cancelar</DialogClose>
            <Button variant="destructive" className="h-11" onClick={() => void eliminar()}>
              Sí, eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
