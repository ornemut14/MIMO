import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { CheckCircle2, XCircle } from "lucide-react";
import { db } from "@/db";
import { users } from "@/db/schema";
import { consumeAuthToken, getUser } from "@/lib/auth";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Confirmar email" };

export default async function VerifyPage({ params }: PageProps<"/verificar/[token]">) {
  const { token } = await params;
  const userId = await consumeAuthToken(token, "verify_email");
  if (userId) await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
  const user = await getUser();

  return (
    <div className="text-center">
      {userId ? (
        <>
          <CheckCircle2 className="mx-auto size-14 text-emerald-600" />
          <h1 className="mt-4 font-display text-4xl">¡Email confirmado!</h1>
          <p className="mt-2 text-stone-500">Gracias. Tu cuenta quedó protegida.</p>
        </>
      ) : (
        <>
          <XCircle className="mx-auto size-14 text-red-500" />
          <h1 className="mt-4 font-display text-4xl">El enlace no sirve</h1>
          <p className="mt-2 text-stone-500">Venció o ya se usó. Podés pedir otro desde tu perfil.</p>
        </>
      )}
      <ButtonLink href={user ? "/inicio" : "/ingresar"} size="lg" className="mt-8">
        {user ? "Ir a mi cuenta" : "Ingresar"}
      </ButtonLink>
    </div>
  );
}
