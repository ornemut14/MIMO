"use client";

import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { resendVerificationAction } from "@/app/(auth)/actions";

export function VerifyBanner({ email }: { email: string }) {
  const [state, action, pending] = useActionState(resendVerificationAction, {});
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1">
        <MailCheck className="size-4 shrink-0" />
        <span className="flex-1">
          {state.message ?? (
            <>
              Confirmá tu email (<b>{email}</b>) con el enlace que te enviamos.
            </>
          )}
        </span>
        {!state.ok && (
          <form action={action}>
            <button disabled={pending} className="font-semibold underline underline-offset-2 disabled:opacity-50">
              {pending ? "Enviando…" : "Reenviar mail"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
