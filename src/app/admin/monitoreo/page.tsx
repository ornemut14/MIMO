import type { Metadata } from "next";
import type { ReactNode } from "react";
import { refresh } from "next/cache";
import { and, count, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import { db } from "@/db";
import { errorLogs, payments, pushSubscriptions, subscriptions } from "@/db/schema";
import { requireSuperadmin } from "@/lib/auth";
import { APP_URL } from "@/lib/config";
import { mercadoPagoEnabled } from "@/lib/mercadopago";
import { pushEnabled } from "@/lib/push";
import { getSetting } from "@/lib/settings";
import { dayList } from "@/lib/stats";
import { daysAgo, fmtDateTime } from "@/lib/utils";
import { TimeChart } from "@/components/charts";
import { Badge, Card, PageHeader, Stat } from "@/components/ui";
import { SubmitButton } from "@/components/form";

export const metadata: Metadata = { title: "Monitoreo" };

async function clearOldErrorsAction() {
  "use server";
  await requireSuperadmin();
  await db.delete(errorLogs).where(lt(errorLogs.createdAt, daysAgo(30)));
  refresh();
}

type Level = "ok" | "warn" | "bad";
const ICON: Record<Level, ReactNode> = {
  ok: <CheckCircle2 className="size-5 text-emerald-600" />,
  warn: <CircleAlert className="size-5 text-amber-600" />,
  bad: <XCircle className="size-5 text-red-600" />,
};
const WORD: Record<Level, string> = { ok: "Bien", warn: "Revisar", bad: "Falla" };

function Check({ level, title, detail }: { level: Level; title: string; detail: string }) {
  return (
    <li className="flex items-start gap-3 py-3">
      {ICON[level]}
      <span className="flex-1">
        <b className="block text-sm">{title}</b>
        <span className="text-sm text-stone-500">{detail}</span>
      </span>
      <Badge tone={level === "ok" ? "ok" : level === "warn" ? "warn" : "bad"}>{WORD[level]}</Badge>
    </li>
  );
}

/** Tiempo de respuesta de la base, en milisegundos. */
async function pingDb() {
  const t0 = performance.now();
  await db.execute(sql`SELECT 1`);
  return Math.round(performance.now() - t0);
}

function minutesSince(iso: string) {
  return iso ? (Date.now() - new Date(iso).getTime()) / 60_000 : null;
}

function ago(iso: string) {
  const since = minutesSince(iso);
  if (since === null) return null;
  const min = Math.round(since);
  return min < 60 ? `hace ${min} min` : min < 1440 ? `hace ${Math.round(min / 60)} h` : `hace ${Math.round(min / 1440)} días`;
}

export default async function MonitorPage({ searchParams }: PageProps<"/admin/monitoreo">) {
  await requireSuperadmin();
  const { origen } = await searchParams;
  const source = typeof origen === "string" && origen ? origen : null;

  const dbMs = await pingDb();

  const days = dayList(14);
  const [[last24], [last7], perDay, sources, recent, [devices], [pastDue], [rejected], lastRun] = await Promise.all([
    db.select({ n: count() }).from(errorLogs).where(gte(errorLogs.createdAt, daysAgo(1))),
    db.select({ n: count() }).from(errorLogs).where(gte(errorLogs.createdAt, daysAgo(7))),
    db
      .select({ day: sql<string>`DATE_FORMAT(CONVERT_TZ(${errorLogs.createdAt}, '+00:00', '-03:00'), '%Y-%m-%d')`, n: count() })
      .from(errorLogs)
      .where(gte(errorLogs.createdAt, daysAgo(14)))
      .groupBy(sql`1`),
    db.select({ source: errorLogs.source, n: count() }).from(errorLogs).where(gte(errorLogs.createdAt, daysAgo(7))).groupBy(errorLogs.source).orderBy(desc(count())),
    db
      .select()
      .from(errorLogs)
      .where(source ? eq(errorLogs.source, source) : undefined)
      .orderBy(desc(errorLogs.createdAt))
      .limit(50),
    db.select({ n: count() }).from(pushSubscriptions),
    db.select({ n: count() }).from(subscriptions).where(inArray(subscriptions.status, ["past_due", "suspended"])),
    db.select({ n: count() }).from(payments).where(and(eq(payments.status, "rejected"), gte(payments.createdAt, daysAgo(30)))),
    getSetting("reminders_last_run"),
  ]);
  const errorsByDay = days.map((d) => perDay.find((p) => p.day === d)?.n ?? 0);

  const mem = process.memoryUsage();
  const mb = (b: number) => `${Math.round(b / 1024 / 1024)} MB`;
  const uptimeH = process.uptime() / 3600;
  const smtpHost = process.env.SMTP_HOST ?? "";
  const smtpLocal = !smtpHost || ["127.0.0.1", "localhost"].includes(smtpHost);
  const runAgoMin = minutesSince(lastRun);

  return (
    <div className="space-y-6">
      <PageHeader title="Monitoreo" subtitle="Salud del sistema y errores del servidor." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Errores últimas 24 h" value={last24.n} />
        <Stat label="Errores últimos 7 días" value={last7.n} />
        <Stat label="Respuesta de la base" value={`${dbMs} ms`} hint={dbMs < 50 ? "Rápida" : dbMs < 300 ? "Normal" : "Lenta"} />
        <Stat label="Servidor encendido hace" value={uptimeH < 1 ? `${Math.max(1, Math.round(uptimeH * 60))} min` : uptimeH < 48 ? `${uptimeH.toFixed(1)} h` : `${Math.floor(uptimeH / 24)} días`} hint={`Memoria ${mb(mem.rss)}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Estado de los servicios</h2>
          <ul className="mt-2 divide-y divide-stone-100">
            <Check level={dbMs < 300 ? "ok" : "warn"} title="Base de datos" detail={`Responde en ${dbMs} ms.`} />
            <Check
              level={APP_URL.startsWith("https://") ? "ok" : "warn"}
              title="Dirección pública (HTTPS)"
              detail={APP_URL.startsWith("https://") ? APP_URL : `${APP_URL} — sin HTTPS no funcionan la cámara ni la app instalable.`}
            />
            <Check
              level={mercadoPagoEnabled() ? "ok" : "warn"}
              title="Mercado Pago (débito automático)"
              detail={mercadoPagoEnabled() ? "Configurado." : "Sin credenciales: los pagos se registran a mano."}
            />
            <Check
              level={smtpLocal ? "warn" : "ok"}
              title="Correo saliente"
              detail={smtpLocal ? "Usa el correo local de prueba (Mailpit): los mails no llegan a nadie." : `Servidor ${smtpHost}.`}
            />
            <Check
              level={!pushEnabled() ? "warn" : runAgoMin === null || runAgoMin > 120 ? "warn" : "ok"}
              title="Avisos push y recordatorios"
              detail={
                !pushEnabled()
                  ? "Faltan las claves VAPID."
                  : `${devices.n} dispositivos con avisos. Recordatorios: ${lastRun ? `última corrida ${ago(lastRun)}` : "todavía no corrieron"}.`
              }
            />
            <Check
              level={pastDue.n ? "warn" : "ok"}
              title="Cobros"
              detail={`${pastDue.n} negocios con pago rechazado o suspendidos · ${rejected.n} pagos rechazados en 30 días.`}
            />
          </ul>
          <p className="mt-3 text-xs text-stone-400">
            Node {process.version} · memoria en uso {mb(mem.heapUsed)} de {mb(mem.heapTotal)}
          </p>
        </Card>

        <Card>
          <h2 className="font-semibold">Errores por día</h2>
          <p className="mt-0.5 text-xs text-stone-500">Últimos 14 días.</p>
          <div className="mt-4">
            <TimeChart days={days} series={[{ name: "Errores", values: errorsByDay }]} height={200} />
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Últimos errores</h2>
            <p className="mt-0.5 text-xs text-stone-500">Tocá uno para ver el detalle técnico.</p>
          </div>
          <form action={clearOldErrorsAction}>
            <SubmitButton variant="secondary" size="sm" pendingText="Borrando…">
              Borrar los de más de 30 días
            </SubmitButton>
          </form>
        </div>
        {sources.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <a href="/admin/monitoreo" className={`rounded-full px-3 py-1 ring-1 ${!source ? "bg-brand-900 text-cream ring-brand-900" : "ring-stone-200 hover:bg-stone-50"}`}>
              Todos
            </a>
            {sources.map((s) => (
              <a
                key={s.source}
                href={`/admin/monitoreo?origen=${encodeURIComponent(s.source)}`}
                className={`rounded-full px-3 py-1 ring-1 ${source === s.source ? "bg-brand-900 text-cream ring-brand-900" : "ring-stone-200 hover:bg-stone-50"}`}
              >
                {s.source} · {s.n}
              </a>
            ))}
          </div>
        )}
        {recent.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500">Sin errores registrados. 🎉</p>
        ) : (
          <ul className="mt-4 divide-y divide-stone-100">
            {recent.map((e) => (
              <li key={e.id}>
                <details className="group py-3">
                  <summary className="flex cursor-pointer list-none items-start gap-3">
                    <Badge tone="muted">{e.source}</Badge>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{e.message}</span>
                      <span className="text-xs text-stone-500">
                        {fmtDateTime(e.createdAt)}
                        {e.path && ` · ${e.method ? `${e.method} ` : ""}${e.path}`}
                      </span>
                    </span>
                  </summary>
                  <pre className="mt-3 max-h-72 overflow-auto rounded-xl bg-stone-950 p-3 text-xs leading-relaxed text-stone-200">
                    {e.stack ?? e.message}
                    {e.digest && `\n\ndigest: ${e.digest}`}
                  </pre>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
