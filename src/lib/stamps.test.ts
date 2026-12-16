import { describe, expect, it } from "vitest";
import { applyToCard, planStamps, validateMilestones } from "./stamps";

const m = [
  { id: 1, stampsRequired: 4 },
  { id: 2, stampsRequired: 8 },
];

describe("applyToCard", () => {
  it("suma un sello sin desbloquear nada", () => {
    expect(applyToCard(0, 8, 1, m)).toEqual({ stamps: 1, added: 1, unlocked: [], completed: false, overflow: 0 });
  });

  it("desbloquea el premio intermedio al llegar justo", () => {
    expect(applyToCard(3, 8, 1, m).unlocked).toEqual([1]);
  });

  it("desbloquea el intermedio aunque lo pase de largo (2 sellos de 3 a 5)", () => {
    const r = applyToCard(3, 8, 2, m);
    expect(r.stamps).toBe(5);
    expect(r.unlocked).toEqual([1]);
  });

  it("no vuelve a desbloquear un premio ya pasado", () => {
    expect(applyToCard(4, 8, 1, m).unlocked).toEqual([]);
  });

  it("completa la tarjeta y desbloquea el final", () => {
    const r = applyToCard(7, 8, 1, m);
    expect(r).toMatchObject({ stamps: 8, completed: true, overflow: 0, unlocked: [2] });
  });

  it("guarda lo que sobra para la tarjeta siguiente", () => {
    const r = applyToCard(7, 8, 2, m);
    expect(r).toMatchObject({ stamps: 8, added: 1, completed: true, overflow: 1 });
  });

  it("rechaza cantidades inválidas", () => {
    expect(() => applyToCard(0, 8, 0, m)).toThrow();
    expect(() => applyToCard(0, 8, 1.5, m)).toThrow();
  });
});

describe("planStamps", () => {
  it("reparte una carga grande en varios ciclos", () => {
    const cycles = planStamps(6, 8, 12, m);
    expect(cycles.map((c) => c.stamps)).toEqual([8, 8, 2]);
    expect(cycles.map((c) => c.unlocked)).toEqual([[2], [1, 2], []]);
    expect(cycles.at(-1)!.completed).toBe(false);
  });

  it("una carga normal es un solo ciclo", () => {
    expect(planStamps(0, 10, 2, m)).toHaveLength(1);
  });
});

describe("validateMilestones", () => {
  it("acepta premios intermedios y final", () => {
    expect(validateMilestones(10, [3, 6, 10])).toBeNull();
  });
  it("acepta solo un premio intermedio", () => {
    expect(validateMilestones(8, [4])).toBeNull();
  });
  it("rechaza premios fuera de la tarjeta o repetidos", () => {
    expect(validateMilestones(8, [9])).not.toBeNull();
    expect(validateMilestones(8, [4, 4])).not.toBeNull();
    expect(validateMilestones(8, [])).not.toBeNull();
  });
});
