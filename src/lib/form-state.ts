import type { z } from "zod";

/** Lo que devuelven las Server Actions de formularios. */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
  data?: Record<string, unknown>;
};

export function fail(message: string, errors?: Record<string, string[]>): FormState {
  return { ok: false, message, errors };
}

/** Errores de Zod por campo, listos para <FieldError/>. */
export function zodErrors(error: z.ZodError): FormState {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (errors[key] ??= []).push(issue.message);
  }
  return { ok: false, message: "Revisá los datos marcados.", errors };
}

/** FormData → objeto plano (los campos repetidos quedan como array). */
export function formToObject(data: FormData) {
  const out: Record<string, FormDataEntryValue | FormDataEntryValue[]> = {};
  for (const [k, v] of data.entries()) {
    if (k.startsWith("$ACTION")) continue;
    if (k in out) out[k] = ([] as FormDataEntryValue[]).concat(out[k], v);
    else out[k] = v;
  }
  return out;
}
