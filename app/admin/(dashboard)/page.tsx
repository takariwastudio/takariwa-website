import Link from "next/link";
import {
  Inbox,
  Globe,
  Palette,
  Share2,
  Clapperboard,
  CalendarClock,
  MessageSquare,
} from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { daysAgoISOString, bucketByDay } from "@/lib/dates";
import {
  BRIEF_TYPE_LABEL,
  BRIEF_TYPE_COLOR_HEX,
  type BriefType,
} from "@/app/briefs/_shared/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { BriefsTrendChart, BriefsTypeChart } from "@/components/admin/charts";

export const dynamic = "force-dynamic";

const TREND_DAYS = 30;

const TYPE_ICON: Record<BriefType, typeof Inbox> = {
  web: Globe,
  diseno: Palette,
  social: Share2,
  audiovisual: Clapperboard,
};

export default async function AdminDashboardPage() {
  const supabase = createServerSupabase();
  const sevenDaysAgo = daysAgoISOString(7);
  const trendWindowStart = daysAgoISOString(TREND_DAYS);
  const types = Object.keys(TYPE_ICON) as BriefType[];

  // Conteos exactos ejecutados en Postgres (head: true evita transferir filas
  // a memoria en Node y elimina el tope por defecto de 1.000 filas de PostgREST).
  const [
    totalRes,
    newThisWeekRes,
    newContactsRes,
    trendRowsRes,
    ...typeCountResults
  ] = await Promise.all([
    supabase.from("briefs").select("*", { count: "exact", head: true }),
    supabase
      .from("briefs")
      .select("*", { count: "exact", head: true })
      .gte("created_at", sevenDaysAgo),
    supabase
      .from("contacts")
      .select("*", { count: "exact", head: true })
      .eq("status", "nuevo"),
    supabase
      .from("briefs")
      .select("type, created_at")
      .gte("created_at", trendWindowStart)
      .limit(5000),
    ...types.map((t) =>
      supabase
        .from("briefs")
        .select("*", { count: "exact", head: true })
        .eq("type", t),
    ),
  ]);

  const total = totalRes.count ?? 0;
  const newThisWeek = newThisWeekRes.count ?? 0;
  const newContacts = newContactsRes.count ?? 0;
  const trendRows = trendRowsRes.data ?? [];

  const countByType = types.map((t, idx) => ({
    type: t,
    count: typeCountResults[idx]?.count ?? 0,
  }));

  const stats = [
    { label: "Total de briefs", value: total, icon: Inbox },
    {
      label: "Nuevos esta semana",
      value: newThisWeek,
      icon: CalendarClock,
    },
    {
      label: "Contactos pendientes",
      value: newContacts,
      icon: MessageSquare,
    },
    ...countByType.map((c) => ({
      label: `Briefs de ${BRIEF_TYPE_LABEL[c.type].toLowerCase()}`,
      value: c.count,
      icon: TYPE_ICON[c.type],
    })),
  ];

  const trendData = bucketByDay(
    trendRows.map((r) => r.created_at),
    TREND_DAYS,
  ).map((d) => ({ label: d.label, count: d.count }));

  const typeDataInWindow = types.map((t) => ({
    type: t,
    count: trendRows.filter((r) => r.type === t).length,
  }));

  const typeChartData = typeDataInWindow
    .filter((c) => c.count > 0)
    .map((c) => ({
      label: BRIEF_TYPE_LABEL[c.type],
      count: c.count,
      color: `#${BRIEF_TYPE_COLOR_HEX[c.type]}`,
    }));

  return (
    <div className="px-4 py-6 sm:px-6 md:px-8 md:py-10">
      <p className="font-body text-[0.7rem] tracking-[0.2em] text-accent uppercase">
        Takariwa Studio
      </p>
      <h1 className="font-display mt-1 mb-8 text-4xl tracking-wide text-foreground">
        Dashboard
      </h1>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-7">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{s.label}</CardTitle>
              <s.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <span className="font-display text-4xl text-foreground">
                {s.value}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Briefs recibidos</CardTitle>
            <CardDescription>Últimos {TREND_DAYS} días</CardDescription>
          </CardHeader>
          <CardContent>
            <BriefsTrendChart data={trendData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Por tipo</CardTitle>
            <CardDescription>Últimos {TREND_DAYS} días</CardDescription>
          </CardHeader>
          <CardContent>
            <BriefsTypeChart data={typeChartData} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/admin/briefs"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-body text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
        >
          Ver todos los briefs →
        </Link>
        <Link
          href="/admin/contactos"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 font-body text-sm font-semibold text-foreground transition-transform hover:-translate-y-0.5"
        >
          Ver contactos web →
        </Link>
      </div>
    </div>
  );
}
