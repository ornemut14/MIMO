import { APP_NAME } from "@/lib/config";
import { LegalPage } from "@/components/legal";

export const metadata = { title: "Política de privacidad" };

// Texto base: conviene que lo revise un profesional antes de publicar (Ley 25.326 de Protección de Datos Personales).
export default function Privacy() {
  return (
    <LegalPage title="Política de privacidad" updated="16/12/2026">
      <h2>Qué datos guardamos</h2>
      <ul>
        <li>De los clientes: nombre, email, celular (opcional) y el historial de sellos y premios en cada negocio.</li>
        <li>
          De los negocios: nombre, rubro, datos de contacto, logo, la ciudad del local (y su ubicación exacta si el dueño la comparte) y los datos de la
          suscripción.
        </li>
        <li>
          Tu ubicación, si tocás «Cerca mío»: se usa solo para ordenar los negocios por distancia en ese momento y no se guarda. Podés quitar el permiso
          cuando quieras desde el navegador.
        </li>
      </ul>
      <h2>Estadísticas y avisos</h2>
      <ul>
        <li>
          Contamos las visitas para saber cómo se usa la plataforma (qué páginas, desde qué tipo de dispositivo y de qué provincia según tu cuenta).
          Para eso guardamos un código al azar en tu navegador; no guardamos tu dirección IP.
        </li>
        <li>
          Si activás los avisos, guardamos el permiso de tu dispositivo para mandarte notificaciones de tus sellos, premios y recordatorios de los
          negocios donde tenés tarjeta. Los podés desactivar cuando quieras desde «Mi perfil».
        </li>
      </ul>
      <h2>Para qué los usamos</h2>
      <p>Solo para que funcionen las tarjetas de fidelización: identificar al cliente al escanear su QR, registrar sellos y premios, y avisar novedades de la cuenta.</p>
      <h2>Quién los ve</h2>
      <p>
        Cada negocio ve únicamente a sus propios clientes (nombre, celular e historial en ese negocio). Ningún negocio puede ver los datos de
        otro. El QR de cada cliente no contiene datos personales: es solo un código.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Podés ver y corregir tus datos desde «Mi perfil», y borrar tu cuenta con todos tus datos desde ahí mismo («Borrar mi cuenta»). También
        podés pedirlo escribiéndonos. {APP_NAME} no vende ni cede tus datos a terceros.
      </p>
      <h2>Seguridad</h2>
      <p>Las contraseñas se guardan cifradas y la conexión es segura (HTTPS).</p>
    </LegalPage>
  );
}
