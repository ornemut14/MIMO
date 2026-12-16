import { NextResponse, type NextRequest } from "next/server";

/**
 * Chequeo rápido antes de renderizar: sin cookie de sesión no se entra a las
 * áreas privadas. La verificación real (sesión válida, rol, negocio) la hace
 * cada página y cada acción en el servidor.
 */
export function proxy(req: NextRequest) {
  if (!req.cookies.has("session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/ingresar";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/billetera/:path*", "/negocio/:path*", "/admin/:path*"],
};
