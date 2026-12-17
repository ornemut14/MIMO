import type { Metadata } from "next";
import { ClientAuth } from "@/components/client-auth";

export const metadata: Metadata = { title: "Ingresar" };

/** Ingreso y alta en un solo flujo: primero el email, después lo que haga falta. */
export default async function LoginPage({ searchParams }: PageProps<"/ingresar">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : "";
  return <ClientAuth next={nextPath} admin={nextPath.startsWith("/admin")} />;
}
