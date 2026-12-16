import { WifiOff } from "lucide-react";

export const metadata = { title: "Sin conexión" };

export default function Offline() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <WifiOff className="size-12 text-stone-400" />
      <h1 className="mt-5 font-display text-4xl">Sin conexión</h1>
      <p className="mt-2 max-w-xs text-stone-600">Revisá tu internet. Tus tarjetas y sellos se ven apenas vuelva la conexión.</p>
    </div>
  );
}
