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
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-800 via-brand-900 to-[#150b33] lg:flex lg:items-center lg:justify-center">
        <div className="absolute -left-24 top-10 size-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-24 right-0 size-96 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative w-[380px] space-y-5">
          <StampCard
            programName="Club de belleza"
            businessName="Beauty Studio"
            bgColor="#fdf2f4"
            fgColor="#4a1d2c"
            accentColor="#c2547a"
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
            bgColor="#111111"
            fgColor="#f5f5f4"
            accentColor="#d9a74a"
            icon="scissors"
            total={10}
            stamps={7}
            milestones={[{ stampsRequired: 10, title: "Corte gratis" }]}
            className="translate-x-10 rotate-[3deg]"
          />
          <p className="pt-6 text-center font-display text-3xl text-white">Todas tus tarjetas, en un solo lugar.</p>
        </div>
      </aside>
    </div>
  );
}
