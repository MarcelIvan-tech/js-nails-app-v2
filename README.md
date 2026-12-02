# JS Nails — Cotizador Digital & Agenda Oficial (v2)

Aplicación web interactiva de cotización y agenda en tiempo real para **JS Nails**, diseñada con identidad gótica oscura (Obsidiana + Lila Metálico + Plata), optimizada para móviles a 60 FPS y construida como arquitectura Full-Stack progresiva.

---

## Arquitectura en 3 Fases

1. **Fase 1 (Actual — En vivo):**
   * Migración de HTML monolítico a **Next.js (App Router) + TypeScript + Tailwind CSS compilado**.
   * Sistema de diseño propio en [`DESIGN.md`](./DESIGN.md) con marco SVG HD, alas de murciélago animadas por GPU (`transform` únicamente + `prefers-reduced-motion`), tarjetas ataúd (`clip-path`) y tipografía vía `next/font/google` (`UnifrakturMaguntia`, `Cinzel`, `Plus Jakarta Sans`).
   * Catálogo oficial tipado con **54 conceptos** y **4 formas de punta incluidas ($0 MXN)**.
   * Motor determinista de agenda en zona horaria fija **`America/Mexico_City`** (Lunes–Viernes por defecto, 3 turnos diarios `10:00 AM` / `1:00 PM` / `5:00 PM`, bloques de `2.5 hrs`, mínimo `3 hrs` de anticipación el mismo día y `60 días` de horizonte).
   * Validación antispam de cliente y envío directo codificado hacia WhatsApp oficial (`+52 271 104 5293`).
2. **Fase 2 (Siguiente):**
   * Base de datos **Supabase (PostgreSQL + RLS + Auth + Storage)**.
   * Panel privado `/admin` mobile-first (citas pendientes, confirmar anticipo de `$50 MXN`, editar catálogo/precios, habilitar Sábado/Domingo y turnos, galería).
   * Exportación exclusiva para Admin de Ticket y Calendario en **PNG HD (2x)** sin datos privados de clientas.
3. **Fase 3 (Siguiente):**
   * Sincronización en tiempo real con **Google Calendar API** (`FreeBusy` para mostrar ocupados en rojo con 100% de privacidad + creación/cancelación automática de eventos al confirmar anticipo).
   * Flujo inteligente de WhatsApp con folio único `#JSN-XXX` y confirmaciones/recordatorios en 1 clic desde `/admin`.

---

## Stack Tecnológico

* **Frontend & API:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `lucide-react`
* **Testing:** Vitest, `@testing-library/react`, `jsdom`
* **Backend & DB (Fases 2–3):** Supabase (PostgreSQL + Auth + Storage), Google Calendar API
* **Deploy:** GitHub + Netlify (`@netlify/plugin-nextjs`)

---

## Comandos Locales

```bash
npm install
npm run dev        # Servidor de desarrollo en http://localhost:3000
npm test           # Ejecuta la suite de pruebas (Vitest)
npm run typecheck  # Verifica TypeScript sin emitir archivos
npm run lint       # Auditoría ESLint
npm run build      # Compila bundle de producción
```

---

## Variables de Entorno y Seguridad

Copia `.env.example` a `.env.local` (ignorado por Git):

* En Fase 1 solo se usa `NEXT_PUBLIC_STUDIO_WHATSAPP` (opcional, por defecto `522711045293`).
* Todas las llaves privadas de Supabase (`SUPABASE_SERVICE_ROLE_KEY`) y Google Calendar (`GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`) viven únicamente en `.env.local` y en las variables de entorno del servidor en Netlify.

---

## Despliegue en Netlify desde GitHub

1. Sube este repositorio a tu cuenta de GitHub (`git remote add origin ...` y `git push -u origin main`).
2. En Netlify, selecciona **Add new site → Import an existing project → GitHub** y elige tu repo.
3. Netlify leerá automáticamente [`netlify.toml`](./netlify.toml) (`npm run build` + `.next`) y publicará cada `git push` con HTTPS gratuito.
