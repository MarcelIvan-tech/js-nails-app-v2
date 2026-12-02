-- ============================================================================
-- JS Nails v2 — PostgreSQL + RLS Schema for Supabase
-- Run this script in the Supabase SQL Editor before running supabase/seed.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Admin Allowlist Table (no public access)
CREATE TABLE IF NOT EXISTS public.admin_emails (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT admin_emails_lowercase CHECK (email = lower(email))
);

ALTER TABLE public.admin_emails ENABLE ROW LEVEL SECURITY;

-- Fail-closed helper function used by all RLS policies
CREATE OR REPLACE FUNCTION public.is_js_nails_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_emails
    WHERE email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Shared updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 2. Catalog Services Table (54 official concepts + admin custom additions)
CREATE TABLE IF NOT EXISTS public.services (
  code TEXT PRIMARY KEY,
  step TEXT NOT NULL CHECK (
    step IN ('base_natural', 'base_extension', 'base_presson', 'retiro', 'decor')
  ),
  category TEXT NULL CHECK (
    category IS NULL OR category IN ('natural', 'softgel', 'acrilico', 'polygel', 'presson')
  ),
  sub_category TEXT NULL CHECK (
    sub_category IS NULL OR sub_category IN ('efectos', 'charms', 'stickers', 'relieve', 'art')
  ),
  pricing_mode TEXT NOT NULL DEFAULT 'fixed' CHECK (pricing_mode IN ('fixed', 'per_unit')),
  name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  unit TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon_key TEXT NOT NULL DEFAULT 'sparkles',
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_services_updated_at ON public.services;
CREATE TRIGGER trg_services_updated_at
  BEFORE UPDATE ON public.services
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active services" ON public.services;
CREATE POLICY "Public can read active services"
  ON public.services
  FOR SELECT
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Admins manage all services" ON public.services;
CREATE POLICY "Admins manage all services"
  ON public.services
  FOR ALL
  USING (public.is_js_nails_admin())
  WITH CHECK (public.is_js_nails_admin());

-- 3. Studio Settings Singleton Table (id = 1)
CREATE TABLE IF NOT EXISTS public.studio_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  working_days INTEGER[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5],
  time_slots TEXT[] NOT NULL DEFAULT ARRAY['10:00', '13:00', '17:00'],
  slot_duration_minutes INTEGER NOT NULL DEFAULT 150 CHECK (slot_duration_minutes BETWEEN 30 AND 480),
  min_lead_hours INTEGER NOT NULL DEFAULT 3 CHECK (min_lead_hours BETWEEN 0 AND 72),
  booking_horizon_days INTEGER NOT NULL DEFAULT 60 CHECK (booking_horizon_days BETWEEN 7 AND 180),
  deposit_amount INTEGER NOT NULL DEFAULT 50 CHECK (deposit_amount >= 0),
  whatsapp_phone TEXT NOT NULL DEFAULT '522711045293',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_studio_settings_updated_at ON public.studio_settings;
CREATE TRIGGER trg_studio_settings_updated_at
  BEFORE UPDATE ON public.studio_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.studio_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read studio settings" ON public.studio_settings;
CREATE POLICY "Public can read studio settings"
  ON public.studio_settings
  FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Admins manage studio settings" ON public.studio_settings;
CREATE POLICY "Admins manage studio settings"
  ON public.studio_settings
  FOR ALL
  USING (public.is_js_nails_admin())
  WITH CHECK (public.is_js_nails_admin());

-- 4. Blocked Dates / Specific Time Slots (Admin-only RLS; server exposes zero-PII date/time)
CREATE TABLE IF NOT EXISTS public.blocked_dates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  time_slot TEXT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT blocked_dates_unique_date_slot UNIQUE NULLS NOT DISTINCT (date, time_slot)
);

ALTER TABLE public.blocked_dates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage blocked dates" ON public.blocked_dates;
CREATE POLICY "Admins manage blocked dates"
  ON public.blocked_dates
  FOR ALL
  USING (public.is_js_nails_admin())
  WITH CHECK (public.is_js_nails_admin());

-- 5. Appointments Table (Admin-only RLS; public inserts go through validated server API)
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folio_seq BIGINT GENERATED ALWAYS AS IDENTITY,
  folio TEXT GENERATED ALWAYS AS ('JSN-' || lpad(folio_seq::TEXT, 3, '0')) STORED UNIQUE,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  appointment_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 150 CHECK (duration_minutes BETWEEN 30 AND 480),
  status TEXT NOT NULL DEFAULT 'pending_deposit' CHECK (
    status IN ('pending_deposit', 'confirmed', 'completed', 'cancelled')
  ),
  breakdown_json JSONB NOT NULL,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  deposit_amount INTEGER NOT NULL CHECK (deposit_amount >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  balance INTEGER NOT NULL CHECK (balance >= 0),
  google_event_id TEXT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevents double-confirming two clients into the exact same date & time slot
CREATE UNIQUE INDEX IF NOT EXISTS appointments_unique_confirmed_slot
  ON public.appointments (appointment_date, time_slot)
  WHERE status = 'confirmed';

CREATE INDEX IF NOT EXISTS appointments_date_status_idx
  ON public.appointments (appointment_date, status);

DROP TRIGGER IF EXISTS trg_appointments_updated_at ON public.appointments;
CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage all appointments" ON public.appointments;
CREATE POLICY "Admins manage all appointments"
  ON public.appointments
  FOR ALL
  USING (public.is_js_nails_admin())
  WITH CHECK (public.is_js_nails_admin());

-- 6. Gallery Photos Table (Public Showcase + Admin uploads)
CREATE TABLE IF NOT EXISTS public.gallery_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url TEXT NOT NULL,
  storage_path TEXT NULL,
  caption TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read visible gallery photos" ON public.gallery_photos;
CREATE POLICY "Public can read visible gallery photos"
  ON public.gallery_photos
  FOR SELECT
  USING (is_visible = TRUE);

DROP POLICY IF EXISTS "Admins manage gallery photos" ON public.gallery_photos;
CREATE POLICY "Admins manage gallery photos"
  ON public.gallery_photos
  FOR ALL
  USING (public.is_js_nails_admin())
  WITH CHECK (public.is_js_nails_admin());

-- 7. Supabase Storage Bucket for Gallery Uploads
INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read gallery bucket" ON storage.objects;
CREATE POLICY "Public read gallery bucket"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'gallery');

DROP POLICY IF EXISTS "Admins upload gallery bucket" ON storage.objects;
CREATE POLICY "Admins upload gallery bucket"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'gallery' AND public.is_js_nails_admin());

DROP POLICY IF EXISTS "Admins update gallery bucket" ON storage.objects;
CREATE POLICY "Admins update gallery bucket"
  ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'gallery' AND public.is_js_nails_admin());

DROP POLICY IF EXISTS "Admins delete gallery bucket" ON storage.objects;
CREATE POLICY "Admins delete gallery bucket"
  ON storage.objects
  FOR DELETE
  USING (bucket_id = 'gallery' AND public.is_js_nails_admin());
