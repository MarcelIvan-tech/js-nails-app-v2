# JS Nails v2 — Registro Completo de Sesión & Handoff para Continuar

**Fecha de corte:** 2026-12-01  
**Repositorio local:** `C:\Users\WinterOS\.gemini\antigravity\scratch\js-nails-v2`  
**GitHub remoto:** `https://github.com/MarcelIvan-tech/js-nails-app-v2` (rama `main`, último código en `493ed64`, Netlify deploy configurado)  
**Estado funcional:** Fases 1, 2 y 3 implementadas, auditadas y verificadas (`npx vitest run`: **11 archivos / 63 pruebas OK**, `tsc --noEmit`: 0 errores, `npm run lint`: 0 errores/warnings, `next build`: exit 0).

---

## 1. Hallazgos Diagnósticos en Vivo (para resolver al inicio de la siguiente sesión)

De las capturas enviadas al final de la sesión se detectaron **2 causas puntuales** en el entorno vivo de Netlify:

1. **Error `"No se pudo verificar disponibilidad de agenda"` en Calendario y al agendar (`503`):**
   - En la captura de Netlify (`Environment variables`), la variable `SUPABASE_SERVICE_ROLE_KEY` quedó guardada con un carácter faltante / espacio en medio (`sb_secret_...`), provocando que Supabase rechace la consulta de servidor en SSR y `POST /api/appointments` (el mecanismo fail-closed protegió la agenda en vez de mostrarla abierta por error).
   - **Acción al retomar (30 seg):** En Supabase → `Settings → API Keys` → generar/rotar una nueva **Secret key** (también por seguridad tras haber salido en captura), pegarla limpia sin espacios en Netlify `SUPABASE_SERVICE_ROLE_KEY` y pulsar **Trigger deploy → Deploy site**.
2. **Notificación toast cortada/tapada y rediseño visual completo:**
   - La notificación flotante (`top-20 z-50` en `CotizadorApp.tsx`) queda debajo o pegada al header sticky (`GothicFrame.tsx` `z-40`), y el diseño visual actual será reemplazado usando **Google Flow (`Nano Banana 2 / Pro`)** tomando como referencia el nuevo concepto gótico subido por el usuario (`media_1796189239705_4433bb50.jpg`).

---

## 2. Roadmap Acordado para la Próxima Sesión

### Prioridad 1 — Rediseño Visual Gótico de Autor con `google-flow` (Nano Banana 2 / Pro)
- **Skill disponible:** `C:\Users\WinterOS\.gemini\config\skills\google-flow\SKILL.md` + `design-md`, `redesign-skill`, `impeccable-design-polish`, `ui-animation`.
- **Concepto visual aprobado (`media_1796189239705_4433bb50.jpg`):**
  - **Marco ornamental grabado en plata/blanco** en las 4 orillas (alas de murciélago en cabecera y base, telarañas en esquinas, calaveras laterales) sobre fondo damasco victoriano oscuro.
  - **Ilustraciones estilo grabado / etching blanco y negro** dentro de las tarjetas ataúd:
    - Paso 01 (Puntas): dedos con silueta grabada (`Almendra`, `Cuadrada`, `Estilete`, `Coffin`) y checkmark arriba.
    - Paso 02 (Uña Natural / Servicios): ilustraciones grabadas de manos/aplicación en tarjeta ataúd.
    - Paso 03 (Retiro Previo): ilustraciones grabadas en tarjeta ataúd.
  - **Encabezados en tipografía Blackletter/gótica fiel** (`JS Nails` sticky centrado en las alas superiores).
  - **Barra inferior ornamental gótica** (`COTIZAR MI SET / TOTAL: $0 MXN`) sin tapar notificaciones ni contenido; elevar toasts por encima del header sticky (`z-[70]`).

### Prioridad 2 — Conectar Google Calendar en Vivo + Ejecución QA (`docs/QA_TEST_PLAN.md`)
- Configurar las 3 variables de Google Calendar (`GOOGLE_CALENDAR_IDS`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`) en Netlify y compartir el calendario de la administradora con la Service Account.
- Ejecutar la matriz de **24 casos de prueba (`TC-01` a `TC-24`)** en [`docs/QA_TEST_PLAN.md`](./QA_TEST_PLAN.md) incluyendo prueba manual de `AdminPngExporter` en PC y celular.

---

## 3. Inventario Completo de Scripts, Archivos y Arquitectura

### A. Base de Datos y Esquema (`supabase/`)
- `supabase/schema.sql`: 6 tablas con RLS estricto (`admin_emails`, `services`, `studio_settings`, `blocked_dates`, `appointments` con folio automático `#JSN-XXX` e índice único parcial `appointments_unique_confirmed_slot`, `gallery_photos`), función `is_js_nails_admin()` y bucket Storage `gallery`.
- `supabase/seed.sql`: siembra los **54 servicios oficiales**, configuración inicial (`Lun–Vie`, `10:00`/`13:00`/`17:00`, bloques `150` min / `2.5h`, anticipación `3h`, horizonte `60d`, anticipo `$50 MXN`, WhatsApp `522711045293`), 9 fotos iniciales y correos de administrador autorizados (ej. `admin1@ejemplo.com`, `admin2@ejemplo.com`).

### B. Lógica Backend, Seguridad y Motores (`src/lib/`)
- `src/lib/types.ts`: contratos TypeScript globales (`ServiceItem`, `QuoteSummary`, `StudioSettings`, `AppointmentRecord`, `DayAvailability`, etc.).
- `src/lib/catalog.ts`: catálogo oficial tipado con los 54 servicios y 4 puntas a `$0 MXN`.
- `src/lib/quote-reducer.ts`: estado centralizado `useReducer` con `RESET_ALL`, toggle limpio de base sin perder extras y sincronización de largos `#1–#8`.
- `src/lib/pricing.ts`: cálculo de totales, anticipo `$50` (`Math.min(cap, total)`), mensajes de WhatsApp (cliente + folio, confirmación Admin, recordatorio Admin) con lookup seguro (`Object.hasOwn`).
- `src/lib/validation.ts`: normalización de teléfono México 10 dígitos, validación antispam de nombres, validación de fechas/horas calendario (`isValidCalendarDate`, `isValidTime24`) y pasos.
- `src/lib/availability.ts`: motor determinista `America/Mexico_City` (`UTC-06:00`), regla de 3 horas mismo día y traslapes.
- `src/lib/admin-auth.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin-guard.ts`: autenticación SSR fail-closed por lista blanca `ADMIN_ALLOWED_EMAILS` y validación JWT `getUser()`.
- `src/lib/google-calendar.ts`: cliente REST sin dependencias pesadas (`node:crypto` JWT RS256 + `fetch()`), caché de token con desalojo `401`, timeout `10s`, segmentación `<=60d` para `FreeBusy`, creación en morado (`colorId: '3'`) y eliminación de eventos.
- `src/lib/studio-data.ts`: cargador `loadPublicStudioBootstrap` (Supabase + Google `FreeBusy`, con bandera `availabilityUnavailable`) y handlers `handleGetAvailability` / `handlePostAppointment`.
- `src/lib/admin-api.ts`: lógica CRUD de los 4 módulos Admin con comparación atómica de estado en confirmaciones, mapeo `23505 -> 409`, y rollback DB↔Google Calendar.
- `src/lib/png-export.ts`: `getWeekDaysWindow` + `exportElementToPngHd` (`html-to-image` a 2x HD).

### C. Endpoints API Next.js App Router (`src/app/api/`)
- Públicos: `GET /api/availability`, `POST /api/appointments`.
- Auth: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`.
- Admin protegidos (`requireAdminSession()` obligatorio):
  - `GET/POST /api/admin/appointments`, `PATCH /api/admin/appointments/[id]`
  - `GET/POST /api/admin/services`, `PATCH /api/admin/services/[code]`
  - `GET/PUT /api/admin/schedule`, `POST /api/admin/blocked-dates`, `DELETE /api/admin/blocked-dates/[id]`
  - `GET/POST /api/admin/gallery`, `PATCH/DELETE /api/admin/gallery/[id]`

### D. Interfaz Pública, Exportación PNG y Panel Admin (`src/app/` y `src/components/`)
- Páginas: `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/admin/login/page.tsx`, `src/app/admin/(protected)/layout.tsx`, `src/app/admin/(protected)/page.tsx`.
- Cotizador: `CotizadorApp.tsx`, `GothicFrame.tsx`, `CoffinCard.tsx`, `BatParticles.tsx`, `ServiceIcon.tsx`, `StepShapeSelector.tsx`, `StepBaseService.tsx`, `StepRetiro.tsx`, `StepDecorations.tsx`, `StepBookingCalendar.tsx`, `MobileFloatingBar.tsx`, `SocialShowcase.tsx`, `AdminPngExporter.tsx` (Ticket + Calendario Semanal/Mensual 0% PII).
- Admin: `AdminLoginForm.tsx`, `AdminDashboard.tsx`, `AdminAppointmentsTab.tsx`, `AdminCatalogTab.tsx`, `AdminScheduleTab.tsx`, `AdminGalleryConfigTab.tsx`.

### E. Suite de Pruebas Automatizadas (`tests/` — 11 archivos, 63 pruebas)
- `tests/availability.test.ts` (6)
- `tests/pricing-and-validation.test.ts` (10)
- `tests/schema-seed-consistency.test.ts` (2)
- `tests/admin-auth-security.test.ts` (7)
- `tests/appointments-and-availability-api.test.ts` (5)
- `tests/admin-api-routes.test.ts` (4)
- `tests/security-hardening.test.ts` (5)
- `tests/google-calendar-sync.test.ts` (8)
- `tests/admin-ui-and-png.test.tsx` (4)
- `tests/admin-dashboard.test.tsx` (2)
- `tests/cotizador-ui.test.tsx` (10)

### F. Registro Cronológico de Commits (`main`)
- `971bf00` Initial commit from Create Next App
- `697980e` chore: scaffold Next.js app, design tokens, optimized assets and Netlify config
- `b330c65` feat: add typed 54-item catalog, pricing engine and anti-spam validators
- `0204d77` feat: add America/Mexico_City availability engine with 3h lead time and overlap checks
- `b6dc7f8` feat: add HD animated gothic frame, sticky JS Nails header, coffin card and bat particles
- `72f66e2` feat: implement 5-step gothic cotizador, interactive booking calendar and unified state
- `780aee4` chore: polish gothic UI, add portfolio README and verify Phase 1 production build
- `42f50e6` fix: address Phase 1 code review findings
- `50d74a4` chore: install supabase ssr and html-to-image for phase 2
- `9cc646e` feat(db): add supabase schema with RLS and 54-service seed
- `68874fe` feat(auth): add fail-closed admin auth guard and login/logout routes
- `bffde1c` feat(api): add dynamic catalog loader, zero-PII availability and appointment booking APIs
- `729f4ae` feat(admin-api): add protected CRUD routes for appointments, catalog, schedule and gallery
- `1685ed5` feat(ui): wire dynamic catalog, admin session bar, booking persistence and admin-only HD PNG exports
- `d3243b4` feat(admin): add mobile-first admin login and 4-module management dashboard
- `bd6e26c` docs: update README with Phase 2 Supabase, Admin and PNG architecture
- `f752ca7` fix(security): harden prototype lookup, DB fail-closed availability, empty workingDays and bounds
- `9b0fa79` fix(booking): prevent async popup block on WhatsApp and show inline booking feedback
- `c053d99` feat(gcal): add zero-dependency Google Calendar Service Account client
- `e7cf552` feat(gcal): merge real-time Google Calendar FreeBusy into availability and booking
- `6cbd321` feat(gcal): sync Admin confirm, cancel and manual bookings with Google Calendar
- `d81c4b1` docs(qa): add formal QA Test Plan matrix and Phase 3 Google Calendar docs
- `493ed64` fix(gcal): chunk FreeBusy queries <=60d, harden concurrent confirm rollback and SSR fail-closed
