export const APP_NAME = process.env.APP_NAME || "MIMO";
export const APP_SLOGAN = process.env.APP_SLOGAN || "Un mimo para tu bolsillo.";
export const APP_URL = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
export const IS_PROD = process.env.NODE_ENV === "production";

/** URL que va dentro del QR personal de cada cliente. */
export const clientQrUrl = (code: string) => `${APP_URL}/c/${code}`;
/** URL pública de un negocio (para compartir en Instagram, WhatsApp, el local). */
export const businessUrl = (slug: string) => `${APP_URL}/n/${slug}`;
/** URL para que un cliente entre a la app o cree su cuenta (destino del QR de cliente). */
export const clientAppUrl = `${APP_URL}/ingresar`;
