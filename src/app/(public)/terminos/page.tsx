import { APP_NAME } from "@/lib/config";
import { LegalPage } from "@/components/legal";

export const metadata = { title: "Términos y condiciones" };

// Texto base: conviene que lo revise un profesional antes de publicar.
export default function Terms() {
  return (
    <LegalPage title="Términos y condiciones" updated="16/12/2026">
      <h2>1. Qué es {APP_NAME}</h2>
      <p>
        {APP_NAME} es una plataforma de tarjetas de fidelización digitales. Los negocios adheridos crean programas de sellos y premios, y los
        clientes acumulan sellos desde su cuenta. {APP_NAME} no es un medio de pago ni una billetera de dinero: no guarda saldo ni permite
        transferencias.
      </p>
      <h2>2. Cuentas</h2>
      <p>Cada persona es responsable de los datos de su cuenta y de mantener su contraseña en reserva.</p>
      <h2>3. Negocios</h2>
      <ul>
        <li>Cada negocio define y cumple las condiciones de su programa: cantidad de sellos, premios, vencimientos y reglas de canje.</li>
        <li>Los premios los otorga el negocio, no {APP_NAME}.</li>
        <li>El plan es mensual y se paga por adelantado, sin débito automático: cada mes el negocio elige su plan y lo paga. Si no renueva, no se cobra nada y, al vencer, el panel queda en modo lectura.</li>
      </ul>
      <h2>4. Clientes</h2>
      <p>El uso de la billetera es gratuito. Los sellos y premios solo tienen valor dentro del programa del negocio que los otorgó.</p>
      <h2>5. Uso adecuado</h2>
      <p>No está permitido usar la plataforma para fraudes, cargar sellos falsos ni acceder a datos de otros negocios o usuarios.</p>
      <h2>6. Cambios</h2>
      <p>Podemos actualizar estos términos. Si el cambio es importante, lo avisaremos por email o dentro de la plataforma.</p>
    </LegalPage>
  );
}
