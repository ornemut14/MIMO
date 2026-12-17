import { describe, expect, it } from "vitest";
import { firstChargeDate, periodEndAfterPayment, showsAsFeatured, subscriptionAccess } from "./subscription";
import { featuredOrder } from "./plans";

const now = new Date("2026-12-16T12:00:00Z");
const days = (n: number) => new Date(now.getTime() + n * 86_400_000);

describe("primer cobro al cargar la tarjeta", () => {
  it("durante la prueba, se cobra recién cuando termina", () => {
    expect(firstChargeDate({ status: "trialing", trialEndsAt: days(10), currentPeriodEnd: null }, now)).toEqual(days(10));
  });
  it("con la prueba vencida, se cobra en el momento", () => {
    expect(firstChargeDate({ status: "trialing", trialEndsAt: days(-1), currentPeriodEnd: null }, now)).toBeNull();
  });
  it("si canceló y todavía tiene un mes pagado, al reactivar se cobra cuando ese mes termina", () => {
    expect(firstChargeDate({ status: "canceled", trialEndsAt: days(-40), currentPeriodEnd: days(12) }, now)).toEqual(days(12));
  });
});

describe("período pagado después de un cobro", () => {
  it("el primer cobro sin prueba da exactamente un mes", () => {
    expect(periodEndAfterPayment(now, now)).toEqual(new Date("2027-01-16T12:00:00Z"));
  });
  it("al fin de la prueba suma un mes desde ese día", () => {
    expect(periodEndAfterPayment(days(1), now)).toEqual(new Date("2027-01-17T12:00:00Z"));
  });
  it("si se cobra tarde, el mes cuenta desde el cobro", () => {
    expect(periodEndAfterPayment(days(-5), now)).toEqual(new Date("2027-01-16T12:00:00Z"));
  });
});

describe("acceso al panel", () => {
  it("cancelada con mes pagado: sigue andando hasta el vencimiento", () => {
    const a = subscriptionAccess({ status: "canceled", trialEndsAt: null, currentPeriodEnd: days(5) }, now);
    expect(a.active).toBe(true);
    expect(a.label).toMatch(/Cancelada · activa hasta/);
  });
  it("cancelada y vencida: se pausa", () => {
    expect(subscriptionAccess({ status: "canceled", trialEndsAt: null, currentPeriodEnd: days(-1) }, now).active).toBe(false);
  });
  it("pago rechazado: unos días de margen y después se pausa", () => {
    expect(subscriptionAccess({ status: "past_due", trialEndsAt: null, currentPeriodEnd: days(-1) }, now).active).toBe(true);
    expect(subscriptionAccess({ status: "past_due", trialEndsAt: null, currentPeriodEnd: days(-5) }, now).active).toBe(false);
  });
});

describe("destacados", () => {
  const base = { trialEndsAt: null, currentPeriodEnd: days(10) };
  it("aparece si tiene plan Destacado y el pago al día", () => {
    expect(showsAsFeatured({ ...base, status: "active", plan: "featured" }, now)).toBe(true);
  });
  it("no aparece con plan Común", () => {
    expect(showsAsFeatured({ ...base, status: "active", plan: "basic" }, now)).toBe(false);
  });
  it("en la prueba sin tarjeta no aparece", () => {
    expect(showsAsFeatured({ status: "trialing", trialEndsAt: days(5), currentPeriodEnd: null, plan: "featured" }, now)).toBe(false);
  });
  it("si canceló, aparece hasta el fin del mes pagado", () => {
    expect(showsAsFeatured({ ...base, status: "canceled", plan: "featured" }, now)).toBe(true);
    expect(showsAsFeatured({ status: "canceled", trialEndsAt: null, currentPeriodEnd: days(-1), plan: "featured" }, now)).toBe(false);
  });
  it("el orden rota seguido (cada 6 horas) y es estable dentro de la misma franja", () => {
    const list = Array.from({ length: 8 }, (_, i) => ({ id: i + 1 }));
    expect(featuredOrder(list, 10)).toEqual(featuredOrder(list, 10));
    expect(featuredOrder(list, 10).map((x) => x.id)).not.toEqual(featuredOrder(list, 11).map((x) => x.id));
    expect(featuredOrder(list, 10)).toHaveLength(8);
  });
});
