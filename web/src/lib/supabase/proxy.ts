import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/supabase";

const RUTAS_PRIVADAS = ["/estudiante", "/organizacion", "/admin"];

function esPrivada(ruta: string) {
  return RUTAS_PRIVADAS.some((p) => ruta === p || ruta.startsWith(`${p}/`));
}

/**
 * Refresca la sesión de Supabase en cada request y manda a /login a quien entra
 * sin sesión a una ruta privada. El control de rol lo hace cada sección (ControlDeRol).
 */
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesParaGuardar) {
          cookiesParaGuardar.forEach(({ name, value }) => request.cookies.set(name, value));
          respuesta = NextResponse.next({ request });
          cookiesParaGuardar.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
        },
      },
    },
  );

  // Valida el token y lo renueva si hace falta. No pongas código entre crear el cliente y esta línea.
  const { data } = await supabase.auth.getClaims();

  const ruta = request.nextUrl.pathname;
  if (!data?.claims && esPrivada(ruta)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?volver=${encodeURIComponent(ruta + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return respuesta;
}
