import { Brand } from "@/components/brand";
import { StampCard } from "@/components/stamp-card";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <main className="flex flex-col px-5 pt-safe pb-safe sm:px-10">
        <div className="py-6">
          <Brand />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">{children}</div>
      </main>
      <aside className="relative hidden overflow-hidden grain bg-gradient-to-br from-brand-800 via-brand-900 to-stone-950 lg:flex lg:items-center lg:justify-center">
        <div className="absolute -left-24 top-10 size-96 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="absolute -bottom-24 right-0 size-96 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative w-[380px] space-y-5">
          <StampCard
            programName="Club de belleza"
            businessName="Beauty Studio"
            bgColor="#f3e9dc"
            fgColor="#3b2a1a"
            accentColor="#a47148"
            icon="heart"
            total={8}
            stamps={5}
            milestones={[
              { stampsRequired: 4, title: "20% de descuento" },
              { stampsRequired: 8, title: "Servicio gratis" },
            ]}
            className="rotate-[-4deg]"
          />
          <StampCard
            programName="Cortes"
            businessName="Barber Club"
            bgColor="#2a1e18"
            fgColor="#f2e8dc"
            accentColor="#c9a27e"
            icon="scissors"
            total={10}
            stamps={7}
            milestones={[{ stampsRequired: 10, title: "Corte gratis" }]}
            className="translate-x-10 rotate-[3deg]"
          />
          <p className="pt-6 text-center font-display text-3xl text-cream">Todas tus tarjetas, en un solo lugar.</p>
        </div>
      </aside>
    </div>
  );
}
