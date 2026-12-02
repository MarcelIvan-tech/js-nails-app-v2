import { AdminDashboard } from '@/components/admin/AdminDashboard';
import type { BlockedDateRow } from '@/components/admin/AdminScheduleTab';
import { SERVICES_DATABASE } from '@/lib/catalog';
import {
  DEFAULT_GALLERY_PHOTOS,
  DEFAULT_STUDIO_SETTINGS,
  type DbServiceRow,
  mapDbServiceRowToItem,
} from '@/lib/studio-data';
import { requireAdminSession } from '@/lib/supabase/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import type { AppointmentRecord, GalleryPhoto, StudioSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const guard = await requireAdminSession();
  if (!guard.ok) {
    return null;
  }

  const db = createSupabaseServiceClient();

  const [apptsRes, servicesRes, settingsRes, blockedRes, galleryRes] =
    await Promise.all([
      db
        .from('appointments')
        .select('*')
        .order('appointment_date', { ascending: true })
        .order('time_slot', { ascending: true }),
      db.from('services').select('*').order('sort_order', { ascending: true }),
      db.from('studio_settings').select('*').eq('id', 1).maybeSingle(),
      db
        .from('blocked_dates')
        .select('id, date, time_slot, reason')
        .order('date', { ascending: true }),
      db
        .from('gallery_photos')
        .select('id, image_url, storage_path, caption, sort_order, is_visible')
        .order('sort_order', { ascending: true }),
    ]);

  const initialAppointments: AppointmentRecord[] =
    (apptsRes.data as AppointmentRecord[] | null) ?? [];

  const initialServices =
    servicesRes.data && servicesRes.data.length > 0
      ? servicesRes.data.map((r) => mapDbServiceRowToItem(r as DbServiceRow))
      : Object.values(SERVICES_DATABASE);

  const settingsRow = settingsRes.data;
  const initialSettings: StudioSettings = settingsRow
    ? {
        workingDays:
          settingsRow.working_days ?? DEFAULT_STUDIO_SETTINGS.workingDays,
        timeSlots: settingsRow.time_slots ?? DEFAULT_STUDIO_SETTINGS.timeSlots,
        slotDurationMinutes:
          settingsRow.slot_duration_minutes ??
          DEFAULT_STUDIO_SETTINGS.slotDurationMinutes,
        minLeadHours:
          settingsRow.min_lead_hours ?? DEFAULT_STUDIO_SETTINGS.minLeadHours,
        bookingHorizonDays:
          settingsRow.booking_horizon_days ??
          DEFAULT_STUDIO_SETTINGS.bookingHorizonDays,
        timezone: 'America/Mexico_City',
        depositAmount:
          settingsRow.deposit_amount ?? DEFAULT_STUDIO_SETTINGS.depositAmount,
        whatsappPhone:
          settingsRow.whatsapp_phone ?? DEFAULT_STUDIO_SETTINGS.whatsappPhone,
      }
    : DEFAULT_STUDIO_SETTINGS;

  const initialBlockedDates: BlockedDateRow[] =
    (blockedRes.data as BlockedDateRow[] | null) ?? [];

  const initialGalleryPhotos: GalleryPhoto[] =
    galleryRes.data && galleryRes.data.length > 0
      ? galleryRes.data.map((g) => ({
          id: g.id,
          imageUrl: g.image_url,
          storagePath: g.storage_path,
          caption: g.caption ?? '',
          sortOrder: g.sort_order ?? 100,
          isVisible: Boolean(g.is_visible),
        }))
      : DEFAULT_GALLERY_PHOTOS;

  return (
    <AdminDashboard
      adminEmail={guard.user.email}
      initialAppointments={initialAppointments}
      initialServices={initialServices}
      initialSettings={initialSettings}
      initialBlockedDates={initialBlockedDates}
      initialGalleryPhotos={initialGalleryPhotos}
    />
  );
}
