"use client";

import { createContext, useActionState, useContext, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { buttonClass, type ButtonStyle } from "./ui";
import type { FormState } from "@/lib/form-state";
import { cn } from "@/lib/utils";

const Ctx = createContext<FormState>({});

/**
 * Formulario conectado a una Server Action. Muestra errores generales y por campo
 * (con <FieldError name="..."/>) y un mensaje de éxito.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  onSuccess,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (s: FormState) => void;
}) {
  const [state, formAction] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <Ctx.Provider value={state}>
      <form ref={ref} action={formAction} className={className} noValidate>
        {state.message && (
          <div
            role="status"
            className={cn(
              "mb-4 rounded-xl px-4 py-3 text-sm ring-1",
              state.ok ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-red-50 text-red-700 ring-red-200",
            )}
          >
            {state.message}
          </div>
        )}
        {children}
      </form>
    </Ctx.Provider>
  );
}

export function FieldError({ name }: { name: string }) {
  const err = useContext(Ctx).errors?.[name]?.[0];
  return err ? <p className="mt-1 text-sm text-red-600">{err}</p> : null;
}

export function Field({
  label,
  name,
  hint,
  children,
}: {
  label: string;
  name: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-4">
      <label htmlFor={name} className="label">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

export function SubmitButton({
  children,
  className,
  pendingText,
  disabled,
  ...style
}: ButtonStyle & { children: ReactNode; className?: string; pendingText?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} className={buttonClass(style, className)}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
