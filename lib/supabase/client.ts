import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// anon/publishable key — solo lectura sobre tablas públicas con RLS activo y
// subida con token firmado (uploadToSignedUrl).
export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en las variables de entorno.",
    );
  }

  return createClient<Database>(url, anonKey);
}
