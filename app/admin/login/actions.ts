"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  createSessionToken,
  MIN_SESSION_SECRET_LENGTH,
  timingSafeEqualStrings,
} from "@/lib/admin-session";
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
  const expectedPassword = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (
    !expectedUser ||
    !expectedPassword ||
    !secret ||
    secret.length < MIN_SESSION_SECRET_LENGTH
  ) {
    console.error(
      "Configuración de autenticación incompleta en el servidor (ADMIN_USER, ADMIN_PASSWORD o ADMIN_SESSION_SECRET >= 32 chars).",
    );
    return {
      error: "Configuración de autenticación incompleta en el servidor.",
    };
  }

  const user = String(formData.get("user") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = sanitizeNextPath(String(formData.get("next") ?? "/admin"));

  const [userOk, passOk] = await Promise.all([
    timingSafeEqualStrings(user, expectedUser),
    timingSafeEqualStrings(password, expectedPassword),
  ]);

  if (!userOk || !passOk) {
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
