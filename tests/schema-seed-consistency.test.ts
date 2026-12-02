import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { SERVICES_DATABASE } from '@/lib/catalog';

const rootDir = path.resolve(__dirname, '..');

describe('Supabase schema.sql y seed.sql — consistencia de catálogo y seguridad RLS', () => {
  it('schema.sql habilita RLS, función is_js_nails_admin y restricción única parcial de citas confirmadas', () => {
    const schemaPath = path.join(rootDir, 'supabase', 'schema.sql');
    expect(fs.existsSync(schemaPath)).toBe(true);
    const sql = fs.readFileSync(schemaPath, 'utf8');

    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.admin_emails');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.is_js_nails_admin()');
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('appointments_unique_confirmed_slot');
    expect(sql).toContain("WHERE status = 'confirmed'");
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.services');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.studio_settings');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.blocked_dates');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.appointments');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.gallery_photos');
  });

  it('seed.sql siembra los 54 códigos oficiales exactos y sus precios del catálogo', () => {
    const seedPath = path.join(rootDir, 'supabase', 'seed.sql');
    expect(fs.existsSync(seedPath)).toBe(true);
    const seed = fs.readFileSync(seedPath, 'utf8');

    const entries = Object.entries(SERVICES_DATABASE);
    expect(entries).toHaveLength(54);

    for (const [code, item] of entries) {
      expect(seed).toContain(`'${code}'`);
      expect(seed).toContain(`${item.price}`);
    }

    expect(seed).toContain("'522711045293'");
    expect(seed).toContain('150'); // slot_duration_minutes default 2.5 hrs
  });
});
