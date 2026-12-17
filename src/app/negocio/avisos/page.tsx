import type { Metadata } from "next";
import { and, countDistinct, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { businessCustomers, businessReminders, categories, notificationLog, pushSubscriptions } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { daysAgo } from "@/lib/utils";
import { pushEnabled, vapidPublicKey } from "@/lib/push";
import { INTERVAL_OPTIONS, templatesFor } from "@/lib/reminders";
import { Notice, PageHeader, Stat } from "@/components/ui";
import { ReminderEditor } from "@/components/reminder-editor";
import { PushToggle } from "@/components/push-toggle";

export const metadata: Metadata = { title: "Avisos push" };

export default async function RemindersPage() {
  const { business, role } = await requireBusiness();
  const monthAgo = daysAgo(30);
  const [[cat], [reminder], [reach], [sent]] = await Promise.all([
    business.categoryId ? db.select({ slug: categories.slug, name: categories.name }).from(categories).where(eq(categories.id, business.categoryId)) : [undefined],
    db.select().from(businessReminders).where(eq(businessReminders.businessId, business.id)),
    db
      .select({ total: countDistinct(businessCustomers.userId), withPush: countDistinct(pushSubscriptions.userId) })
      .from(businessCustomers)
      .leftJoin(pushSubscriptions, eq(pushSubscriptions.userId, businessCustomers.userId))
      .where(eq(businessCustomers.businessId, business.id)),
    db
      .select({
        reminders: sql<number>`sum(${notificationLog.kind} = 'reminder')`,
        stamps: sql<number>`sum(${notificationLog.kind} in ('stamps','reward'))`,
      })
      .from(notificationLog)
      .where(and(eq(notificationLog.businessId, business.id), gte(notificationLog.createdAt, monthAgo))),
  ]);
  const templates = templatesFor(cat?.slug);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Avisos push"
        subtitle="Un recordatorio automático que le llega al celular a cada clienta cuando pasan los días que elijas desde su última visita."
      />
      {!pushEnabled() && (
        <Notice tone="warn">Los avisos push todavía no están configurados en el servidor. Podés dejar todo listo: se empiezan a mandar apenas se activen.</Notice>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Clientas con avisos activados" value={`${reach?.withPush ?? 0} de ${reach?.total ?? 0}`} hint="Las que tocaron «Activar avisos» en la app" />
        <Stat label="Recordatorios enviados" value={Number(sent?.reminders ?? 0)} hint="Últimos 30 días" />
        <Stat label="Avisos de sellos y premios" value={Number(sent?.stamps ?? 0)} hint="Se mandan solos al cargar sellos" />
      </div>

      <ReminderEditor
        owner={role === "owner"}
        businessName={business.name}
        categoryName={cat?.name ?? null}
        templates={templates}
        intervals={[...INTERVAL_OPTIONS]}
        current={
          reminder
            ? { enabled: reminder.enabled, templateKey: reminder.templateKey, title: reminder.title, body: reminder.body, intervalDays: reminder.intervalDays }
            : null
        }
      />

      <div className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <p className="font-semibold">Probalo en tu celular</p>
        <p className="mt-1 mb-3 text-sm text-stone-500">Activá los avisos en este dispositivo y tocá «Enviarme una prueba» para ver cómo le llega a tus clientas.</p>
        <PushToggle publicKey={vapidPublicKey()} compact />
      </div>
    </div>
  );
}
