import Link from "next/link";
import { getUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { Brand } from "@/components/brand";
import { ButtonLink } from "@/components/ui";
import { SupportLinks } from "@/components/support";
import { getSettings } from "@/lib/settings";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [user, { support }] = await Promise.all([getUser(), getSettings()]);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-200/60 bg-cream/80 pt-safe backdrop-blur-lg">
        <div className="flex h-16 w-full items-center justify-between px-3 sm:px-4">
          <Brand />
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link href="/negocios" className="hidden rounded-xl px-3 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 sm:block">
              Negocios adheridos
            </Link>
            {user ? (
              <ButtonLink href="/inicio" size="sm">
                Mi cuenta
              </ButtonLink>
            ) : (
              <>
                <Link href="/ingresar" className="rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:text-stone-900">
                  Ingresar
                </Link>
                <ButtonLink href="/registro/negocio" size="sm" className="hidden sm:inline-flex">
                  Probar gratis
                </ButtonLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Brand />
            <p className="mt-2">Tarjetas de fidelización digitales para negocios de belleza y servicios.</p>
            <SupportLinks support={support} className="mt-3" linkClassName="hover:text-stone-900" />
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/negocios" className="hover:text-stone-900">Negocios</Link>
            <Link href="/registro/negocio" className="hover:text-stone-900">Registrar mi negocio</Link>
            <Link href="/terminos" className="hover:text-stone-900">Términos</Link>
            <Link href="/privacidad" className="hover:text-stone-900">Privacidad</Link>
          </nav>
        </div>
        <p className="pb-8 text-center text-xs text-stone-400">© {new Date().getFullYear()} {APP_NAME}</p>
      </footer>
    </div>
  );
}
