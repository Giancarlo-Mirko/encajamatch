import type { NextRequest } from "next/server";
import { actualizarSesion } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return actualizarSesion(request);
}

export const config = {
  // Todo menos /api (Flask), los archivos de Next y las imágenes.
  matcher: ["/((?!api/|_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
