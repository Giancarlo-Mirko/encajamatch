import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/supabase";

/** Cliente de Supabase para Client Components. Lo protege la RLS. */
export function crearClienteNavegador() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
