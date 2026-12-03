"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  createSessionToken,
  MIN_SESSION_SECRET_LENGTH,
  timingSafeEqualStrings,
} from "@/lib/admin-session";
import { isAutomatedBotRequest } from "@/lib/bot-protection";
import { verifyConfiguredAdminPassword } from "@/lib/password-hash";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rate-limit";

export interface LoginState {
  error?: string;
}

function sanitizeNextPath(raw: string): string {
  if (
    (raw === "/admin" || raw.startsWith("/admin/")) &&
    !raw.startsWith("/admin/login")
  ) {
    return raw;
  }
  return "/admin";
}

export async function loginAdmin(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (await isAutomatedBotRequest()) {
    return { error: "Acceso denegado." };
  }

  const hdrs = await headers();
  const ip = getClientIp(hdrs);

  const rl = await checkDistributedRateLimit(
    "admin-login",
    ip,
    5,
    15 * 60 * 1000,
  );
  if (!rl.allowed) {
    return {
      error:
        "Demasiados intentos de inicio de sesión. Espera unos minutos e intenta de nuevo.",
    };
  }

  const expectedUser = process.env.ADMIN_USER;
  const secret = process.env.ADMIN_SESSION_SECRET;
  const hasPassword = Boolean(
    process.env.ADMIN_PASSWORD_HASH?.trim() || process.env.ADMIN_PASSWORD,
  );

  if (
    !expectedUser ||
    !hasPassword ||
    !secret ||
    secret.length < MIN_SESSION_SECRET_LENGTH
  ) {
    console.error(
      "Configuración de autenticación incompleta en el servidor (ADMIN_USER, ADMIN_PASSWORD_HASH/ADMIN_PASSWORD o ADMIN_SESSION_SECRET >= 32 chars).",
    );
    return {
      error: "Configuración de autenticación incompleta en el servidor.",
    };
  }

  const user = String(formData.get("user") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = sanitizeNextPath(String(formData.get("next") ?? "/admin"));

  const [userOk, passwordCheck] = await Promise.all([
    timingSafeEqualStrings(user, expectedUser),
    verifyConfiguredAdminPassword(password),
  ]);

  if (!userOk || !passwordCheck.valid) {
    return { error: "Usuario o contraseña incorrectos." };
  }

  const token = await createSessionToken(secret);
  const cookieStore = await cookies();
  cookieStore.set("admin_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect(next);
}

export async function logoutAdmin() {
  const cookieStore = await cookies();
  cookieStore.delete("admin_session");
  redirect("/admin/login");
}
