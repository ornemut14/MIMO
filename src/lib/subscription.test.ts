import { describe, expect, it } from "vitest";
import { addMonths, firstChargeDate, paidMonthRunning, periodEndAfterPayment, reservesNextFeatured, showsAsFeatured, subscriptionAccess } from "./subscription";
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

describe("cambio de plan solo al vencer lo pagado", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  const end = new Date("2027-01-30T12:00:00Z");
  const base = { trialEndsAt: null, currentPeriodEnd: end };
  it("con un mes pagado corriendo no se cambia en el acto", () => {
    expect(paidMonthRunning({ ...base, status: "active" }, now)).toBe(true);
    expect(paidMonthRunning({ ...base, status: "canceled" }, now)).toBe(true);
  });
  it("en la prueba o con el mes vencido, sí", () => {
    expect(paidMonthRunning({ status: "trialing", trialEndsAt: end, currentPeriodEnd: null }, now)).toBe(false);
    expect(paidMonthRunning({ ...base, status: "active" }, new Date("2027-02-01T00:00:00Z"))).toBe(false);
    expect(paidMonthRunning({ ...base, status: "past_due" }, now)).toBe(false);
  });
  it("quien eligió Destacado para el mes que viene reserva su lugar", () => {
    expect(reservesNextFeatured({ ...base, status: "active", plan: "basic", nextPlan: "featured" }, now)).toBe(true);
    expect(reservesNextFeatured({ ...base, status: "active", plan: "featured", nextPlan: "featured" }, now)).toBe(false);
    expect(reservesNextFeatured({ ...base, status: "active", plan: "basic", nextPlan: "featured" }, new Date("2027-02-05T00:00:00Z"))).toBe(false);
  });
});

describe("sumar meses", () => {
  it("si el mes siguiente no tiene ese día, usa el último", () => {
    expect(addMonths(new Date("2027-01-30T12:00:00Z"), 1).toISOString()).toBe("2027-02-28T12:00:00.000Z");
    expect(addMonths(new Date("2028-01-31T12:00:00Z"), 1).toISOString()).toBe("2028-02-29T12:00:00.000Z");
  });
  it("los días comunes no cambian", () => {
    expect(addMonths(new Date("2027-03-15T12:00:00Z"), 1).toISOString()).toBe("2027-04-15T12:00:00.000Z");
    expect(addMonths(new Date("2027-11-30T12:00:00Z"), 3).toISOString()).toBe("2028-02-29T12:00:00.000Z");
  });
});
