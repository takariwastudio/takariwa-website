import { NextResponse } from "next/server";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { MIN_SESSION_SECRET_LENGTH } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

export async function GET() {
  const checks = {
    supabaseEnv: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
        process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    adminAuthEnv: Boolean(
      process.env.ADMIN_USER &&
        (process.env.ADMIN_PASSWORD_HASH?.trim() ||
          process.env.ADMIN_PASSWORD) &&
        (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >=
          MIN_SESSION_SECRET_LENGTH,
    ),
    emailEnv: Boolean(process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL),
    databaseReachable: false,
  };

  try {
    const supabase = createBrowserSupabase();
    const { error } = await supabase
      .from("projects")
      .select("id", { head: true, count: "exact" });
    checks.databaseReachable = !error;
  } catch {
    checks.databaseReachable = false;
  }

  const healthy =
    checks.supabaseEnv && checks.adminAuthEnv && checks.databaseReachable;

  return NextResponse.json(
    {
      ok: healthy,
      checks,
      timestamp: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
