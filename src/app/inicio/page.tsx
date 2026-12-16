import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";

/** Punto de entrada de la app instalada: cada uno va a su panel. */
export default async function Inicio() {
  const user = await getUser();
  if (!user) redirect("/ingresar");
  redirect(await homeFor(user.id, user.isSuperadmin));
}
