import { Laptop, Smartphone, Tablet } from "lucide-react";
import { SubmitButton } from "./form";
import { Card } from "./ui";
import { fmtDateTime } from "@/lib/utils";

export type Device = { id: string; userAgent: string | null; lastSeenAt: Date | null; createdAt: Date; current: boolean };

/** "Chrome en Android", "Safari en iPhone"… a partir del user-agent. */
export function describeDevice(ua: string | null) {
  if (!ua) return { name: "Dispositivo desconocido", kind: "desktop" as const };
  const os = /iphone/i.test(ua) ? "iPhone" : /ipad/i.test(ua) ? "iPad" : /android/i.test(ua) ? "Android" : /windows/i.test(ua) ? "Windows" : /mac os/i.test(ua) ? "Mac" : /linux/i.test(ua) ? "Linux" : "otro sistema";
  const browser = /edg\//i.test(ua) ? "Edge" : /samsungbrowser/i.test(ua) ? "Samsung Internet" : /crios|chrome/i.test(ua) ? "Chrome" : /fxios|firefox/i.test(ua) ? "Firefox" : /safari/i.test(ua) ? "Safari" : "Navegador";
  const kind = /ipad|tablet/i.test(ua) ? ("tablet" as const) : /mobi|iphone|android/i.test(ua) ? ("mobile" as const) : ("desktop" as const);
  return { name: `${browser} en ${os}`, kind };
}

const ICONS = { mobile: Smartphone, tablet: Tablet, desktop: Laptop };

/** Lista de dispositivos con la sesión abierta y botón para cerrar los demás. */
export function DeviceList({ devices, closeOthers, shared }: { devices: Device[]; closeOthers: () => Promise<void>; shared?: boolean }) {
  const others = devices.filter((d) => !d.current).length;
  return (
    <Card>
      <h2 className="font-semibold">Dispositivos conectados</h2>
      <p className="mt-1 mb-3 text-sm text-stone-500">
        {shared
          ? "Tu cuenta puede estar abierta en varios celulares a la vez: todo tu equipo puede escanear con la misma cuenta."
          : "Tu cuenta puede estar abierta en varios dispositivos a la vez."}
      </p>
      <ul className="divide-y divide-stone-100">
        {devices.map((d) => {
          const info = describeDevice(d.userAgent);
          const Icon = ICONS[info.kind];
          return (
            <li key={d.id} className="flex items-center gap-3 py-2.5">
              <Icon className="size-5 shrink-0 text-stone-400" />
              <span className="flex-1 text-sm">
                <b className="block font-medium">
                  {info.name} {d.current && <span className="font-normal text-emerald-700">· este dispositivo</span>}
                </b>
                <span className="text-xs text-stone-500">Última actividad {fmtDateTime(d.lastSeenAt ?? d.createdAt)}</span>
              </span>
            </li>
          );
        })}
      </ul>
      {others > 0 && (
        <form action={closeOthers} className="mt-3">
          <SubmitButton variant="secondary" size="sm" pendingText="Cerrando…">
            Cerrar sesión en los otros {others === 1 ? "dispositivo" : `${others} dispositivos`}
          </SubmitButton>
          <p className="mt-2 text-xs text-stone-500">Útil si alguien de tu equipo deja de trabajar con vos. Para más seguridad, cambiá también la contraseña.</p>
        </form>
      )}
    </Card>
  );
}
