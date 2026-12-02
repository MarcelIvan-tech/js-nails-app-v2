# JS Nails v2 — Phase 2 Implementation Plan (Supabase + Panel `/admin` + Admin-Only 2x PNG HD Exports)

**Workspace:** `C:\Users\WinterOS\.gemini\antigravity\scratch\js-nails-v2` (branch `main`, HEAD `42f50e6`)
**Spec:** `C:\Users\WinterOS\.gemini\antigravity\scratch\js-nails-v2\docs\superpowers\specs\2026-12-01-js-nails-v2-design.md`

## Global Constraints
- Brand name is **JS Nails** — NEVER use the word `"Studio"` in UI copy or WhatsApp messages.
- Timezone is **`America/Mexico_City`** (permanent UTC-06:00).
- Official WhatsApp default: `522711045293`. Fixed deposit default: `$50 MXN`.
- Default schedule: Mon–Fri open (`[1, 2, 3, 4, 5]`), Sat & Sun closed; time slots `["10:00", "13:00", "17:00"]`; block duration `150` min (2.5h); `min_lead_hours = 3`; `booking_horizon_days = 60`.
- **Fail-closed Admin Security:** Only emails in `ADMIN_ALLOWED_EMAILS` can log in, access `/admin`, call `/api/admin/*`, or see Admin-only UI. Empty/missing `ADMIN_ALLOWED_EMAILS` denies everyone.
- **Zero Public PII:** Neither `GET /api/availability`, public SSR props, nor Calendar PNG HD exports may ever contain `client_name`, `client_phone`, `notes`, `folio`, or `blocked_dates.reason`.
- **Graceful Local Fallback:** Public `/` continues functioning when Supabase env vars are absent.

## Ordered Steps
0. Install `@supabase/supabase-js`, `@supabase/ssr`, `html-to-image`; save plan doc; remove unused starter SVGs.
1. `supabase/schema.sql` & `supabase/seed.sql` + `tests/schema-seed-consistency.test.ts`.
2. Fail-closed admin auth (`src/lib/admin-auth.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin-guard.ts`, `/api/auth/{login,logout,session}`) + `tests/admin-auth-security.test.ts`.
3. Dynamic catalog, studio data loader (`src/lib/studio-data.ts`), `GET /api/availability`, `POST /api/appointments` + `tests/appointments-and-availability-api.test.ts`.
4. Protected Admin CRUD API routes (`/api/admin/appointments`, `/api/admin/services`, `/api/admin/schedule`, `/api/admin/blocked-dates`, `/api/admin/gallery`) + `tests/admin-api-routes.test.ts`.
5. Admin-only 2x HD PNG exports (`src/lib/png-export.ts`, `src/components/AdminPngExporter.tsx`) & Cotizador integration (`CotizadorApp`, `Step*`, `MobileFloatingBar`, `SocialShowcase`, `page.tsx`) + `tests/admin-ui-and-png.test.tsx`.
6. Mobile-first `/admin/login` and `/admin` 4-module dashboard + `tests/admin-dashboard.test.tsx`.
7. Full verification (`vitest`, `tsc`, `eslint`, `build`), whole-branch security & code review, `README.md` update, and user Supabase setup guide.
