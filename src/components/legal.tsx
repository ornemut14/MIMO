import type { ReactNode } from "react";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-12 text-stone-700 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-stone-900 [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-3">
      <h1 className="font-display text-5xl text-stone-900">{title}</h1>
      <p className="mt-2 text-sm text-stone-500">Última actualización: {updated}</p>
      {children}
    </article>
  );
}
