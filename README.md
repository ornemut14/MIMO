# MIMO

**Un mimo para tu bolsillo.** Cercano, simpático y memorable.

Tarjetas de fidelización digitales para peluquerías, barberías, uñas, estética, pestañas, masajes y otros negocios de belleza.

- **Negocios:** se registran solos con 14 días de prueba gratis, diseñan su tarjeta de sellos (cantidad, premios intermedios y finales, colores, logo), escanean el QR del cliente y le cargan sellos o le entregan premios.
- **Clientes:** tienen un QR único y fijo, y una billetera con las tarjetas de todos los negocios a los que se suman. Ven sus sellos y premios actualizarse al instante.
- **Superadministrador:** ve todos los negocios, registra pagos, extiende pruebas, suspende cuentas, configura los precios de los planes y los días de prueba, y tiene **Estadísticas** (visitas, provincias, altas, sellos, con gráficos) y **Monitoreo** (errores del servidor y estado de los servicios).
- **Roles:** cliente, negocio y admin. No hay rol de empleado: el equipo de un negocio usa la misma cuenta, abierta en varios celulares a la vez (Mi perfil → Dispositivos conectados).
- **Avisos push:** a la clienta le llega un aviso al sumar sellos o ganar un premio, y el recordatorio automático que cada negocio configura en **Avisos push** (mensaje sugerido según el rubro y cada cuántos días desde la última visita).
- Se instala en el celular como app (PWA), sin pasar por las tiendas.

## Tecnología

| Parte | Elección |
| --- | --- |
| Aplicación (front y back) | Next.js 16 (App Router, Server Actions) + React 19 + TypeScript |
| Estilos | Tailwind CSS 4 |
| Base de datos | MySQL 8 con Drizzle ORM |
| Tiempo real | Server-Sent Events (`/api/stream`) |
| Cobros | Mercado Pago, suscripción con débito automático (opcional) |
| Mails | SMTP (en desarrollo, Mailpit de Laragon) |

## Puesta en marcha (desarrollo, con Laragon)

1. Iniciá **MySQL** en Laragon. Si querés ver los mails, iniciá también **Mailpit** (http://localhost:8025).
2. Creá la base `tarjetero`, por ejemplo con HeidiSQL o con:
   ```bash
   mysql -uroot -e "CREATE DATABASE tarjetero CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
   ```
3. Instalá y configurá:
   ```bash
   npm install
   cp .env.example .env      # revisá los valores
   npm run db:push           # crea las tablas
   npm run db:seed           # rubros, configuración y superadmin
   npm run dev
   ```
4. Abrí http://localhost:3000. El superadmin es el de `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` en `.env`: cambiá esa contraseña.

Sin servidor de correo, los links de verificación y recuperación de contraseña se muestran en la consola de `npm run dev`.

### Comandos útiles

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Pruebas de la lógica de sellos y premios |
| `npm run lint` / `npm run typecheck` | Revisión de código y de tipos |
| `npm run build` | Compilación de producción |
| `npm run db:generate` | Genera una migración SQL nueva después de cambiar `src/db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones (bases nuevas o producción) |

## Producción con Docker

```bash
cp .env.example .env          # completá APP_URL, SMTP_*, contraseñas, Mercado Pago…
docker compose up -d db
docker compose run --rm setup # crea las tablas y el superadmin (una sola vez)
docker compose up -d app
```

La app escucha en el puerto 3000: poné delante un proxy con HTTPS (Caddy o Nginx). **HTTPS es obligatorio en producción:** la cámara del celular para escanear QR y la instalación como app solo funcionan con HTTPS.

Los logos se guardan en el volumen `uploads`; la base, en `db-data`. Hacé copias de seguridad de los dos.

> El tiempo real y el límite de intentos de login viven en la memoria del proceso: corré **una sola instancia** de la app. Para varias instancias hace falta sumar Redis.

## Mercado Pago

1. Creá una aplicación en https://www.mercadopago.com.ar/developers y copiá el **Access Token** de producción en `MP_ACCESS_TOKEN`.
2. En **Webhooks**, configurá la URL `https://TU-DOMINIO/api/mercadopago/webhook` con los eventos de **planes y suscripciones**, y copiá la **clave secreta** en `MP_WEBHOOK_SECRET`.
3. Desde el panel del negocio, **Suscripción → Cargar tarjeta y activar** abre el alta del débito automático.

Cómo funciona el cobro:

- El negocio carga la tarjeta una sola vez y Mercado Pago cobra solo cada mes.
- Si la carga durante la prueba gratis, **no se cobra nada hasta que la prueba termina**.
- **Cancelar:** desde el panel (**Suscripción → Cancelar suscripción**) o desvinculando la tarjeta en su cuenta de Mercado Pago. No se cobra más, y el negocio sigue usando el sistema hasta el final del mes ya pagado.
- Si un cobro es rechazado, el panel avisa y deja unos días de margen para cargar otra tarjeta.
- **Planes:** hay dos, **Común** ($3.000) y **Destacado** ($5.000). Los precios se cambian en **Administración → Planes y prueba** y se actualizan en todos lados: la landing, el registro, los paneles y el monto de cada débito automático en Mercado Pago (rige desde el próximo cobro).
- **Plan por mes pagado:** cada cobro paga un mes de un plan y, mientras ese mes no vence, el plan no cambia. En **Plan y cobro** el negocio elige con qué plan renueva y el cambio se aplica recién con el próximo cobro:
  - **Renovar como Destacado:** si hay lugar, se le reserva desde ese momento; si los 5 están ocupados o reservados, queda en la lista de prioridad.
  - **Renovar como Común:** sigue Destacado hasta que vence lo pagado; después paga el Común y se libera el lugar.
  - En la prueba gratis (o con el mes vencido) el cambio es inmediato. Desde el admin, también.
- **Destacados:** los negocios del plan Destacado con el pago al día aparecen arriba de todo en Explorar y en Negocios adheridos, en «Destacados del mes». El orden rota cada 6 horas. Hay un cupo máximo de **5 negocios** por mes: si está completo, los demás quedan en una lista de prioridad y, cuando se libera un lugar, se le avisa por mail al primero para que active y pague. En la prueba sin tarjeta cargada no aparecen como destacados.
- **Cron de cupos:** `GET /api/cron/featured` pone al día los cupos vencidos y avisa a la lista (opcionalmente protegido con `CRON_SECRET` en el `.env`). La app también lo hace al entrar al directorio o a Plan y cobro.

Si esas variables quedan vacías, el botón no aparece y los pagos se registran a mano desde **Administración → Negocios**.

> La integración está hecha según la documentación de Mercado Pago pero **no fue probada con credenciales reales**. Probala con las credenciales de prueba antes de cobrar.

## Avisos push

1. Generá las claves: `npx web-push generate-vapid-keys` y copialas en `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY` (y un mail de contacto en `VAPID_SUBJECT`).
2. Listo: los recordatorios corren solos cada hora dentro del servidor. Si preferís un cron externo, poné `REMINDERS_SCHEDULER="off"` y llamá cada hora a `POST /api/cron/recordatorios` con `Authorization: Bearer <CRON_SECRET>`.

- Funcionan en Android y en la compu. En iPhone, solo con la app instalada en la pantalla de inicio (iOS 16.4 o más nuevo).
- A cada clienta se le recuerda como máximo 3 veces seguidas sin que vuelva; después no se insiste más.
- Requieren HTTPS (en `localhost` también funcionan, para probar).

## Estructura

```
src/
  app/
    (public)/        landing, directorio, página de cada negocio, términos
    (auth)/          ingresar, registro, recuperar contraseña
    billetera/       app del cliente: tarjetas, QR, premios, perfil
    negocio/         panel del negocio: escanear, clientes, tarjetas, actividad, ajustes
    admin/           panel del superadministrador
    c/[code]/        destino del QR del cliente
    api/             tiempo real y webhook de Mercado Pago
  components/        interfaz (tarjeta de sellos, escáner, formularios…)
  db/schema.ts       tablas
  lib/
    loyalty.ts       sellos, premios y renovación de tarjetas (transacciones)
    stamps.ts        reglas puras de sellos (con pruebas)
    auth.ts          sesiones, permisos
drizzle/             migraciones SQL
scripts/seed.ts      datos iniciales
```

## Pendiente para próximas versiones

- Turnos, servicios y empleados por servicio.
- Textos legales revisados por un profesional (los de `/terminos` y `/privacidad` son una base).
