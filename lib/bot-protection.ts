import "server-only";
import { checkBotId } from "botid/server";

/**
 * Verifica si la petición actual proviene de un bot automatizado usando
 * Vercel BotID. En entornos locales fuera de Vercel (sin VERCEL_OIDC_TOKEN)
 * degrada de forma segura sin interrumpir el flujo.
 */
export async function isAutomatedBotRequest(): Promise<boolean> {
  if (process.env.VERCEL !== "1" && process.env.NODE_ENV !== "development") {
    return false;
  }

  try {
    const verification = await checkBotId();
    return Boolean(verification.isBot && !verification.isVerifiedBot);
  } catch {
    return false;
  }
}
