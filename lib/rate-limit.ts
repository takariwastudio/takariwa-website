import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Rate-limit híbrido:
 * - checkDistributedRateLimit(): persiste en Postgres (tabla rate_limits + RPC
 *   atómica check_rate_limit) para funcionar entre instancias serverless en Vercel,
 *   con fallback automático a memoria local si la base de datos no responde.
 * - checkRateLimit(): variante síncrona en memoria usada como respaldo y en tests.
 */

type Entry = { count: number; resetAt: number };

const stores = new Map<string, Map<string, Entry>>();
const MAX_NAMESPACES = 32;
const MAX_KEYS_PER_NAMESPACE = 5_000;

function getStore(namespace: string): Map<string, Entry> {
  let s = stores.get(namespace);
  if (!s) {
    if (stores.size >= MAX_NAMESPACES) {
      const oldest = stores.keys().next().value;
      if (oldest) stores.delete(oldest);
    }
    s = new Map();
    stores.set(namespace, s);
  }
  return s;
}

export function getClientIp(hdrs: Headers): string {
  return (
    hdrs.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip")?.trim() ||
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export function checkRateLimit(
  namespace: string,
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now();
  const store = getStore(namespace);
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    if (!entry && store.size >= MAX_KEYS_PER_NAMESPACE) {
      const oldestKey = store.keys().next().value;
      if (oldestKey) store.delete(oldestKey);
    }
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (entry.count < limit) {
    entry.count++;
    return { allowed: true };
  }

  return { allowed: false, retryAfterMs: entry.resetAt - now };
}

export async function checkDistributedRateLimit(
  namespace: string,
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: boolean; retryAfterMs?: number }> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase.rpc("check_rate_limit", {
      p_key: `${namespace}:${key.slice(0, 128)}`,
      p_limit: limit,
      p_window_ms: windowMs,
    });

    if (!error && data && typeof data === "object" && !Array.isArray(data)) {
      const result = data as { allowed?: boolean; retry_after_ms?: number };
      if (typeof result.allowed === "boolean") {
        return {
          allowed: result.allowed,
          ...(result.allowed
            ? {}
            : { retryAfterMs: Number(result.retry_after_ms ?? windowMs) }),
        };
      }
    }
  } catch {
    // Fallback silencioso a memoria local si falla la red o no hay env en test
  }

  return checkRateLimit(namespace, key, limit, windowMs);
}

// Limpieza periódica para no crecer indefinidamente en dev / long-running
if (typeof setInterval !== "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g = globalThis as any;
  if (!g.__takariwa_ratelimit_cleanup) {
    g.__takariwa_ratelimit_cleanup = setInterval(() => {
      const now = Date.now();
      for (const store of stores.values()) {
        for (const [k, v] of store.entries()) {
          if (now > v.resetAt) store.delete(k);
        }
      }
    }, 60_000);
    if (g.__takariwa_ratelimit_cleanup.unref) {
      g.__takariwa_ratelimit_cleanup.unref();
    }
  }
}
