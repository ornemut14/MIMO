"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { checkEmailAction, loginAction, registerClientAction } from "@/app/(auth)/actions";
import { ActionForm, FieldError, SubmitButton } from "./form";
import { buttonClass } from "./ui";

type Step = { kind: "email" } | { kind: "login"; firstName?: string } | { kind: "register" };

/**
 * Ingreso simple en un solo lugar: primero el email; si ya tiene cuenta pide la contraseña,
 * si es nueva pide nombre y contraseña y listo. Sin elegir entre "ingresar" o "registrarse".
 */
export function ClientAuth({ next, admin = false }: { next: string; admin?: boolean }) {
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    const value = input.current?.value.trim() ?? "";
    setError("");
    start(async () => {
      const r = await checkEmailAction(value);
      if (!r.ok) return setError(r.error);
      if (admin && !r.exists) {
        setStep({ kind: "email" });
        return setError("No encontramos una cuenta de administración con ese email.");
      }
      setEmail(value.toLowerCase());
      setStep(r.exists ? { kind: "login", firstName: r.firstName } : { kind: "register" });
    });
  }

  if (step.kind === "email")
    return (
      <>
        <h1 className="font-display text-4xl">{admin ? "Acceso administrador" : "Entrá a tu cuenta"}</h1>
        <p className="mt-2 mb-8 text-stone-500">
          {admin
            ? "Iniciá sesión con tu cuenta de administración."
            : "Con tu email. Si es tu primera vez, la creamos en un paso."}
        </p>
        <form onSubmit={submitEmail} noValidate>
          <label htmlFor="email" className="label">
            Tu email
          </label>
          <input
            ref={input}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus
            defaultValue={email}
            placeholder="nombre@email.com"
            className="input h-13 text-base"
            required
          />
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={pending} className={buttonClass({ size: "lg" }, "mt-5 w-full")}>
            {pending && <Loader2 className="size-4 animate-spin" />} Continuar
          </button>
        </form>
        {admin ? (
          <p className="mt-8 text-center text-sm text-stone-600">
            <Link href="/ingresar" className="font-semibold text-brand-700 hover:underline">
              Soy cliente: entrar o crear cuenta
            </Link>
          </p>
        ) : (
          <p className="mt-8 text-center text-sm text-stone-600">
            ¿Tenés un negocio?{" "}
            <Link href="/registro/negocio" className="font-semibold text-brand-700 hover:underline">
              Registralo acá
            </Link>
          </p>
        )}
      </>
    );

  const back = (
    <button
      type="button"
      onClick={() => setStep({ kind: "email" })}
      className="mb-6 inline-flex max-w-full items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm text-stone-600 ring-1 ring-stone-200 hover:text-stone-900"
    >
      <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">{email}</span>
    </button>
  );

  if (step.kind === "login")
    return (
      <>
        {back}
        <h1 className="font-display text-4xl">Hola{step.firstName ? `, ${step.firstName}` : ""}</h1>
        <p className="mt-2 mb-8 text-stone-500">Escribí tu contraseña para entrar.</p>
        <ActionForm action={loginAction}>
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="email" value={email} />
          <PasswordField autoComplete="current-password" />
          <div className="mt-2 mb-6 text-right text-sm">
            <Link href="/recuperar" className="text-brand-700 hover:underline">
              ¿Te la olvidaste?
            </Link>
          </div>
          <SubmitButton className="w-full" size="lg" pendingText="Entrando…">
            Entrar
          </SubmitButton>
        </ActionForm>
      </>
    );

  return (
    <>
      {back}
      <h1 className="font-display text-4xl">¡Te damos la bienvenida!</h1>
      <p className="mt-2 mb-8 text-stone-500">Es tu primera vez: solo necesitamos tu nombre y una contraseña.</p>
      <ActionForm action={registerClientAction}>
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="email" value={email} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <label htmlFor="name" className="label">
          Tu nombre
        </label>
        <input id="name" name="name" autoComplete="name" autoFocus placeholder="Como te dicen en el local" className="input h-13 text-base" required />
        <FieldError name="name" />
        <div className="mt-4">
          <PasswordField autoComplete="new-password" hint="Al menos 8 caracteres." />
        </div>
        <FieldError name="email" />
        <SubmitButton className="mt-6 w-full" size="lg" pendingText="Creando tu cuenta…">
          Crear cuenta y entrar
        </SubmitButton>
        <p className="mt-4 text-center text-xs text-stone-500">
          Al continuar aceptás los <Link href="/terminos" className="underline">términos</Link> y la{" "}
          <Link href="/privacidad" className="underline">política de privacidad</Link>.
        </p>
      </ActionForm>
    </>
  );
}

/** Contraseña con botón para mostrarla (evita errores de tipeo en el celular). */
function PasswordField({ autoComplete, hint }: { autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="label">
        Contraseña
      </label>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          autoFocus={autoComplete === "current-password"}
          className="input h-13 pr-12 text-base"
          required
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute inset-y-0 right-1 flex w-11 items-center justify-center text-stone-400 hover:text-stone-700"
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
      <FieldError name="password" />
    </div>
  );
}
