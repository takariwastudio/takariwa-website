import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const str = String(value ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from("briefs")
    .select("id, created_at, type, status, empresa, contacto, email, notes")
    .order("created_at", { ascending: false })
    .limit(5000);

  if (error) {
    return new NextResponse("Error exportando briefs", { status: 500 });
  }

  const header = [
    "id",
    "fecha",
    "tipo",
    "estado",
    "empresa",
    "contacto",
    "email",
    "notas",
  ].join(",");

  const lines = (data ?? []).map((row) =>
    [
      csvCell(row.id),
      csvCell(row.created_at),
      csvCell(row.type),
      csvCell(row.status),
      csvCell(row.empresa),
      csvCell(row.contacto),
      csvCell(row.email),
      csvCell(row.notes),
    ].join(","),
  );

  const csv = "\uFEFF" + [header, ...lines].join("\r\n");
  const filename = `briefs-takariwa-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
