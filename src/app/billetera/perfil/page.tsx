import Link from "next/link";
import type { Metadata } from "next";
import { LogOut, Store } from "lucide-react";
import { currentSessionId, getMembership, requireUser } from "@/lib/auth";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { DeviceList } from "@/components/device-list";
import { formatQrCode } from "@/lib/utils";
import { getSettings, trialLabel } from "@/lib/settings";
import { SupportCard } from "@/components/support";
import { PROVINCES } from "@/lib/provinces";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { Badge, Card } from "@/components/ui";
import { InstallButton } from "@/components/pwa";
import { DeleteAccount } from "@/components/delete-account";
import { PushToggle } from "@/components/push-toggle";
import { vapidPublicKey } from "@/lib/push";
import { logoutAction } from "@/app/(auth)/actions";
import { changePasswordAction, closeOtherSessionsAction, updateProfileAction } from "../actions";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function ProfilePage() {
  const user = await requireUser();
  const [membership, { trialDays, support }, devices, current] = await Promise.all([
    getMembership(user.id),
    getSettings(),
    db
      .select({ id: sessions.id, userAgent: sessions.userAgent, lastSeenAt: sessions.lastSeenAt, createdAt: sessions.createdAt })
      .from(sessions)
      .where(eq(sessions.userId, user.id))
      .orderBy(desc(sessions.lastSeenAt))
      .limit(30),
    currentSessionId(),
  ]);
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="font-display text-4xl">Mi perfil</h1>

      <Card>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-stone-500">Email</p>
            <p className="font-medium">{user.email}</p>
          </div>
          {user.emailVerified ? <Badge tone="ok">Confirmado</Badge> : <Badge tone="warn">Sin confirmar</Badge>}
        </div>
        <div className="mb-5">
          <p className="text-sm text-stone-500">Código de tu QR</p>
          <p className="font-mono text-lg tracking-widest text-brand-700">{formatQrCode(user.qrCode)}</p>
        </div>
        <ActionForm action={updateProfileAction}>
          <Field label="Nombre y apellido" name="name">
            <input id="name" name="name" defaultValue={user.name} className="input" required />
          </Field>
          <Field label="Celular" name="phone">
            <input id="phone" name="phone" type="tel" defaultValue={user.phone ?? ""} className="input" />
          </Field>
          <Field label="Provincia" name="province" hint="Te mostramos los negocios de tu provincia en Explorar.">
            <select id="province" name="province" defaultValue={user.province ?? ""} className="input">
              <option value="">Sin definir</option>
              {PROVINCES.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <SubmitButton pendingText="Guardando…">Guardar</SubmitButton>
        </ActionForm>
      </Card>

      <Card>
        <h2 className="font-semibold">Avisos en el celular</h2>
        <p className="mt-1 mb-4 text-sm text-stone-500">Te avisamos cuando sumás sellos, cuando ganás un premio y cuando tu negocio te recuerda volver.</p>
        <PushToggle publicKey={vapidPublicKey()} />
      </Card>

      <Card>
        <h2 className="mb-4 font-semibold">Cambiar contraseña</h2>
        <ActionForm action={changePasswordAction} resetOnSuccess>
          <Field label="Contraseña actual" name="current">
            <input id="current" name="current" type="password" autoComplete="current-password" className="input" />
          </Field>
          <Field label="Contraseña nueva" name="password" hint="Mínimo 8 caracteres.">
            <input id="password" name="password" type="password" autoComplete="new-password" className="input" />
          </Field>
          <SubmitButton variant="secondary" pendingText="Guardando…">
            Cambiar contraseña
          </SubmitButton>
        </ActionForm>
      </Card>

      {/* Solo para negocios: el equipo comparte la cuenta en varios celulares. */}
      {membership && (
        <DeviceList
          devices={devices.map((d) => ({ ...d, current: d.id === current })).sort((a, b) => Number(b.current) - Number(a.current))}
          closeOthers={closeOtherSessionsAction}
          shared
        />
      )}

      <InstallButton />

      {!membership && !user.isSuperadmin && (
        <Link href="/registro/negocio" className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200 hover:bg-stone-50">
          <Store className="size-5 text-brand-600" />
          <span className="flex-1 text-sm">
            <b className="block">¿Tenés un negocio?</b>
            Creá tu tarjeta de fidelización con {trialLabel(trialDays)} gratis.
          </span>
        </Link>
      )}

      <SupportCard support={support} />

      <form action={logoutAction}>
        <button className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-red-600 hover:bg-red-50">
          <LogOut className="size-4" /> Cerrar sesión
        </button>
      </form>

      {!user.isSuperadmin && <DeleteAccount businessName={membership?.business.name} />}
    </div>
  );
}
