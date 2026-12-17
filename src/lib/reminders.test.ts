import { describe, expect, it } from "vitest";
import { fillTemplate, findTemplate, MAX_REMINDERS_WITHOUT_VISIT, reminderDue, templatesFor } from "./reminders";

const day = 86_400_000;
const visit = new Date("2027-01-01T12:00:00Z");

describe("mensajes por rubro", () => {
  it("la barbería tiene el del degradé y siempre suma los genéricos", () => {
    const list = templatesFor("barberia");
    expect(list[0].title).toMatch(/degradé/);
    expect(list.some((t) => t.key === "general-extranamos")).toBe(true);
  });
  it("un rubro sin mensajes propios usa los genéricos", () => {
    expect(templatesFor("otros").map((t) => t.key)).toEqual(["general-extranamos", "general-sello"]);
    expect(templatesFor(null).length).toBe(2);
  });
  it("las claves son únicas y se encuentran", () => {
    const keys = ["barberia", "peluqueria", "unas", "spa", null].flatMap((c) => templatesFor(c).map((t) => t.key));
    expect(findTemplate("unas-service")?.days).toBe(21);
    expect(new Set(keys.filter((k) => !k.startsWith("general"))).size).toBe(keys.filter((k) => !k.startsWith("general")).length);
  });
  it("completa nombre (solo el primero) y negocio", () => {
    expect(fillTemplate("{nombre}, te esperamos en {negocio}", { name: "Lucía Pérez", business: "Beauty" })).toBe("Lucía, te esperamos en Beauty");
  });
  it("si no hay nombre no queda una coma suelta", () => {
    expect(fillTemplate("{nombre}, volvé a {negocio}", { name: "", business: "Beauty" })).toBe("volvé a Beauty");
  });
});

describe("cuándo se manda el recordatorio", () => {
  it("no antes de los días elegidos", () => {
    expect(reminderDue({ lastVisit: visit, intervalDays: 30, sentSinceVisit: 0, lastSentAt: null, now: new Date(visit.getTime() + 29 * day) })).toBeNull();
  });
  it("sí al cumplirse", () => {
    expect(reminderDue({ lastVisit: visit, intervalDays: 30, sentSinceVisit: 0, lastSentAt: null, now: new Date(visit.getTime() + 30 * day) })).toBe(1);
  });
  it("el segundo, otro intervalo después del primero", () => {
    const first = new Date(visit.getTime() + 30 * day);
    expect(reminderDue({ lastVisit: visit, intervalDays: 30, sentSinceVisit: 1, lastSentAt: first, now: new Date(visit.getTime() + 45 * day) })).toBeNull();
    expect(reminderDue({ lastVisit: visit, intervalDays: 30, sentSinceVisit: 1, lastSentAt: first, now: new Date(visit.getTime() + 60 * day) })).toBe(2);
  });
  it("deja de insistir si no vuelve", () => {
    expect(
      reminderDue({ lastVisit: visit, intervalDays: 7, sentSinceVisit: MAX_REMINDERS_WITHOUT_VISIT, lastSentAt: visit, now: new Date(visit.getTime() + 400 * day) }),
    ).toBeNull();
  });
  it("un aviso viejo (anterior a la última visita) no cuenta", () => {
    const old = new Date(visit.getTime() - 10 * day);
    expect(reminderDue({ lastVisit: visit, intervalDays: 30, sentSinceVisit: 0, lastSentAt: old, now: new Date(visit.getTime() + 30 * day) })).toBe(1);
  });
});
