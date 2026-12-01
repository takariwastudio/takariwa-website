"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { STATUSES, type BriefStatus } from "@/lib/brief-status";
import { notifyDiscordStatusChange } from "@/lib/discord";
import type { BriefFormData, BriefType } from "@/app/briefs/_shared/types";

export interface BriefActionResult {
  ok: boolean;
  error?: string;
}

export type UpdateStatusResult = BriefActionResult;

function extractBriefUploadPaths(data: BriefFormData | null | undefined): string[] {
  if (!data || typeof data !== "object") return [];
  const paths: string[] = [];

  for (const val of Object.values(data)) {
    const urls = Array.isArray(val) ? val : [val];
    for (const item of urls) {
      if (typeof item === "string" && item.includes("/brief-uploads/")) {
        const path = item.split("/brief-uploads/")[1]?.split("?")[0];
        if (path) paths.push(decodeURIComponent(path));
      }
    }
  }

  return paths;
}

export async function updateBriefStatus(
  id: string,
  status: BriefStatus,
): Promise<UpdateStatusResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  if (!STATUSES.includes(status)) {
    return { ok: false, error: "Estado inválido." };
  }

  const supabase = createServerSupabase();

  const { data: existing, error: fetchError } = await supabase
    .from("briefs")
    .select("type, empresa, contacto, status")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    console.error("Error leyendo brief antes de actualizar:", fetchError);
    return { ok: false, error: "No se encontró el brief." };
  }

  const previousStatus = existing.status;

  if (previousStatus === status) {
    return { ok: true };
  }

  const { error } = await supabase
    .from("briefs")
    .update({ status })
    .eq("id", id);

  if (error) {
    console.error("Error actualizando estado del brief:", error);
    return { ok: false, error: "No se pudo actualizar el estado." };
  }

  revalidatePath(`/admin/briefs/${id}`);
  revalidatePath("/admin/briefs");
  revalidatePath("/admin");

  after(async () => {
    await notifyDiscordStatusChange(
      existing.type as BriefType,
      id,
      existing.empresa,
      existing.contacto ?? "",
      previousStatus,
      status,
    );
  });

  return { ok: true };
}

export async function updateBriefNotes(
  id: string,
  notes: string,
): Promise<BriefActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const cleanNotes = notes.trim().slice(0, 5000);
  const supabase = createServerSupabase();

  const { error } = await supabase
    .from("briefs")
    .update({ notes: cleanNotes })
    .eq("id", id);

  if (error) {
    console.error("Error guardando notas del brief:", error);
    return { ok: false, error: "No se pudieron guardar las notas." };
  }

  revalidatePath(`/admin/briefs/${id}`);
  return { ok: true };
}

export async function deleteBrief(id: string): Promise<BriefActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const supabase = createServerSupabase();

  const { data: existing } = await supabase
    .from("briefs")
    .select("data")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("briefs").delete().eq("id", id);

  if (error) {
    console.error("Error eliminando brief:", error);
    return { ok: false, error: "No se pudo eliminar el brief." };
  }

  const uploadPaths = extractBriefUploadPaths(
    existing?.data as BriefFormData | undefined,
  );
  if (uploadPaths.length > 0) {
    await supabase.storage.from("brief-uploads").remove(uploadPaths);
  }

  revalidatePath("/admin/briefs");
  revalidatePath("/admin");

  return { ok: true };
}
