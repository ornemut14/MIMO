import Link from "next/link";
import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { ChevronRight, CreditCard, Smartphone } from "lucide-react";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireBusiness } from "@/lib/auth";
import { businessUrl } from "@/lib/config";
import { qrPng, qrSvg } from "@/lib/qr";
import { logoUrl } from "@/lib/views";
import { QrDownloadLinks } from "@/components/qr-download";
import { PROVINCES } from "@/lib/provinces";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { CopyButton, ShareButton } from "@/components/copy-button";
import { Badge, Card, PageHeader } from "@/components/ui";
import { updateBusinessAction } from "../actions";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const { business, role, access } = await requireBusiness();
  const isOwner = role === "owner";
  const url = businessUrl(business.slug);
  const [cats, svg, png] = await Promise.all([db.select().from(categories).orderBy(asc(categories.sort)), qrSvg(url), qrPng(url)]);
  const logo = logoUrl(business.logoPath);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Ajustes" />

      <Link href="/negocio/suscripcion" className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200 hover:bg-stone-50">
        <CreditCard className="size-5 text-brand-600" />
        <span className="flex-1 font-medium">Suscripción</span>
        <Badge tone={access.tone}>{access.label}</Badge>
        <ChevronRight className="size-4 text-stone-400" />
      </Link>

      <Card id="compartir" className="scroll-mt-24">
        <h2 className="font-display text-2xl">Compartí tu tarjeta</h2>
        <p className="mt-1 text-sm text-stone-500">
          Pegá este link en tu Instagram o WhatsApp, o imprimí el QR para el mostrador: tus clientes se suman solos.
        </p>
        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="qr size-40 shrink-0 rounded-2xl bg-white p-2 ring-1 ring-stone-200" dangerouslySetInnerHTML={{ __html: svg }} />
          <div className="min-w-0 space-y-3">
            <p className="truncate rounded-xl bg-stone-100 px-3 py-2 font-mono text-sm">{url}</p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={url} />
              <ShareButton url={url} title={`Sumate a la tarjeta de ${business.name}`} />
              <QrDownloadLinks svg={svg} png={png} filename={`qr-${business.slug}`} />
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-2xl">Datos del negocio</h2>
        {!isOwner && <p className="mb-4 text-sm text-stone-500">Solo el dueño puede cambiar estos datos.</p>}
        <ActionForm action={updateBusinessAction}>
          <fieldset disabled={!isOwner}>
            <div className="mb-5 flex items-center gap-4">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt="Logo" className="size-20 rounded-2xl object-cover ring-1 ring-stone-200" />
              ) : (
                <span className="flex size-20 items-center justify-center rounded-2xl font-display text-3xl text-white" style={{ background: business.primaryColor }}>
                  {business.name.slice(0, 1)}
                </span>
              )}
              <div className="flex-1">
                <Field label="Logo" name="logo" hint="PNG, JPG o WEBP, hasta 2 MB. Ideal: cuadrado.">
                  <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-700" />
                </Field>
                {logo && (
                  <label className="-mt-2 flex items-center gap-2 text-sm text-stone-600">
                    <input type="checkbox" name="removeLogo" value="1" className="accent-brand-600" /> Quitar logo
                  </label>
                )}
              </div>
            </div>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Nombre" name="name">
                <input id="name" name="name" defaultValue={business.name} className="input" required />
              </Field>
              <Field label="Rubro" name="categoryId">
                <select id="categoryId" name="categoryId" defaultValue={business.categoryId ?? ""} className="input">
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Provincia" name="province">
                <select id="province" name="province" defaultValue={business.province ?? ""} className="input" required>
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
              <Field label="Dirección" name="address">
                <input id="address" name="address" defaultValue={business.address ?? ""} className="input" placeholder="Opcional" />
              </Field>
              <Field label="Teléfono / WhatsApp" name="phone">
                <input id="phone" name="phone" defaultValue={business.phone ?? ""} className="input" placeholder="Opcional" />
              </Field>
              <Field label="Instagram" name="instagram">
                <input id="instagram" name="instagram" defaultValue={business.instagram ?? ""} className="input" placeholder="@tunegocio" />
              </Field>
              <Field label="Color de tu marca" name="primaryColor">
                <input id="primaryColor" name="primaryColor" type="color" defaultValue={business.primaryColor} className="h-11 w-full cursor-pointer rounded-xl border border-stone-300 bg-white px-2" />
              </Field>
            </div>
            <Field label="Descripción" name="description">
              <textarea id="description" name="description" rows={3} defaultValue={business.description ?? ""} className="input" placeholder="Contale a tus clientes qué hacés" />
            </Field>
            <label className="mb-5 flex items-center gap-3 text-[15px]">
              <input type="checkbox" name="isPublic" defaultChecked={business.isPublic} className="size-5 accent-brand-600" />
              Aparecer en “Explorar negocios” de la app
            </label>
            {isOwner && <SubmitButton pendingText="Guardando…">Guardar cambios</SubmitButton>}
          </fieldset>
        </ActionForm>
      </Card>

      <Link href="/billetera/perfil" className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200 hover:bg-stone-50">
        <Smartphone className="size-5 text-brand-600" />
        <span className="flex-1 text-sm">
          <b className="block">¿Trabajás con un equipo?</b>
          Iniciá sesión con esta misma cuenta en el celular de cada persona: todos pueden escanear y cargar sellos a la vez. Ves y cerrás los dispositivos desde Mi perfil.
        </span>
        <ChevronRight className="size-5 text-stone-400" />
      </Link>

      <p className="text-center text-sm text-stone-500">
        ¿Querés dar de baja el negocio?{" "}
        <Link href="/billetera/perfil" className="underline hover:text-red-700">
          Borrá tu cuenta desde Mi perfil
        </Link>
        : se cancela el débito y se borran todos los datos.
      </p>
    </div>
  );
}
