import Link from "next/link";
import type { Metadata } from "next";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  CONTACT_STATUSES,
  CONTACT_STATUS_LABEL,
  contactStatusLabel,
  contactStatusVariant,
  type ContactStatus,
} from "@/lib/contact-status";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ContactActions } from "./ContactActions";

export const metadata: Metadata = {
  title: "Contactos | Admin",
};

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function AdminContactosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const { status: statusRaw, q: qRaw, page: pageRaw } = await searchParams;
  const statusFilter = CONTACT_STATUSES.includes(statusRaw as ContactStatus)
    ? (statusRaw as ContactStatus)
    : "all";
  const q = (qRaw ?? "").trim().slice(0, 80);
  const page = Math.max(1, parseInt(pageRaw ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = createServerSupabase();
  let query = supabase
    .from("contacts")
    .select("id, created_at, nombre, telefono, email, mensaje, status", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  if (q) {
    const safeQ = q.replace(/[%_,()]/g, "");
    if (safeQ) {
      query = query.or(
        `nombre.ilike.%${safeQ}%,email.ilike.%${safeQ}%,telefono.ilike.%${safeQ}%,mensaje.ilike.%${safeQ}%`,
      );
    }
  }

  const { data: contacts, error, count } = await query;
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  const tabs: { label: string; value: "all" | ContactStatus }[] = [
    { label: "Todos", value: "all" },
    ...CONTACT_STATUSES.map((s) => ({
      label: CONTACT_STATUS_LABEL[s],
      value: s,
    })),
  ];

  function buildHref(overrides: {
    status?: string;
    q?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    const nextStatus = overrides.status ?? statusFilter;
    const nextQ = overrides.q !== undefined ? overrides.q : q;
    const nextPage = overrides.page ?? 1;

    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    if (nextQ) params.set("q", nextQ);
    if (nextPage > 1) params.set("page", String(nextPage));

    const qs = params.toString();
    return qs ? `/admin/contactos?${qs}` : "/admin/contactos";
  }

  return (
    <div className="px-4 py-6 sm:px-6 md:px-8 md:py-10">
      <p className="font-body text-[0.7rem] tracking-[0.2em] text-accent uppercase">
        Takariwa Studio
      </p>
      <h1 className="font-display mt-1 mb-6 text-3xl tracking-wide text-foreground sm:text-4xl">
        Contactos web
      </h1>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <Link
              key={tab.value}
              href={buildHref({ status: tab.value, page: 1 })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 font-body text-sm font-semibold transition-colors sm:px-4 sm:py-2",
                statusFilter === tab.value
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <form action="/admin/contactos" method="get" className="flex gap-2">
          {statusFilter !== "all" && (
            <input type="hidden" name="status" value={statusFilter} />
          )}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Buscar nombre, email, teléfono..."
            className="w-full rounded-full border border-border bg-card px-4 py-1.5 font-body text-sm text-foreground outline-none focus:border-primary sm:w-64"
          />
          <button
            type="submit"
            className="rounded-full border border-border bg-card px-4 py-1.5 font-body text-sm font-semibold text-foreground hover:bg-muted"
          >
            Buscar
          </button>
        </form>
      </div>

      {error && (
        <p className="font-body text-sm text-destructive">
          No se pudieron cargar los contactos: {error.message}
        </p>
      )}

      {!error && contacts?.length === 0 && (
        <p className="font-body text-sm text-muted-foreground">
          No hay mensajes que coincidan con el filtro actual.
        </p>
      )}

      {!error && contacts && contacts.length > 0 && (
        <>
          <div className="flex flex-col gap-3">
            {contacts.map((c) => {
              const cleanPhone = c.telefono.replace(/[^0-9]/g, "");
              return (
                <Card key={c.id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-body text-base font-semibold text-foreground">
                          {c.nombre}
                        </h2>
                        <Badge variant={contactStatusVariant(c.status)}>
                          {contactStatusLabel(c.status)}
                        </Badge>
                        <span className="font-body text-xs text-muted-foreground">
                          {new Date(c.created_at).toLocaleString("es-VE")}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-body text-xs text-muted-foreground">
                        <a
                          href={`mailto:${c.email}`}
                          className="hover:text-primary hover:underline"
                        >
                          {c.email}
                        </a>
                        {cleanPhone ? (
                          <a
                            href={`https://wa.me/${cleanPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-primary hover:underline"
                          >
                            {c.telefono} (WhatsApp ↗)
                          </a>
                        ) : (
                          <span>{c.telefono}</span>
                        )}
                      </div>
                    </div>

                    <ContactActions id={c.id} initialStatus={c.status} />
                  </div>

                  <p className="mt-3 font-body text-sm leading-relaxed whitespace-pre-wrap text-foreground/85">
                    {c.mensaje}
                  </p>
                </Card>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <p className="font-body text-xs text-muted-foreground">
                Página {page} de {totalPages} · {count} mensajes
              </p>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Link
                    href={buildHref({ page: page - 1 })}
                    className="rounded-full border border-border px-4 py-1.5 font-body text-sm text-foreground hover:bg-muted"
                  >
                    ← Anterior
                  </Link>
                ) : (
                  <span className="rounded-full border border-border/50 px-4 py-1.5 font-body text-sm text-muted-foreground/50">
                    ← Anterior
                  </span>
                )}
                {page < totalPages ? (
                  <Link
                    href={buildHref({ page: page + 1 })}
                    className="rounded-full border border-border px-4 py-1.5 font-body text-sm text-foreground hover:bg-muted"
                  >
                    Siguiente →
                  </Link>
                ) : (
                  <span className="rounded-full border border-border/50 px-4 py-1.5 font-body text-sm text-muted-foreground/50">
                    Siguiente →
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
