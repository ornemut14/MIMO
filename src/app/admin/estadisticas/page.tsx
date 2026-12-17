import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireSuperadmin } from "@/lib/auth";
import { getStats } from "@/lib/stats";
import { fmtMoney } from "@/lib/utils";
import { BarList, TimeChart } from "@/components/charts";
import { Card, PageHeader, Stat } from "@/components/ui";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Estadísticas" };

const RANGES = [7, 30, 90] as const;

function Panel({ title, hint, children, className }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-stone-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export default async function StatsPage({ searchParams }: PageProps<"/admin/estadisticas">) {
  await requireSuperadmin();
  const { dias } = await searchParams;
  const range = RANGES.find((r) => String(r) === dias) ?? 30;
  const s = await getStats(range);
  const c = s.counts;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estadísticas"
        subtitle="Quién entra, desde dónde y cómo se usa la plataforma."
        action={
          <div className="flex rounded-full bg-white p-1 ring-1 ring-stone-200">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={`/admin/estadisticas?dias=${r}`}
                className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium", r === range ? "bg-brand-900 text-cream" : "text-stone-600 hover:bg-stone-100")}
              >
                {r} días
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Visitantes únicos" value={s.totals.visitors.toLocaleString("es-AR")} hint={`Últimos ${range} días`} />
        <Stat label="Páginas vistas" value={s.totals.views.toLocaleString("es-AR")} hint={`Últimos ${range} días`} />
        <Stat label="Clientas nuevas" value={sum(s.newClients)} hint={`${c.clients.toLocaleString("es-AR")} en total`} />
        <Stat label="Negocios nuevos" value={sum(s.newBusinesses)} hint={`${c.businesses} en total`} />
        <Stat label="Sellos cargados" value={sum(s.stamps).toLocaleString("es-AR")} hint={`${sum(s.redeemed)} premios entregados`} />
        <Stat label="Ingreso mensual (débitos activos)" value={fmtMoney(c.mrr)} hint={`${c.activeBasic} Común · ${c.activeFeatured} Destacado`} />
        <Stat label="En prueba gratis" value={c.trialing} hint={`${c.problems} con pago rechazado o suspendidos`} />
        <Stat label="Con avisos push" value={c.pushUsers} hint="Personas que los activaron" />
      </div>

      <Panel title="Visitantes por día" hint="Personas distintas que abrieron la web o la app cada día.">
        <TimeChart days={s.days} series={[{ name: "Visitantes", values: s.visitors }]} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Altas por día" hint="Cuentas nuevas de clientas y negocios registrados.">
          <TimeChart
            kind="lines"
            days={s.days}
            series={[
              { name: "Clientas", values: s.newClients },
              { name: "Negocios", values: s.newBusinesses },
            ]}
          />
        </Panel>
        <Panel title="Sellos cargados por día" hint="Todos los negocios juntos.">
          <TimeChart days={s.days} series={[{ name: "Sellos", values: s.stamps }]} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Visitantes por provincia" hint="Según la provincia de su cuenta. Sin cuenta: «Sin dato».">
          <BarList data={s.visitsByProvince} unit="Visitantes" />
        </Panel>
        <Panel title="Clientas por provincia" hint="Todas las cuentas de clientas.">
          <BarList data={s.clientsByProvince} unit="Clientas" />
        </Panel>
        <Panel title="Negocios por provincia">
          <BarList data={s.businessesByProvince} unit="Negocios" />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Quién entra" hint={`Visitantes únicos, últimos ${range} días.`}>
          <BarList data={s.visitsByRole} unit="Visitantes" />
        </Panel>
        <Panel title="Desde qué dispositivo">
          <BarList data={s.visitsByDevice} unit="Visitantes" />
        </Panel>
        <Panel title="Negocios por rubro">
          <BarList data={s.businessesByCategory} unit="Negocios" />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Páginas más vistas">
          <BarList data={s.topPaths} unit="Vistas" />
        </Panel>
        <Panel title="De dónde llegan" hint="Sitio desde el que entraron (Instagram, Google, WhatsApp…).">
          <BarList data={s.referrers} unit="Visitantes" empty="Todavía nadie llegó desde otro sitio." />
        </Panel>
      </div>

      <p className="text-xs text-stone-400">
        Las visitas se cuentan sin datos personales: cada navegador es un código al azar. En desarrollo no se registran visitas; solo en el servidor
        publicado.
      </p>
    </div>
  );
}
