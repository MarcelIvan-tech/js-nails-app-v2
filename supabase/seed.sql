-- ============================================================================
-- JS Nails v2 — Initial Official Seed (54 Services, Settings, Gallery & Admins)
-- Run after supabase/schema.sql. Safe to re-run (idempotent ON CONFLICT).
-- ============================================================================

-- 1. Default Studio Settings (Mon-Fri open, Sat/Sun closed, 10:00/13:00/17:00, 2.5h, 3h lead)
INSERT INTO public.studio_settings (
  id, working_days, time_slots, slot_duration_minutes, min_lead_hours, booking_horizon_days, deposit_amount, whatsapp_phone
) VALUES (
  1, ARRAY[1, 2, 3, 4, 5], ARRAY['10:00', '13:00', '17:00'], 150, 3, 60, 50, '522711045293'
) ON CONFLICT (id) DO NOTHING;

-- 2. Official 54 Services Catalog
INSERT INTO public.services (
  code, step, category, sub_category, pricing_mode, name, price, unit, description, icon_key, sort_order, is_active
) VALUES
  ('APL-001', 'base_natural', 'natural', NULL, 'fixed', 'Gel semipermanente', 150, 'Set completo', 'Incluye manicura combinada. Liso: 1 o varios tonos.', 'sparkles', 1, TRUE),
  ('APL-002', 'base_natural', 'natural', NULL, 'fixed', 'Kapping / Nivelación con Rubber', 200, 'Set completo', 'Incluye manicura combinada. Liso: 1 o varios tonos.', 'shield', 2, TRUE),
  ('APL-003', 'base_natural', 'natural', NULL, 'fixed', 'Baño de acrílico - Polygel', 230, 'Set completo', 'Incluye manicura combinada. Liso: 1 o varios tonos.', 'layers', 3, TRUE),
  ('EXT-001', 'base_extension', 'softgel', NULL, 'fixed', 'Soft Gel con Refuerzo - Largo #1', 200, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'feather', 4, TRUE),
  ('EXT-002', 'base_extension', 'softgel', NULL, 'fixed', 'Soft Gel con Refuerzo - Largo #2', 250, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'feather', 5, TRUE),
  ('EXT-003', 'base_extension', 'softgel', NULL, 'fixed', 'Soft Gel con Refuerzo - Largo #3', 300, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'feather', 6, TRUE),
  ('EXT-004', 'base_extension', 'softgel', NULL, 'fixed', 'Soft Gel con Refuerzo - Largo #4', 350, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'feather', 7, TRUE),
  ('EXT-005', 'base_extension', 'softgel', NULL, 'fixed', 'Soft Gel con Refuerzo - Largo #5', 400, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'feather', 8, TRUE),
  ('EXT-006', 'base_extension', 'softgel', NULL, 'fixed', 'Soft Gel con Refuerzo - Largo #6', 450, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'feather', 9, TRUE),
  ('EXT-007', 'base_extension', 'softgel', NULL, 'fixed', 'Soft Gel con Refuerzo - Largo #7', 500, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'feather', 10, TRUE),
  ('EXT-008', 'base_extension', 'softgel', NULL, 'fixed', 'Soft Gel con Refuerzo - Largo #8', 550, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'feather', 11, TRUE),
  ('EXT-009', 'base_extension', 'acrilico', NULL, 'fixed', 'Uñas Acrílicas - Largo #1', 280, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'gem', 12, TRUE),
  ('EXT-010', 'base_extension', 'acrilico', NULL, 'fixed', 'Uñas Acrílicas - Largo #2', 330, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'gem', 13, TRUE),
  ('EXT-011', 'base_extension', 'acrilico', NULL, 'fixed', 'Uñas Acrílicas - Largo #3', 380, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'gem', 14, TRUE),
  ('EXT-012', 'base_extension', 'acrilico', NULL, 'fixed', 'Uñas Acrílicas - Largo #4', 430, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'gem', 15, TRUE),
  ('EXT-013', 'base_extension', 'acrilico', NULL, 'fixed', 'Uñas Acrílicas - Largo #5', 480, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'gem', 16, TRUE),
  ('EXT-014', 'base_extension', 'acrilico', NULL, 'fixed', 'Uñas Acrílicas - Largo #6', 530, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'gem', 17, TRUE),
  ('EXT-015', 'base_extension', 'acrilico', NULL, 'fixed', 'Uñas Acrílicas - Largo #7', 580, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'gem', 18, TRUE),
  ('EXT-016', 'base_extension', 'acrilico', NULL, 'fixed', 'Uñas Acrílicas - Largo #8', 630, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'gem', 19, TRUE),
  ('EXT-017', 'base_extension', 'polygel', NULL, 'fixed', 'Polygel - Largo #1', 250, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'wand', 20, TRUE),
  ('EXT-018', 'base_extension', 'polygel', NULL, 'fixed', 'Polygel - Largo #2', 300, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'wand', 21, TRUE),
  ('EXT-019', 'base_extension', 'polygel', NULL, 'fixed', 'Polygel - Largo #3', 350, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'wand', 22, TRUE),
  ('EXT-020', 'base_extension', 'polygel', NULL, 'fixed', 'Polygel - Largo #4', 400, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'wand', 23, TRUE),
  ('EXT-021', 'base_extension', 'polygel', NULL, 'fixed', 'Polygel - Largo #5', 450, 'Set completo', 'Liso: 1 o varios tonos. Base según largo.', 'wand', 24, TRUE),
  ('EXT-022', 'base_extension', 'polygel', NULL, 'fixed', 'Polygel - Largo #6', 500, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'wand', 25, TRUE),
  ('EXT-023', 'base_extension', 'polygel', NULL, 'fixed', 'Polygel - Largo #7', 550, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'wand', 26, TRUE),
  ('EXT-024', 'base_extension', 'polygel', NULL, 'fixed', 'Polygel - Largo #8', 600, 'Set completo', 'Liso: 1 o varios tonos. Consecutivo +$50 por nivel.', 'wand', 27, TRUE),
  ('EXT-025', 'base_presson', 'presson', NULL, 'fixed', 'Kits de Press On - Cortas', 250, 'Set completo', 'Liso: 1 o varios tonos. El diseño se cotiza aparte.', 'package', 28, TRUE),
  ('EXT-026', 'base_presson', 'presson', NULL, 'fixed', 'Kits de Press On - Medianas', 350, 'Set completo', 'Liso: 1 o varios tonos. El diseño se cotiza aparte.', 'package', 29, TRUE),
  ('EXT-027', 'base_presson', 'presson', NULL, 'fixed', 'Kits de Press On - Largas', 450, 'Set completo', 'Liso: 1 o varios tonos. El diseño se cotiza aparte.', 'package', 30, TRUE),
  ('RET-000', 'retiro', NULL, NULL, 'fixed', 'Ninguno / Sin retiro', 0, 'Servicio', 'Sin costo de retiro previo.', 'ban', 31, TRUE),
  ('RET-001', 'retiro', NULL, NULL, 'fixed', 'Retiro de gel', 50, 'Servicio', 'Retiro seguro de esmalte en gel con técnica cuidadosa.', 'sparkles', 32, TRUE),
  ('RET-002', 'retiro', NULL, NULL, 'fixed', 'Retiro de acrílico (aplica mismo precio para polygel)', 100, 'Servicio', 'Retiro profesional de acrílico o polygel protegiendo la uña natural.', 'shield', 33, TRUE),
  ('DEC-001', 'decor', NULL, 'efectos', 'per_unit', 'Efectos en polvo (cromado, aurora, perla)', 5, 'Por uña', 'Efecto cromado espejo, aurora boreal o perla tornasol.', 'wand', 34, TRUE),
  ('DEC-002', 'decor', NULL, 'efectos', 'per_unit', 'Efecto ojo de gato (Cat Eye)', 5, 'Por uña', 'Acabado magnético reflectivo 9D / Velvet.', 'eye', 35, TRUE),
  ('DEC-003', 'decor', NULL, 'efectos', 'per_unit', 'Efecto azúcar o glitter', 5, 'Por uña', 'Texturizado escarchado efecto azúcar o destello glitter.', 'sparkles', 36, TRUE),
  ('DEC-004', 'decor', NULL, 'efectos', 'per_unit', 'Francés (French)', 7, 'Por uña', 'Punta francesa clásica, curva, diagonal o doble línea.', 'paintbrush', 37, TRUE),
  ('DEC-005', 'decor', NULL, 'efectos', 'per_unit', 'Efecto degradado / Ombré', 6, 'Por uña', 'Difuminado suave de color estilo ombré o degradado.', 'sliders', 38, TRUE),
  ('DEC-006', 'decor', NULL, 'efectos', 'per_unit', 'Efecto blooming', 5, 'Por uña', 'Efecto acuarela / dispersión con gel blooming.', 'droplet', 39, TRUE),
  ('DEC-007', 'decor', NULL, 'efectos', 'per_unit', 'Efecto corazón de cat eye', 20, 'Por uña / diseño', 'Diseño especial magnético cat eye con forma de corazón.', 'heart', 40, TRUE),
  ('DEC-008', 'decor', NULL, 'charms', 'per_unit', 'Par de charms chicos', 25, 'El par', 'Incluye 2 piezas de pedrería o dijes chicos adheridos con gel.', 'shapes', 41, TRUE),
  ('DEC-009', 'decor', NULL, 'charms', 'per_unit', 'Par de charms grandes', 50, 'El par', 'Incluye 2 piezas de pedrería o charms grandes de lujo.', 'crown', 42, TRUE),
  ('DEC-010', 'decor', NULL, 'charms', 'per_unit', 'Charm independiente / pieza suelta', 25, 'Por pieza', '1 pieza suelta a elección del catálogo disponible.', 'gem', 43, TRUE),
  ('DEC-011', 'decor', NULL, 'charms', 'per_unit', 'Piedritas Circulares (5 piezas)', 1, 'Paquete de 5 piezas', 'Paquete de 5 cristales o piedritas circulares adheridas con gel.', 'circle-dot', 44, TRUE),
  ('DEC-012', 'decor', NULL, 'charms', 'per_unit', 'Piedritas Picos', 1, 'Por pieza', 'Cristal o piedra en forma de cono / pico por unidad.', 'triangle', 45, TRUE),
  ('DEC-013', 'decor', NULL, 'charms', 'per_unit', 'Piercings', 20, 'Por pieza', 'Perforación y colocación de aro o piercing decorativo.', 'circle', 46, TRUE),
  ('DEC-014', 'decor', NULL, 'charms', 'per_unit', 'Cadena', 4, 'Por uña', 'Detalle decorativo con cadena metálica por uña.', 'link', 47, TRUE),
  ('DEC-015', 'decor', NULL, 'stickers', 'per_unit', 'Stickers - Chicos', 5, 'Por pieza / uña', 'Sticker adhesivo tamaño chico aplicado y sellado con top coat.', 'stamp', 48, TRUE),
  ('DEC-016', 'decor', NULL, 'stickers', 'per_unit', 'Stickers - Grandes', 10, 'Por pieza / uña', 'Sticker adhesivo tamaño grande aplicado y sellado con top coat.', 'image', 49, TRUE),
  ('DEC-017', 'decor', NULL, 'relieve', 'per_unit', 'Efectos en relieve 3D - Sencillos', 5, 'Por uña / pieza', 'Gotas, conchas, líneas con textura o relieve sutil.', 'waves', 50, TRUE),
  ('DEC-018', 'decor', NULL, 'relieve', 'per_unit', 'Efectos en relieve 3D - Elaborados / figuras', 20, 'Por uña / pieza', 'Figuras esculpidas 3D: lazos, ositos, flores o relieves complejos.', 'box', 51, TRUE),
  ('DEC-019', 'decor', NULL, 'art', 'per_unit', 'Nail Art - Sencillo (estrellas, figuras básicas)', 10, 'Por uña', 'Estrellas, ondas, fuego, trazos abstractos (no realista).', 'star', 52, TRUE),
  ('DEC-020', 'decor', NULL, 'art', 'per_unit', 'Nail Art - Realista pequeño', 25, 'Por diseño / uña', 'Diseño realista en zona media o parcial de la uña a mano alzada.', 'palette', 53, TRUE),
  ('DEC-021', 'decor', NULL, 'art', 'per_unit', 'Nail Art - Realista grande', 70, 'Por diseño / uña', 'Ilustración artística realista que cubre toda la uña.', 'brush', 54, TRUE)
ON CONFLICT (code) DO NOTHING;

-- 3. Initial Gallery Photos (Migrated Instagram Showcase)
INSERT INTO public.gallery_photos (id, image_url, storage_path, caption, sort_order, is_visible)
SELECT v.id::uuid, v.image_url, NULL, v.caption, v.sort_order, TRUE
FROM (VALUES
  ('00000000-0000-4000-8000-000000000001', '/assets/instagram/post-1.webp', 'Set JS Nails #1', 1),
  ('00000000-0000-4000-8000-000000000002', '/assets/instagram/post-2.webp', 'Set JS Nails #2', 2),
  ('00000000-0000-4000-8000-000000000003', '/assets/instagram/post-3.webp', 'Set JS Nails #3', 3),
  ('00000000-0000-4000-8000-000000000004', '/assets/instagram/post-4.webp', 'Set JS Nails #4', 4),
  ('00000000-0000-4000-8000-000000000005', '/assets/instagram/post-5.webp', 'Set JS Nails #5', 5),
  ('00000000-0000-4000-8000-000000000006', '/assets/instagram/post-6.webp', 'Set JS Nails #6', 6),
  ('00000000-0000-4000-8000-000000000007', '/assets/instagram/post-7.webp', 'Set JS Nails #7', 7),
  ('00000000-0000-4000-8000-000000000008', '/assets/instagram/post-8.webp', 'Set JS Nails #8', 8),
  ('00000000-0000-4000-8000-000000000009', '/assets/instagram/post-9.webp', 'Set JS Nails #9', 9)
) AS v(id, image_url, caption, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.image_url = v.image_url);

-- 4. IMPORTANT: Add your 2 authorized admin emails below (lowercase) and run:
-- INSERT INTO public.admin_emails (email) VALUES ('novia@ejemplo.com'), ('tu_correo@ejemplo.com') ON CONFLICT DO NOTHING;
