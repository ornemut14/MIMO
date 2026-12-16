import "server-only";
import { EventEmitter } from "node:events";

/**
 * Avisos en tiempo real dentro del mismo servidor: cuando un negocio carga
 * sellos, la billetera abierta del cliente se entera al instante (vía /api/stream).
 * Si algún día corren varios servidores, reemplazar por Redis pub/sub.
 */
const g = globalThis as unknown as { __bus?: EventEmitter };
const bus = (g.__bus ??= new EventEmitter().setMaxListeners(0));

export type LiveEvent = { type: "card-updated"; message?: string };

export function notifyUser(userId: number, event: LiveEvent) {
  bus.emit(`user:${userId}`, event);
}

export function subscribeUser(userId: number, fn: (e: LiveEvent) => void) {
  bus.on(`user:${userId}`, fn);
  return () => bus.off(`user:${userId}`, fn);
}
