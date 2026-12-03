import "server-only";
import { cookies } from "next/headers";
import {
  MIN_SESSION_SECRET_LENGTH,
  verifySessionToken,
} from "@/lib/admin-session";

/**
 * Verifica la sesión del administrador directamente en el servidor (Server
 * Actions y Server Components). Nunca confiar únicamente en proxy.ts, ya que
 * las Server Actions son endpoints POST invocables desde cualquier ruta.
 */
export async function isAdminAuthenticated(): Promise<boolean> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < MIN_SESSION_SECRET_LENGTH) {
    return false;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("admin_session")?.value;
    return await verifySessionToken(token, secret);
  } catch {
    return false;
  }
}
