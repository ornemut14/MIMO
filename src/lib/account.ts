import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { businesses, businessMembers, pageViews, users } from "@/db/schema";
import { cancelSubscription } from "@/lib/mercadopago";
import { deleteUpload } from "@/lib/uploads";

/**
 * Borra la cuenta de un usuario y todos sus datos (lo pide la Ley 25.326 de datos personales).
 *
 * - Sus tarjetas, sellos, premios, sesiones y avisos se borran en cascada.
 * - Si es dueño de un negocio, se cancela el débito automático y se borra el negocio
 *   con sus tarjetas, clientes y pagos.
 */
export async function deleteUserAccount(userId: number) {
  const owned = await db
    .select({ id: businesses.id, logoPath: businesses.logoPath })
    .from(businessMembers)
    .innerJoin(businesses, eq(businesses.id, businessMembers.businessId))
    .where(and(eq(businessMembers.userId, userId), eq(businessMembers.role, "owner")));

  for (const b of owned) {
    // Primero cortar el cobro: si Mercado Pago falla, no se borra nada y se puede reintentar.
    await cancelSubscription(b.id);
    await db.delete(businesses).where(eq(businesses.id, b.id));
    await deleteUpload(b.logoPath);
  }
  // Las visitas quedan para las estadísticas, pero sin saber de quién eran.
  await db.update(pageViews).set({ userId: null }).where(eq(pageViews.userId, userId));
  await db.delete(users).where(eq(users.id, userId));
}
