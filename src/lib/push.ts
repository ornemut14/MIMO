import "server-only";
import webpush from "web-push";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { APP_URL } from "@/lib/config";
import { logError } from "@/lib/monitor";

/**
 * Notificaciones push (Web Push con claves VAPID). Funcionan en Android, compu y en
 * iPhone si la app está instalada en la pantalla de inicio (iOS 16.4 o más nuevo).
 * Se activan al completar VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY (ver README).
 */
export function pushEnabled() {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export function vapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY ?? "";
}

let configured = false;
function configure() {
  if (configured) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || `mailto:soporte@${new URL(APP_URL).hostname}`, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  configured = true;
}

export type PushMessage = { title: string; body: string; url?: string; tag?: string };

/** Manda un aviso a todos los dispositivos de la persona. Devuelve a cuántos llegó. */
export async function sendPush(userId: number, msg: PushMessage): Promise<number> {
  if (!pushEnabled()) return 0;
  configure();
  const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  if (!subs.length) return 0;
  const payload = JSON.stringify({ title: msg.title, body: msg.body, url: msg.url ?? "/billetera", tag: msg.tag });
  const gone: number[] = [];
  let delivered = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 * 3, urgency: "normal" });
        delivered++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        // 404/410: la persona desactivó los avisos o desinstaló la app; se borra el dispositivo.
        if (status === 404 || status === 410) gone.push(s.id);
        else await logError("push", e);
      }
    }),
  );
  if (gone.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, gone));
  return delivered;
}
