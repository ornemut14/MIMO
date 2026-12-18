# MIMO

**Un mimo para tu bolsillo.**

MIMO es una plataforma de **tarjetas de fidelización digitales** (tarjetas de sellos) para negocios de belleza: peluquerías, barberías, uñas, estética, pestañas, masajes y similares. Reemplaza la tarjetita de cartón que se pierde: cada clienta tiene un QR en el celular, el negocio se lo escanea y le carga sellos, y al completar la tarjeta gana su premio.

Es un **SaaS multi-negocio**: muchos negocios usan la misma plataforma, cada uno con su panel, y pagan un plan mensual. Para las clientas es siempre gratis.

> **Mantener este README al día.** Todo cambio que modifique cómo funciona algo, cómo se levanta o qué variables hacen falta actualiza este archivo en el mismo commit.

---

## Índice

1. [Qué hace cada rol](#qué-hace-cada-rol)
2. [Cómo funciona: los flujos](#cómo-funciona-los-flujos)
3. [Tecnología](#tecnología)
4. [Levantarlo en tu compu (Laragon)](#levantarlo-en-tu-compu-laragon)
5. [Variables de entorno](#variables-de-entorno)
6. [Comandos](#comandos)
7. [Base de datos y migraciones](#base-de-datos-y-migraciones)
8. [Producción en Vercel](#producción-en-vercel)
9. [Producción con Docker](#producción-con-docker)
10. [Mercado Pago](#mercado-pago)
11. [Avisos push y tareas programadas](#avisos-push-y-tareas-programadas)
12. [Estructura del código](#estructura-del-código)
13. [Cómo trabajamos (git)](#cómo-trabajamos-git)
14. [Pendiente](#pendiente)

---

## Qué hace cada rol

Hay **tres roles**: clienta, negocio y admin. No hay rol de empleado: el equipo de un negocio usa la misma cuenta, abierta en varios celulares a la vez.

| Rol | Cómo entra | Qué puede hacer |
| --- | --- | --- |
| **Clienta** | `/ingresar` → «Soy clienta», con su mail (o se registra en el momento) | Ver su QR fijo y su billetera con las tarjetas de todos los negocios; ver sellos y premios en tiempo real; explorar negocios por rubro y provincia, o «Cerca mío» ordenados por distancia; recibir avisos push; borrar su cuenta |
| **Negocio** | `/registro` (alta con prueba gratis) y después `/ingresar` | Diseñar sus tarjetas (sellos, premios, colores, logo); escanear el QR de la clienta y cargarle sellos o entregarle premios; ver clientes y actividad; configurar recordatorios push; elegir y pagar su plan cada mes; ver los dispositivos conectados |
| **Admin** | `/ingresar` con el usuario que crea `npm run db:seed` | Ver todos los negocios; registrar pagos a mano; extender pruebas; cambiar de plan o suspender negocios; fijar precios, días de prueba, la promoción de lanzamiento y el contacto de soporte; recibir un mail cuando algo falla; ver **Estadísticas** (visitas, provincias, altas, sellos) y **Monitoreo** (errores y estado de los servicios) |

La app se instala en el celular como **PWA**, desde el navegador y sin pasar por las tiendas.

---

## Cómo funciona: los flujos

### 1. Alta del negocio

1. El dueño se registra en `/registro` con los datos del negocio, el rubro, la provincia y la ciudad (ver «Ubicación»).
2. Arranca con **1 mes de prueba gratis** (30 días, configurable desde el admin). No carga tarjeta ni paga nada.
3. **Promoción de lanzamiento** (se prende y apaga en Admin → Planes y prueba): mientras queden lugares en Destacados, el negocio nuevo entra con el plan **Destacado** gratis durante toda su prueba. Así, los primeros 5 negocios son los exclusivos. La landing y el registro muestran cuántos lugares quedan, y en la sección de planes la landing muestra **$ 0 · Oferta de lanzamiento** con el precio normal tachado. Si paga como Destacado antes de que termine la prueba, conserva su lugar; si no, al terminar la prueba el lugar se libera.
4. En **Tarjetas** arma su programa: cuántos sellos, premios intermedios y final, colores y logo.

### 2. Sumar sellos (el uso diario)

1. La clienta muestra su QR (Billetera → Mi QR). Es único y no cambia nunca.
2. El negocio lo escanea en **Escanear**, desde cualquier celular con la cuenta abierta.
3. Carga uno o más sellos, o entrega un premio si ya lo ganó.
4. La clienta lo ve al instante en su billetera (tiempo real) y le llega un aviso push.
5. Al completar la tarjeta se habilita el premio. Cuando se entrega, empieza una tarjeta nueva.

### 3. Recordatorios a clientas

En **Avisos push**, el negocio elige un mensaje sugerido según su rubro (o escribe el suyo) y cada cuántos días desde la última visita mandarlo. Por ejemplo, una barbería: «¿Repasamos el degradé?» a los 30 días. A cada clienta se le recuerda como máximo 3 veces seguidas sin que vuelva.

### 4. Plan y cobro (mes a mes, sin débito automático)

Hay dos planes, **Común** y **Destacado**. Los precios los fija el admin y se actualizan en todos lados (landing, registro, paneles).

**No hay cobro automático.** Cada mes el negocio elige su plan y lo paga:

1. **7 días antes de que venza** (la prueba o el mes pagado) aparece en **Plan y cobro** el aviso «Tu plan vence el …» y se habilita **Renovar plan**. Se ven los dos planes, el negocio elige uno y toca **Pagar**.
2. **Recién ahí se cobra.** La app lo lleva a Mercado Pago a pagar un mes de ese plan, en un pago único.
3. Además, se le avisa por **mail y push** 7, 3 y 1 día antes y el día que vence.
4. Si no paga, no se le cobra nada. El plan vence, tiene 3 días de margen y después el panel queda en modo lectura: no puede cargar sellos ni aparece en la app.

Reglas:

- **Cada negocio tiene su propia fecha de renovación:** un mes calendario desde el día que paga. Si paga el 17/12, vence el 17/01, después el 17/02, y así. Si el mes siguiente no tiene ese día, vence el último día del mes (pagó el 31/01 → vence el 28/02).
- **Renovar antes no le hace perder días:** si paga antes de que venza, el mes nuevo se cuenta desde su fecha de vencimiento, así conserva su fecha de renovación de siempre.
- **El plan no cambia mientras corre un mes pagado.** Si renueva antes de que venza, el mes nuevo se suma al final y el plan elegido rige recién desde el vencimiento.
  - Ejemplo: es Destacado hasta el 20/12 y renueva como Común. Sigue Destacado hasta el 20/12; desde ahí es Común hasta el 20/01.
- **En la prueba gratis** puede pagar cuando quiera. El mes pagado arranca cuando termina la prueba, así no pierde días.
- **Con el plan vencido**, el mes arranca el día que paga.
- **El admin** puede registrar un pago a mano (transferencia, efectivo) o cambiar el plan en el acto.

### 5. Destacados del mes

- Los negocios con plan **Destacado** al día (o en la prueba, si entraron con la promoción de lanzamiento) aparecen arriba de todo en Explorar y en el directorio, en «Destacados del mes». El orden rota cada 6 horas.
- Hay un **cupo de 5 negocios**:
  - Cuando un negocio elige Destacado y toca Pagar, primero se le guarda el lugar por 72 horas, mientras paga.
  - Si renovó por adelantado, el lugar queda reservado desde que paga.
- Si los 5 lugares están ocupados o reservados, no se le cobra y queda en la **lista de prioridad**. Cuando se libera un lugar, se le avisa por mail al primero de la lista y se le guarda 72 horas para que pague.

### 6. Ubicación y «Cerca mío»

- **El negocio** carga su provincia y su ciudad en el registro y en **Ajustes → Ubicación del local**. La ciudad se elige de la lista oficial de localidades de **Georef** (el servicio de datos geográficos del Estado: `apis.datos.gob.ar/georef`, gratis y sin clave). Si la escribe a mano, el servidor busca sus coordenadas. Con **«Estoy en el local: usar mi ubicación»** guarda la ubicación exacta del local desde el celular.
- **La clienta** toca **«Cerca mío»** en Explorar (o en `/negocios`). El navegador le pide permiso, se detecta en qué provincia está (con Georef) y se muestran **solo los negocios de esa provincia**, del más cercano al más lejano, con la distancia («a 2,3 km»). Si no se puede detectar la provincia, se muestran todos por distancia. Su ubicación **no se guarda**: viaja redondeada (~100 m) en la dirección de la página. Si ya dio permiso, la próxima vez se aplica sola; con la cruz se quita.
- Los negocios sin ciudad cargada aparecen al final. El inicio del panel le recuerda al negocio que la complete.
- Código: `src/lib/geo.ts` (distancias), `src/lib/georef.ts` (localidades, con caché de una semana), `src/app/api/localidades`, `src/components/location-fields.tsx` y `src/components/near-me.tsx`. La cabecera `Permissions-Policy` de `next.config.ts` permite la ubicación solo al propio sitio.

### 7. Soporte y avisos de fallas

- **Soporte:** el WhatsApp y el mail se cargan en **Admin → Planes y prueba** (se guardan en la base, no en el código). Se muestran en el pie de la landing y de las páginas públicas, en Ajustes y Plan y cobro del negocio, y en el perfil de la clienta.
- **Mail cuando algo falla:** cada error del servidor queda en **Monitoreo** y, además, se manda un mail a los superadmins (`src/lib/monitor.ts`). Para no llenar la casilla: como mucho un mail por el mismo error cada hora y 10 por hora en total. No se avisa cuando falla el propio correo ni por cosas que no son fallas del sistema (una pestaña vieja abierta después de una actualización, una conexión cortada por la clienta).

### 8. Cuentas y sesiones

- La sesión dura hasta que la persona cierra sesión y puede estar abierta en varios dispositivos. Los negocios ven en **Mi perfil → Dispositivos conectados** todos los celulares con la cuenta abierta y pueden cerrar los demás (las clientas no ven esta sección).
- Cualquier usuario puede **borrar su cuenta** desde Mi perfil. Si es dueño de un negocio, se borra también el negocio con sus tarjetas y clientes.

---

## Tecnología

| Parte | Elección |
| --- | --- |
| Aplicación (front y back en uno) | **Next.js 16** (App Router, Server Actions) + React 19 + TypeScript |
| Estilos | Tailwind CSS 4 |
| Base de datos | MySQL 8 con **Drizzle ORM** |
| Tiempo real | Server-Sent Events (`/api/stream`) |
| Cobros | Mercado Pago **Checkout Pro** (un pago por mes) |
| Avisos push | Web Push (`web-push`, claves VAPID) |
| Mails | SMTP (en desarrollo, Mailpit de Laragon) |
| Pruebas | Vitest |

> **Next.js 16 tiene cambios grandes respecto de versiones anteriores.** Por ejemplo, usa `src/proxy.ts` en lugar de `middleware.ts`, y `params` y `searchParams` son asíncronos. Antes de tocar algo del framework, mirá la guía en `node_modules/next/dist/docs/` (ver `AGENTS.md`).

---

## Levantarlo en tu compu (Laragon)

Requisitos: **Node.js 20 o más nuevo** y **Laragon** (o cualquier MySQL 8).

1. En Laragon, iniciá **MySQL**. Para ver los mails que manda la app, iniciá también **Mailpit** (http://localhost:8025).
2. Creá la base de datos `tarjetero`, con HeidiSQL o con:
   ```bash
   mysql -uroot -e "CREATE DATABASE tarjetero CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
   ```
3. Instalá, configurá y creá las tablas:
   ```bash
   git clone https://github.com/ornemut14/MIMO.git
   cd MIMO
   npm install
   cp .env.example .env      # revisá los valores (ver la sección siguiente)
   npm run db:migrate        # crea todas las tablas
   npm run db:seed           # rubros, configuración y el usuario admin
   npm run dev
   ```
4. Abrí http://localhost:3000.
   - **Admin:** el mail y la contraseña de `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD` del `.env`. Cambiá esa contraseña.
   - **Negocio y clienta:** crealos desde la app (`/registro` y «Soy clienta»). El seed solo crea el admin.

Notas:

- **Mails:** sin servidor de correo, los links de verificación y de recuperación de contraseña se muestran en la consola de `npm run dev`.
- **Avisos push:** para probarlos en local, generá las claves VAPID (ver [Avisos push](#avisos-push-y-tareas-programadas)). En `localhost` funcionan sin HTTPS.
- **Mercado Pago:** sin credenciales, el botón **Pagar** aparece deshabilitado. Los pagos se registran en **Administración → Negocios → Registrar pago**.
- **Cámara:** para escanear QR desde el celular hace falta HTTPS. Usá el dominio `.test` con SSL de Laragon o un túnel (por ejemplo, `cloudflared`).

---

## Variables de entorno

Están todas, comentadas, en [`.env.example`](.env.example). **Nunca subas el `.env` a git.**

| Variable | Para qué | ¿Obligatoria? |
| --- | --- | --- |
| `DATABASE_URL` | Conexión a MySQL | Sí |
| `DATABASE_CA` | Certificado CA de la base en la nube (texto PEM): la conexión va cifrada y verificada | Con Aiven u otra base en la nube |
| `BLOB_READ_WRITE_TOKEN` | Guarda los logos en Vercel Blob (Vercel la carga sola al conectar el store) | En Vercel |
| `APP_NAME`, `APP_SLOGAN` | Nombre y frase de la plataforma | Sí |
| `APP_URL` | URL pública sin barra final (links de los mails, QR, Mercado Pago) | Sí |
| `SMTP_*`, `MAIL_FROM` | Correo saliente | En producción |
| `UPLOADS_DIR` | Carpeta de los logos subidos | Sí |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Admin que crea el seed | Para el seed |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | Cobro con Mercado Pago | Para cobrar online |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Avisos push | Para los avisos |
| `CRON_SECRET` | Protege los endpoints de cron | Si usás un cron externo |
| `REMINDERS_SCHEDULER` | `off` apaga las tareas de cada hora dentro del servidor | No |

---

## Comandos

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (http://localhost:3000) |
| `npm run build` y `npm start` | Compilar y correr en modo producción |
| `npm test` | Pruebas (sellos, premios, planes, vencimientos, recordatorios) |
| `npm run lint` / `npm run typecheck` | Revisión de código y de tipos |
| `npm run db:generate` | Genera una migración SQL después de cambiar `src/db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:seed` | Carga rubros, configuración y el admin |

Antes de subir cambios, corré: `npm run typecheck && npm run lint && npm test && npm run build`.

---

## Base de datos y migraciones

- Las tablas se definen en [`src/db/schema.ts`](src/db/schema.ts).
- Cada cambio de tablas lleva su migración en `drizzle/`, generada con `npm run db:generate -- --name descripcion_corta`. Se sube a git junto con el cambio.
- Para ponerte al día después de un `git pull`, corré `npm run db:migrate`.
- Si tu base local se creó con `db:push` y `db:migrate` falla porque las tablas ya existen, aplicá a mano solo los archivos nuevos de `drizzle/`. Por ejemplo:
  ```bash
  sed 's/--> statement-breakpoint//' drizzle/0006_renovacion_manual.sql | mysql -uroot tarjetero
  ```

Tablas principales:

- **Usuarios y sesiones:** `users`, `sessions`.
- **Negocios y tarjetas:** `businesses`, `business_members`, `programs`, `cards`, `stamp_events`.
- **Planes y pagos:** `subscriptions` (plan, vencimiento y plan ya renovado), `payments`, `featured_waitlist`.
- **Avisos:** `business_reminders`, `push_subscriptions`, `notification_log` (evita avisos repetidos).
- **Estadísticas y monitoreo:** `page_views`, `error_logs`.
- **Configuración:** `settings` (precios, días de prueba, promoción de lanzamiento y contacto de soporte).

---

## Producción en Vercel

**Sitio publicado:** https://mimo-blue-iota.vercel.app (proyecto `mimo` en la cuenta de Vercel `ornemut14`).

| Pieza | Dónde está |
| --- | --- |
| App | Vercel, región `iad1` (Washington) |
| Base de datos | Aiven, MySQL 8 (servicio `mimobd`, en Nueva York, al lado de Vercel) |
| Logos | Vercel Blob, store `mimo-logos` (público) |
| Tareas automáticas | Cron de Vercel una vez por día (`vercel.json` → `GET /api/cron/recordatorios`) |
| Correo | La cuenta de Gmail de la administración, por SMTP, con una contraseña de aplicación |

Variables cargadas en Vercel (Settings → Environment Variables, entorno *Production*): `DATABASE_URL`, `DATABASE_CA`, `BLOB_READ_WRITE_TOKEN`, `APP_URL`, `APP_NAME`, `APP_SLOGAN`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`, y las de correo (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`). Faltan las de Mercado Pago.

Qué cambia en Vercel respecto de un servidor propio (el código lo detecta solo con la variable `VERCEL`):

- **Logos:** el disco no se conserva entre pedidos, así que van a Vercel Blob (`src/lib/uploads.ts`).
- **Tiempo real:** Vercel corre varias copias de la app, así que `/api/stream` además revisa la base cada 4 segundos; el sello le llega igual a la clienta aunque lo cargue otro servidor. Cada conexión dura hasta 5 minutos y el navegador se reconecta solo.
- **Tareas de cada hora:** no hay un proceso prendido todo el tiempo; las dispara el cron diario. Con el plan Pro de Vercel se puede pasar a cada hora en `vercel.json`.
- **Conexiones a la base:** cada copia abre pocas (3) para no agotar las de Aiven.

Cómo desplegar:

```bash
npx vercel login              # una vez por compu
npx vercel link               # vincula la carpeta al proyecto mimo
npx vercel deploy --prod      # sube y publica
```

Migraciones y datos iniciales en la base de producción, desde tu compu, con los datos de Aiven en un archivo `.env.produccion` (no se sube a git) y el certificado en `ca.pem`:

```bash
set -a && . ./.env.produccion && set +a   # carga DATABASE_URL y DATABASE_CA
npx drizzle-kit migrate                   # crea o actualiza las tablas
SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… npx tsx scripts/seed.ts
```

**Correo por Gmail:** `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER` = la cuenta de Gmail, `SMTP_PASS` = una **contraseña de aplicación** (Cuenta de Google → Seguridad → verificación en dos pasos → Contraseñas de aplicaciones; no es la clave normal) y `MAIL_FROM="MIMO <esa cuenta>"`. Gmail deja mandar unos 500 mails por día y cada mail enviado queda en *Enviados*. Si se cambia la clave de la cuenta de Google, la contraseña de aplicación deja de valer y hay que generar otra. Cuando haya dominio propio conviene pasar a un servicio de envíos (por ejemplo Resend, desde el Marketplace de Vercel).

> **Plan de Vercel:** el plan gratis (Hobby) es solo para uso no comercial. Para cobrarles a los negocios hace falta Vercel Pro.

## Producción con Docker

```bash
cp .env.example .env          # completá APP_URL, SMTP_*, contraseñas, Mercado Pago, VAPID…
docker compose up -d db
docker compose run --rm setup # migraciones y admin: una vez, y después de cada actualización con migraciones
docker compose up -d app
```

- **HTTPS:** la app escucha en el puerto 3000; poné delante un proxy con HTTPS (Caddy o Nginx). Es obligatorio, porque la cámara para escanear QR, los avisos push y la instalación como app solo funcionan con HTTPS.
- **Copias de seguridad:** los logos se guardan en el volumen `uploads` y la base en `db-data`. Respaldá los dos.
- **Una sola instancia:** el tiempo real y el límite de intentos de login viven en la memoria del proceso. Para correr varias instancias hace falta sumar Redis.

---

## Mercado Pago

El cobro es **un pago por mes, que hace el negocio al tocar «Pagar»** (Checkout Pro). No hay débito automático.

1. Creá una aplicación en https://www.mercadopago.com.ar/developers y copiá el **Access Token** en `MP_ACCESS_TOKEN`.
2. En **Webhooks**, configurá `https://TU-DOMINIO/api/mercadopago/webhook` con el evento **Pagos**, y copiá la **clave secreta** en `MP_WEBHOOK_SECRET`.
3. Probá primero con las **credenciales de prueba** y los usuarios de prueba de Mercado Pago.

Cómo funciona por dentro:

- **Pagar** crea un link de pago, válido 72 horas, con la referencia `idNegocio:plan`, y redirige a Mercado Pago.
- Cuando el pago se aprueba, Mercado Pago avisa al webhook. La app verifica la firma, consulta el pago y renueva un mes de ese plan (`src/lib/billing.ts`). El mismo pago avisado dos veces no suma dos meses.
- El precio se toma en el momento de pagar: si el admin lo cambia, rige desde la próxima renovación de cada negocio.

> **Nunca se probó con credenciales reales.** Probalo con las de prueba antes de cobrar.
>
> **Facturación:** quien cobra tiene que emitir factura electrónica (ARCA, ex AFIP). Por ahora se hace a mano; consultalo con un contador.

---

## Avisos push y tareas programadas

1. Generá las claves con `npx web-push generate-vapid-keys` y copialas en `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`. Poné un mail de contacto en `VAPID_SUBJECT`.
2. Listo. En un servidor propio corre **cada hora** (en Vercel, una vez por día con el cron de `vercel.json`) (`src/lib/scheduler.ts`, arrancado desde `src/instrumentation.ts`):
   - los **cupos de Destacados**: libera los vencidos, aplica los planes renovados y avisa a la lista de prioridad;
   - los **recordatorios a clientas**;
   - los **avisos de vencimiento** del plan a los dueños, por mail y push.

Cada aviso tiene una clave única en `notification_log`, así que aunque la tarea corra de más nunca manda dos veces el mismo.

Si preferís un cron externo, poné `REMINDERS_SCHEDULER="off"` y llamá cada hora a `POST /api/cron/recordatorios` con `Authorization: Bearer <CRON_SECRET>`.

Los avisos push funcionan en Android y en la compu. En iPhone, solo con la app instalada en la pantalla de inicio (iOS 16.4 o más nuevo).

---

## Estructura del código

```
src/
  app/
    (landing)/          landing pública
    (public)/           directorio de negocios, página de cada negocio, términos, privacidad
    (auth)/             ingresar, registro, recuperar y restablecer contraseña, verificar mail
    billetera/          app de la clienta: tarjetas, QR, premios, explorar, perfil
    negocio/            panel del negocio: escanear, clientes, tarjetas, actividad, avisos push, plan y cobro, ajustes
    admin/              panel del admin: negocios, planes y prueba, estadísticas, monitoreo
    c/[code]/           destino del QR de la clienta
    api/                tiempo real, webhook de Mercado Pago, crons, registro de visitas
  components/           interfaz (tarjeta de sellos, escáner, formularios, gráficos…)
  db/schema.ts          tablas
  proxy.ts              protección de rutas por rol (lo que antes era middleware)
  instrumentation.ts    arranca las tareas de cada hora y registra errores
  lib/
    auth.ts             sesiones y permisos
    loyalty.ts          sellos, premios y renovación de tarjetas
    stamps.ts           reglas puras de sellos (con pruebas)
    subscription.ts     estado del plan, vencimientos y cuándo se puede renovar (con pruebas)
    billing.ts          registrar un pago y renovar un mes
    mercadopago.ts      link de pago y webhook
    featured.ts         cupo de 5 Destacados y lista de prioridad
    renewal-notices.ts  avisos de «tu plan vence»
    reminders.ts        mensajes de recordatorio por rubro (con pruebas)
    reminder-runner.ts  envío de recordatorios
    push.ts             avisos push
    scheduler.ts        tareas de cada hora
    stats.ts            estadísticas del admin
    monitor.ts          registro de errores
drizzle/                migraciones SQL
scripts/seed.ts         datos iniciales
public/sw.js            service worker (app instalable y avisos push)
```

---

## Cómo trabajamos (git)

- Somos más de una persona trabajando en `main`: **siempre `git pull` antes de empezar y antes de hacer push**. Si hay conflictos, se resuelven a mano conservando los cambios de los dos.
- No se suben `.env`, secretos ni la carpeta `docs/`.
- Cada cambio de tablas va con su migración en `drizzle/`.
- **Cada cambio de funcionamiento actualiza este README** en el mismo commit.

---

## Pendiente

- Probar Mercado Pago con credenciales reales.
- Dominio propio (para la dirección del sitio y para mandar mails desde `@ese-dominio` en vez de Gmail).
- Pasar Vercel a Pro antes de cobrar, y Aiven al plan que corresponda cuando termine la prueba.
- Mapa con los negocios (hoy hay ciudad, «Cerca mío» y distancia).
- Configurar Mercado Pago antes de que terminen las primeras pruebas gratis (si no, los negocios no pueden pagar al vencer; mientras tanto, el admin puede extender pruebas o registrar pagos a mano).
- Turnos y servicios.
- Textos legales revisados por un profesional (los de `/terminos` y `/privacidad` son una base).
