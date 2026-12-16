/**
 * Reglas de sellos, sin base de datos (se prueban en stamps.test.ts).
 *
 * - Una tarjeta tiene `total` casilleros.
 * - Cada hito ("al llegar a N sellos") se desbloquea una sola vez por tarjeta.
 * - Al llenarse la tarjeta, se completa y los sellos que sobran pasan a la
 *   tarjeta siguiente (nuevo ciclo), así no se pierde ninguno.
 */

export type Milestone = { id: number; stampsRequired: number };

export type CycleResult = {
  /** Sellos con los que queda esta tarjeta (nunca más que `total`). */
  stamps: number;
  /** Sellos sumados a esta tarjeta en esta operación. */
  added: number;
  /** Hitos que se desbloquean ahora en esta tarjeta. */
  unlocked: number[];
  /** Si con esta operación la tarjeta quedó llena. */
  completed: boolean;
  /** Sellos que no entraron y van a la próxima tarjeta. */
  overflow: number;
};

export function applyToCard(
  current: number,
  total: number,
  quantity: number,
  milestones: Milestone[],
): CycleResult {
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error("La cantidad de sellos debe ser 1 o más");
  if (!Number.isInteger(total) || total < 1) throw new Error("La tarjeta no tiene casilleros");
  const start = Math.min(Math.max(current, 0), total);
  const stamps = Math.min(start + quantity, total);
  const unlocked = milestones
    .filter((m) => m.stampsRequired > start && m.stampsRequired <= stamps)
    .sort((a, b) => a.stampsRequired - b.stampsRequired)
    .map((m) => m.id);
  return {
    stamps,
    added: stamps - start,
    unlocked,
    completed: stamps === total,
    overflow: start + quantity - stamps,
  };
}

/** Recorre todos los ciclos que alcanza una carga (por si sobra para varias tarjetas). */
export function planStamps(current: number, total: number, quantity: number, milestones: Milestone[]) {
  const cycles: CycleResult[] = [];
  let remaining = quantity;
  let start = current;
  while (remaining > 0) {
    const r = applyToCard(start, total, remaining, milestones);
    cycles.push(r);
    remaining = r.overflow;
    start = 0;
    if (cycles.length > 1000) throw new Error("Demasiados sellos en una sola carga");
  }
  return cycles;
}

/** Valida los hitos de un programa. Devuelve el mensaje de error o null. */
export function validateMilestones(total: number, required: number[]): string | null {
  if (!Number.isInteger(total) || total < 1 || total > 50) return "La tarjeta debe tener entre 1 y 50 sellos.";
  if (required.length === 0) return "Agregá al menos un premio.";
  for (const r of required) {
    if (!Number.isInteger(r) || r < 1 || r > total)
      return `Cada premio tiene que estar entre el sello 1 y el ${total}.`;
  }
  if (new Set(required).size !== required.length) return "Hay dos premios en el mismo sello.";
  return null;
}
