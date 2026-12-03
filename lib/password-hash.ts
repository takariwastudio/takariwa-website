import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { timingSafeEqualStrings } from "@/lib/admin-session";

const scrypt = promisify(scryptCb);
const KEY_LEN = 64;

/**
 * Genera un hash scrypt con formato `scrypt:<saltHex>:<hashHex>`.
 * Se usa `:` en vez de `$` como separador para evitar interpolación accidental
 * de variables en archivos `.env`.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, KEY_LEN)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export async function verifyPasswordHash(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.trim().split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const [, salt, expectedHex] = parts;
  if (!salt || !/^[0-9a-f]+$/i.test(expectedHex)) {
    return false;
  }

  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (expectedBuf.length !== KEY_LEN) return false;
    const derived = (await scrypt(password, salt, KEY_LEN)) as Buffer;
    return timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

/**
 * Verifica la contraseña del administrador:
 * - Prioriza `ADMIN_PASSWORD_HASH` (scrypt) si está definido.
 * - Mantiene compatibilidad hacia atrás con `ADMIN_PASSWORD` si aún no se ha migrado.
 */
export async function verifyConfiguredAdminPassword(
  inputPassword: string,
): Promise<{ configured: boolean; valid: boolean }> {
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (passwordHash) {
    const valid = await verifyPasswordHash(inputPassword, passwordHash);
    return { configured: true, valid };
  }

  const plainPassword = process.env.ADMIN_PASSWORD;
  if (plainPassword) {
    const valid = await timingSafeEqualStrings(inputPassword, plainPassword);
    return { configured: true, valid };
  }

  return { configured: false, valid: false };
}
