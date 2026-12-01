/**
 * Sesión de admin firmada con HMAC — sin librería de auth externa, porque es
 * un solo usuario/clave compartido (no hay tabla de usuarios). Usa Web Crypto
 * (crypto.subtle) en vez del módulo "crypto" de Node porque este código corre
 * tanto en proxy.ts (Edge runtime) como en server actions (Node runtime).
 */
const encoder = new TextEncoder();

export const MIN_SESSION_SECRET_LENGTH = 32;

async function getKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string) {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return new Uint8Array(0);
  }
  const bytes = hex.match(/.{1,2}/g) ?? [];
  return new Uint8Array(bytes.map((b) => parseInt(b, 16)));
}

/**
 * Comparación en tiempo constante compatible con Web Crypto (Edge y Node),
 * sin filtrar la longitud de los strings comparados.
 */
export async function timingSafeEqualStrings(
  input: string,
  expected: string,
): Promise<boolean> {
  const ephemeralSecret = "takariwa-constant-time-compare-key";
  const key = await getKey(ephemeralSecret);
  const expectedMac = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(expected),
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    expectedMac,
    encoder.encode(input),
  );
}

export async function createSessionToken(
  secret: string,
  maxAgeSeconds = 60 * 60 * 24 * 7,
) {
  const payload = JSON.stringify({ exp: Date.now() + maxAgeSeconds * 1000 });
  const payloadB64 = btoa(payload);
  const key = await getKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadB64),
  );
  return `${payloadB64}.${toHex(signature)}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string,
): Promise<boolean> {
  if (!token || !secret) return false;
  const [payloadB64, sigHex] = token.split(".");
  if (!payloadB64 || !sigHex) return false;

  try {
    const sigBytes = fromHex(sigHex);
    if (sigBytes.length === 0) return false;

    const key = await getKey(secret);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      encoder.encode(payloadB64),
    );
    if (!valid) return false;

    const payload = JSON.parse(atob(payloadB64)) as { exp: number };
    return typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}
