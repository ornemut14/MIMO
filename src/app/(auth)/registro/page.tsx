import type { Metadata } from "next";
import { ClientAuth } from "@/components/client-auth";

export const metadata: Metadata = { title: "Crear cuenta" };

/** Mismo flujo que "Ingresar": con el email se sabe si hay que crear la cuenta o no. */
export default async function RegisterPage({ searchParams }: PageProps<"/registro">) {
  const { next } = await searchParams;
  return <ClientAuth next={typeof next === "string" ? next : ""} />;
}
