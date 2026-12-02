# JS Nails — Cotizador Digital & Agenda Oficial (v2)

Aplicación web interactiva de cotización y agenda en tiempo real para **JS Nails**, diseñada con identidad gótica oscura (Obsidiana + Lila Metálico + Plata), optimizada para móviles a 60 FPS y construida como arquitectura Full-Stack progresiva.

---

## Arquitectura en 3 Fases

1. **Fase 1 (Completada y en vivo):**
   * Migración de HTML monolítico a **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 compilado**.
   * Sistema de diseño propio en [`DESIGN.md`](./DESIGN.md) con marco SVG HD, alas de murciélago animadas por GPU (`transform` únicamente + `prefers-reduced-motion`), tarjetas ataúd (`clip-path`) y tipografía vía `next/font/google` (`UnifrakturMaguntia`, `Cinzel`, `Plus Jakarta Sans`).
   * Catálogo oficial tipado con **54 conceptos** y **4 formas de punta incluidas ($0 MXN)**.
   * Motor determinista de agenda en zona horaria fija **`America/Mexico_City`** (Lunes–Viernes por defecto, 3 turnos diarios `10:00 AM` / `1:00 PM` / `5:00 PM`, bloques de `2.5 hrs`, mínimo `3 hrs` de anticipación el mismo día y `60 días` de horizonte).
2. **Fase 2 (Completada — Lista para conectar Supabase):**
   * Base de datos **Supabase (PostgreSQL + RLS fail-closed + Auth + Storage)** en [`supabase/schema.sql`](./supabase/schema.sql) y [`supabase/seed.sql`](./supabase/seed.sql).
   * Índice único parcial `appointments_unique_confirmed_slot` en PostgreSQL que impide confirmar dos clientas en el mismo horario (`409 Conflict`).
   * Panel privado mobile-first **`/admin`** (y `/admin/login`) protegido por `ADMIN_ALLOWED_EMAILS` + verificación JWT de Supabase (`getUser()`):
     1. **Solicitudes y Citas:** confirmar anticipo de `$50 MXN` en 1 clic, recordatorios y confirmaciones directas a WhatsApp con folio `#JSN-XXX`, completar, cancelar o agendar citas manuales.
     2. **Catálogo y Precios:** editar tarifas, nombres, activar/desactivar conceptos o crear nuevos servicios sin tocar código.
     3. **Horarios y Días:** abrir/cerrar días (Lun–Dom), personalizar turnos, duración de bloque (`2.5h` / `3h`), antelación mínima y bloqueos manuales.
     4. **Galería y Configuración:** subir sets al bucket de Storage, ocultar/mostrar fotos, y editar anticipo fijo o WhatsApp receptor.
   * **Exportación PNG HD (2x) exclusiva de Admin:** descarga nítida mediante `html-to-image` tanto del **Ticket Digital** como del **Calendario** (Vista Semanal con horarios exactos + Vista Mensual) con **0% datos personales de clientas**.
3. **Fase 3 (Completada — Sincronización Google Calendar Tiempo Real):**
   * Cliente REST ligero sin dependencias pesadas (`node:crypto` + `fetch()` con Service Account JWT RS256) en [`src/lib/google-calendar.ts`](./src/lib/google-calendar.ts).
   * Consulta en tiempo real vía `freebusy.query` sobre `GOOGLE_CALENDAR_IDS` en zona `America/Mexico_City`: cualquier evento personal en Google Calendar bloquea automáticamente los turnos traslapados en rojo (`No disponible`) con **0% PII**.
   * Escritura sincronizada desde `/admin`: al confirmar anticipo o crear cita manual, crea evento morado (`colorId: '3'`) con desglose completo y guarda `google_event_id` (con rollback automático si Google falla); al cancelar elimina el evento y libera el espacio.

---

## Plan Maestro de Pruebas (QA)

* Consulta la matriz de **24 casos de prueba funcionales, seguridad y PNG HD** en [`docs/QA_TEST_PLAN.md`](./docs/QA_TEST_PLAN.md).

---

## Stack Tecnológico

* **Frontend & API:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `lucide-react`, `html-to-image`
* **Testing:** Vitest, `@testing-library/react`, `jsdom`
* **Backend & DB:** Supabase (`@supabase/supabase-js`, `@supabase/ssr` — PostgreSQL + RLS + Auth + Storage)
* **Deploy:** GitHub + Netlify (`@netlify/plugin-nextjs`)

---

## Comandos Locales

```bash
npm install
npm run dev        # Servidor de desarrollo en http://localhost:3000
npm test           # Ejecuta toda la suite de pruebas (Vitest)
npm run typecheck  # Verifica TypeScript sin emitir archivos
npm run lint       # Auditoría ESLint
npm run build      # Compila bundle de producción
```

---

## Configuración Rápida de Supabase (Fase 2)

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com) y abre **SQL Editor**.
2. Ejecuta completo [`supabase/schema.sql`](./supabase/schema.sql) y después [`supabase/seed.sql`](./supabase/seed.sql).
3. Inserta los correos autorizados de administrador en `public.admin_emails` (y crea sus cuentas en **Authentication → Users → Add user** con *Auto Confirm User* activo):
   ```sql
   INSERT INTO public.admin_emails (email)
   VALUES ('correo_novia@ejemplo.com'), ('tu_correo@ejemplo.com')
   ON CONFLICT DO NOTHING;
   ```
4. Copia `.env.example` a `.env.local` (ignorado por Git) y configura las mismas 4 variables en **Netlify → Environment variables**:
   * `NEXT_PUBLIC_SUPABASE_URL`
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   * `SUPABASE_SERVICE_ROLE_KEY` *(solo servidor — nunca exponer como `NEXT_PUBLIC_`)*
   * `ADMIN_ALLOWED_EMAILS=correo_novia@ejemplo.com,tu_correo@ejemplo.com`

---

## Configuración Rápida de Google Calendar (Fase 3)

1. En [Google Cloud Console](https://console.cloud.google.com) habilita **Google Calendar API** y crea una **Service Account** con llave JSON.
2. En el Google Calendar de tu novia (*Configuración y uso compartido → Compartir con determinadas personas*), agrega el `client_email` de la Service Account con permiso **Hacer cambios en eventos**.
3. Agrega estas 3 variables en `.env.local` y en **Netlify → Environment variables** *(solo servidor)*:
   * `GOOGLE_CALENDAR_IDS=correo_calendario@gmail.com`
   * `GOOGLE_SERVICE_ACCOUNT_EMAIL=...@....iam.gserviceaccount.com`
   * `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"`
