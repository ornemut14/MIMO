import type { CardView } from "./loyalty";
import type { StampCardProps } from "@/components/stamp-card";

/** Un logo guardado en Vercel Blob ya es una URL completa; uno en disco se sirve desde /uploads. */
export const logoUrl = (path: string | null | undefined) => (!path ? null : /^https?:\/\//.test(path) ? path : `/uploads/${path}`);

/** Datos de una tarjeta de la base → props del componente visual. */
export function cardProps(v: CardView): StampCardProps {
  return {
    programName: v.program.name,
    businessName: v.business.name,
    logoUrl: logoUrl(v.business.logoPath),
    bgColor: v.program.bgColor,
    fgColor: v.program.fgColor,
    accentColor: v.program.accentColor,
    icon: v.program.stampIcon,
    total: v.card.totalStamps,
    stamps: v.card.stamps,
    milestones: v.milestones.map((m) => ({ stampsRequired: m.stampsRequired, title: m.title })),
    tag: v.card.status === "completed" ? "Completa" : v.card.cycle > 1 ? `Tarjeta ${v.card.cycle}` : undefined,
  };
}

export const REWARD_TYPE_LABELS = {
  percent: "Descuento en %",
  fixed: "Descuento en $",
  free_service: "Servicio gratis",
  gift: "Producto de regalo",
  extra_service: "Servicio adicional",
  custom: "Otro beneficio",
} as const;
