"use server";

import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-guard";
import {
  CONTACT_STATUSES,
  type ContactStatus,
} from "@/lib/contact-status";
import { createServerSupabase } from "@/lib/supabase/server";

export interface ContactActionResult {
  ok: boolean;
  error?: string;
}

export async function updateContactStatus(
  id: string,
  status: ContactStatus,
): Promise<ContactActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  if (!CONTACT_STATUSES.includes(status)) {
    return { ok: false, error: "Estado inválido." };
  }

  const supabase = createServerSupabase();
  const { error } = await supabase
    .from("contacts")
    .update({ status })
    .eq("id", id);

  if (error) {
    console.error("Error actualizando estado del contacto:", error);
    return { ok: false, error: "No se pudo actualizar el estado." };
  }

  revalidatePath("/admin/contactos");
  revalidatePath("/admin");

  return { ok: true };
}

export async function deleteContact(id: string): Promise<ContactActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const supabase = createServerSupabase();
  const { error } = await supabase.from("contacts").delete().eq("id", id);

  if (error) {
    console.error("Error eliminando contacto:", error);
    return { ok: false, error: "No se pudo eliminar el contacto." };
  }

  revalidatePath("/admin/contactos");
  revalidatePath("/admin");

  return { ok: true };
}
