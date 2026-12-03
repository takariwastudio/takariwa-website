import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// service_role key: se salta RLS. Solo se importa desde código de servidor
// (server actions, server components) — nunca desde un componente cliente.
export function createServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el servidor.",
    );
  }

  return createClient<Database>(url, serviceKey, {
    auth: { persistSession: false },
  });
}
