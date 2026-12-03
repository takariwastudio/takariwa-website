"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAutomatedBotRequest } from "@/lib/bot-protection";
import { notifyNewContact } from "@/lib/email";
import { notifyDiscordContact } from "@/lib/discord";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  isHoneypotTriggered,
  isValidEmail,
  validateMensaje,
  validateNombre,
  validateTelefono,
} from "@/lib/validation";

export interface SubmitResult {
  ok: boolean;
  error?: string;
}

export interface ContactPayload {
  nombre: string;
  telefono: string;
  email: string;
  mensaje: string;
  aceptaPolitica: boolean;
}

export async function submitContact(
  payload: ContactPayload & { website?: string; _hp?: string },
): Promise<SubmitResult> {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Datos inválidos." };
  }

  if (isHoneypotTriggered(payload as unknown as Record<string, unknown>)) {
    console.warn("Honeypot triggered en submitContact");
    return { ok: true };
  }

  if (await isAutomatedBotRequest()) {
    console.warn("BotID bloqueó envío automatizado en submitContact");
    return { ok: false, error: "Solicitud rechazada." };
  }

  try {
    const hdrs = await headers();
    const ip = getClientIp(hdrs);
    const rl = await checkDistributedRateLimit(
      "contact",
      ip,
      5,
      10 * 60 * 1000,
    );
    if (!rl.allowed) {
      return {
        ok: false,
        error: "Demasiados mensajes. Espera unos minutos e intenta de nuevo.",
      };
    }
  } catch {
    // best-effort
  }

  const nombre = String(payload.nombre ?? "").trim();
  const telefono = String(payload.telefono ?? "").trim();
  const email = String(payload.email ?? "").trim();
  const mensaje = String(payload.mensaje ?? "").trim();

  if (!payload.aceptaPolitica) {
    return {
      ok: false,
      error: "Debes aceptar la política de privacidad.",
    };
  }

  const nombreErr = validateNombre(nombre);
  if (nombreErr) return { ok: false, error: nombreErr };
  const telErr = validateTelefono(telefono);
  if (telErr) return { ok: false, error: telErr };
  if (!email || !isValidEmail(email)) {
    return { ok: false, error: "El email no es válido." };
  }
  const msgErr = validateMensaje(mensaje);
  if (msgErr) return { ok: false, error: msgErr };

  const supabase = createServerSupabase();
  const { data: inserted, error: insertError } = await supabase
    .from("contacts")
    .insert({
      nombre,
      telefono,
      email,
      mensaje,
      status: "nuevo",
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    console.error("Error guardando contacto en Supabase:", insertError);
    // Fallback de emergencia: si fallara el insert en DB, intentar al menos sacar el correo
    const fallbackMail = await notifyNewContact(
      nombre,
      telefono,
      email,
      mensaje,
    );
    if (!fallbackMail.sent) {
      return {
        ok: false,
        error: "Hubo un error registrando tu mensaje. Intenta de nuevo.",
      };
    }
    return { ok: true };
  }

  revalidatePath("/admin/contactos");
  revalidatePath("/admin");

  after(async () => {
    await Promise.allSettled([
      notifyNewContact(nombre, telefono, email, mensaje, inserted.id),
      notifyDiscordContact(nombre, telefono, email, mensaje),
    ]);
  });

  return { ok: true };
}
