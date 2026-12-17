import Link from "next/link";
import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { CheckCircle2 } from "lucide-react";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PROVINCES } from "@/lib/provinces";
import { fmtMoney } from "@/lib/utils";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { registerBusinessAction } from "../../actions";

export const metadata: Metadata = { title: "Registrá tu negocio" };

export default async function RegisterBusinessPage() {
  const [user, cats, { prices, trialDays }] = await Promise.all([
    getUser(),
    db.select().from(categories).orderBy(asc(categories.sort)),
    getSettings(),
  ]);
  return (
    <>
      <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-brand-700">
        {trialDays} días gratis · sin tarjeta de crédito
      </p>
      <h1 className="font-display text-4xl">Registrá tu negocio</h1>
      <p className="mt-2 mb-8 text-stone-500">
        En 1 minuto tenés tu tarjeta de sellos digital. Después, plan Común {fmtMoney(prices.basic)} por mes, o Destacado {fmtMoney(prices.featured)} (solo 5
        cupos por mes) para aparecer arriba de todo en la app.
      </p>
      <ActionForm action={registerBusinessAction}>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <Field label="Nombre del negocio" name="businessName">
          <input id="businessName" name="businessName" placeholder="Ej. Beauty Studio" className="input" required />
        </Field>
        <Field label="Rubro" name="categoryId">
          <select id="categoryId" name="categoryId" className="input" defaultValue="" required>
            <option value="" disabled>
              Elegí uno
            </option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Provincia" name="province">
          <select id="province" name="province" className="input" defaultValue="" required>
            <option value="" disabled>
              Elegí tu provincia
            </option>
            {PROVINCES.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        {user ? (
          <p className="mb-6 rounded-xl bg-stone-100 px-4 py-3 text-sm text-stone-600">
            El negocio queda a nombre de tu cuenta <b>{user.email}</b>.
          </p>
        ) : (
          <>
            <Field label="Tu nombre" name="name">
              <input id="name" name="name" autoComplete="name" className="input" required />
            </Field>
            <Field label="Email" name="email">
              <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className="input" required />
            </Field>
            <Field label="Contraseña" name="password" hint="Mínimo 8 caracteres.">
              <input id="password" name="password" type="password" autoComplete="new-password" className="input" required />
            </Field>
          </>
        )}
        <SubmitButton className="mt-2 w-full" size="lg" pendingText="Creando tu negocio…">
          Empezar prueba gratis
        </SubmitButton>
        <ul className="mt-6 space-y-2 text-sm text-stone-600">
          {["Sin CUIT ni papeles para empezar", "Cancelás cuando quieras", "Tus datos y los de tus clientes, protegidos"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-600" /> {t}
            </li>
          ))}
        </ul>
      </ActionForm>
      {!user && (
        <p className="mt-8 text-center text-sm text-stone-600">
          ¿Ya tenés cuenta?{" "}
          <Link href="/ingresar?next=/registro/negocio" className="font-semibold text-brand-700 hover:underline">
            Ingresá y creá tu negocio
          </Link>
        </p>
      )}
    </>
  );
}
