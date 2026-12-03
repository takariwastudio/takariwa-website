"use server";

import { after } from "next/server";
import { headers } from "next/headers";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAutomatedBotRequest } from "@/lib/bot-protection";
import { notifyNewBrief } from "@/lib/email";
import { notifyDiscordBrief } from "@/lib/discord";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  ALLOWED_BRIEF_UPLOAD_MIMES,
  MAX_BRIEF_FILE_BYTES,
  isHoneypotTriggered,
  isValidBriefType,
  isValidEmail,
  validateBriefPayloadSize,
  validateContacto,
  validateEmpresa,
} from "@/lib/validation";
import type { BriefFormData, BriefType } from "./types";

export interface SubmitResult {
  ok: boolean;
  error?: string;
}

export interface SignedUploadResult {
  ok: boolean;
  path?: string;
  token?: string;
  publicUrl?: string;
  error?: string;
}

function slugifyFileName(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9.]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "archivo"
  );
}

export async function createBriefUploadUrl(
  type: BriefType,
  fileName: string,
  mimeType: string,
  fileSize: number,
): Promise<SignedUploadResult> {
  if (!isValidBriefType(type)) {
    return { ok: false, error: "Tipo de brief inválido." };
  }

  if (await isAutomatedBotRequest()) {
    return { ok: false, error: "Solicitud rechazada." };
  }

  if (
    !mimeType ||
    !(ALLOWED_BRIEF_UPLOAD_MIMES as readonly string[]).includes(mimeType)
  ) {
    return {
      ok: false,
      error: "Formato de archivo no permitido (usa imagen, video MP4/WebM o PDF).",
    };
  }

  if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_BRIEF_FILE_BYTES) {
    return {
      ok: false,
      error: "Cada archivo debe pesar máximo 15 MB.",
    };
  }

  try {
    const hdrs = await headers();
    const ip = getClientIp(hdrs);
    const rl = await checkDistributedRateLimit(
      "brief-upload",
      ip,
      20,
      15 * 60 * 1000,
    );
    if (!rl.allowed) {
      return {
        ok: false,
        error: "Demasiadas subidas seguidas. Intenta de nuevo en unos minutos.",
      };
    }
  } catch {
    // best-effort
  }

  const supabase = createServerSupabase();
  const path = `${type}/${crypto.randomUUID()}-${slugifyFileName(fileName)}`;

  const { data, error } = await supabase.storage
    .from("brief-uploads")
    .createSignedUploadUrl(path);

  if (error || !data) {
    console.error("Error creando URL firmada para brief:", error);
    return {
      ok: false,
      error: "No se pudo preparar la subida del archivo.",
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("brief-uploads").getPublicUrl(path);

  return {
    ok: true,
    path: data.path,
    token: data.token,
    publicUrl,
  };
}

export async function submitBrief(
  type: BriefType,
  data: BriefFormData,
): Promise<SubmitResult> {
  if (!isValidBriefType(type)) {
    return { ok: false, error: "Tipo de brief inválido." };
  }

  if (await isAutomatedBotRequest()) {
    return { ok: false, error: "Solicitud rechazada." };
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "Datos inválidos." };
  }

  if (isHoneypotTriggered(data as Record<string, unknown>)) {
    console.warn("Honeypot triggered en submitBrief", { type });
    return { ok: true };
  }

  try {
    const hdrs = await headers();
    const ip = getClientIp(hdrs);
    const rl = await checkDistributedRateLimit(
      `brief:${type}`,
      ip,
      5,
      10 * 60 * 1000,
    );
    if (!rl.allowed) {
      return {
        ok: false,
        error: "Demasiados envíos. Intenta de nuevo en unos minutos.",
      };
    }
  } catch {
    // best-effort
  }

  const empresa = String(data.nombre_marca ?? data.empresa ?? "").trim();
  const contactoNombre = String(
    data.responsable ?? data.contacto ?? "",
  ).trim();
  const email = String(data.email ?? "").trim();

  const empresaErr = validateEmpresa(empresa);
  if (empresaErr) return { ok: false, error: empresaErr };
  const contactoErr = validateContacto(contactoNombre);
  if (contactoErr) return { ok: false, error: contactoErr };
  if (email && !isValidEmail(email)) {
    return { ok: false, error: "El correo electrónico no parece válido." };
  }
  const sizeErr = validateBriefPayloadSize(data);
  if (sizeErr) return { ok: false, error: sizeErr };

  const supabase = createServerSupabase();

  const { data: inserted, error } = await supabase
    .from("briefs")
    .insert({
      type,
      empresa,
      contacto: contactoNombre,
      email: email || null,
      status: "nuevo",
      data,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Error guardando brief:", error);
    return {
      ok: false,
      error: "No se pudo guardar el brief. Intenta de nuevo en unos minutos.",
    };
  }

  after(async () => {
    await Promise.allSettled([
      notifyNewBrief(type, inserted.id, empresa, contactoNombre, email, data),
      notifyDiscordBrief(
        type,
        inserted.id,
        empresa,
        contactoNombre,
        email,
        data,
      ),
    ]);
  });

  return { ok: true };
}
