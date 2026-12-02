import { NextResponse } from 'next/server';
import {
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from './admin-auth';
import {
  cdmxSlotStartUtcMs,
  computeDayAvailability,
  computeMonthAvailability,
  DEFAULT_SCHEDULE_CONFIG,
  getMexicoCityNow,
} from './availability';
import {
  FIXED_DEPOSIT_MXN,
  SERVICES_DATABASE,
  STUDIO_WHATSAPP,
} from './catalog';
import { calculateQuote } from './pricing';
import {
  fetchGoogleCalendarFreeBusy,
  isGoogleCalendarConfigured,
} from './google-calendar';
import { createSupabaseServiceClient } from './supabase/server';
import type {
  AppointmentBreakdown,
  BaseCategory,
  BlockedRule,
  BusyInterval,
  DecorFilterCategory,
  GalleryPhoto,
  ServiceItem,
  ServiceStep,
  ShapeId,
  StudioSettings,
} from './types';
import {
  isValidCalendarDate,
  isValidTime24,
  validateClientForm,
} from './validation';

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  ...DEFAULT_SCHEDULE_CONFIG,
  depositAmount: FIXED_DEPOSIT_MXN,
  whatsappPhone: STUDIO_WHATSAPP,
};

export const DEFAULT_GALLERY_PHOTOS: GalleryPhoto[] = Array.from(
  { length: 9 },
  (_, idx) => ({
    id: `default-${idx + 1}`,
    imageUrl: `/assets/instagram/post-${idx + 1}.webp`,
    storagePath: null,
    caption: `Set JS Nails #${idx + 1}`,
    sortOrder: idx + 1,
    isVisible: true,
  })
);

export interface DbServiceRow {
  code: string;
  step: ServiceStep;
  category: BaseCategory | null;
  sub_category: Exclude<DecorFilterCategory, 'all'> | null;
  pricing_mode: 'fixed' | 'per_unit';
  name: string;
  price: number;
  unit: string;
  description: string;
  icon_key: string;
  sort_order: number;
  is_active: boolean;
}

export function mapDbServiceRowToItem(row: DbServiceRow): ServiceItem {
  return {
    id: row.code,
    step: row.step,
    cat: row.category ?? undefined,
    catType: row.sub_category ?? undefined,
    pricingMode: row.pricing_mode,
    name: row.name,
    price: Number(row.price),
    unit: row.unit,
    desc: row.description ?? '',
    iconKey: row.icon_key || 'sparkles',
    sortOrder: row.sort_order,
    isActive: row.is_active,
  };
}

export function confirmedAppointmentsToBusyIntervals(
  rows: Array<{
    appointment_date: string;
    time_slot: string;
    duration_minutes: number;
  }>
): BusyInterval[] {
  return rows.map((row) => {
    const startMs = cdmxSlotStartUtcMs(row.appointment_date, row.time_slot);
    const durationMs = Math.max(30, Number(row.duration_minutes) || 150) * 60_000;
    return {
      startIso: new Date(startMs).toISOString(),
      endIso: new Date(startMs + durationMs).toISOString(),
    };
  });
}

export function mapDbSettingsRow(row: {
  working_days?: number[] | null;
  time_slots?: string[] | null;
  slot_duration_minutes?: number | null;
  min_lead_hours?: number | null;
  booking_horizon_days?: number | null;
  deposit_amount?: number | null;
  whatsapp_phone?: string | null;
} | null): StudioSettings {
  if (!row) return DEFAULT_STUDIO_SETTINGS;
  return {
    workingDays: Array.isArray(row.working_days)
      ? row.working_days
      : DEFAULT_STUDIO_SETTINGS.workingDays,
    timeSlots:
      Array.isArray(row.time_slots) && row.time_slots.length > 0
        ? row.time_slots
        : DEFAULT_STUDIO_SETTINGS.timeSlots,
    slotDurationMinutes:
      Number(row.slot_duration_minutes) ||
      DEFAULT_STUDIO_SETTINGS.slotDurationMinutes,
    minLeadHours:
      row.min_lead_hours !== null && row.min_lead_hours !== undefined
        ? Number(row.min_lead_hours)
        : DEFAULT_STUDIO_SETTINGS.minLeadHours,
    bookingHorizonDays:
      Number(row.booking_horizon_days) ||
      DEFAULT_STUDIO_SETTINGS.bookingHorizonDays,
    timezone: 'America/Mexico_City',
    depositAmount:
      row.deposit_amount !== null && row.deposit_amount !== undefined
        ? Number(row.deposit_amount)
        : DEFAULT_STUDIO_SETTINGS.depositAmount,
    whatsappPhone: row.whatsapp_phone?.trim() || DEFAULT_STUDIO_SETTINGS.whatsappPhone,
  };
}

export interface PublicStudioBootstrap {
  servicesCatalog: Record<string, ServiceItem>;
  studioSettings: StudioSettings;
  galleryPhotos: GalleryPhoto[];
  busyIntervals: BusyInterval[];
  blockedRules: BlockedRule[];
}

export interface LoadBootstrapOptions {
  throwOnDbError?: boolean;
  nowUtc?: Date;
  googleFreeBusyFetcher?:
    | ((timeMinIso: string, timeMaxIso: string) => Promise<BusyInterval[]>)
    | null;
}

export async function loadPublicStudioBootstrap(
  options?: LoadBootstrapOptions
): Promise<PublicStudioBootstrap> {
  const nowUtc = options?.nowUtc ?? new Date();
  const todayCdmx = getMexicoCityNow(nowUtc).dateStr;
  const windowStartMs = cdmxSlotStartUtcMs(todayCdmx, '00:00');
  const windowEndMs = windowStartMs + 185 * 24 * 60 * 60 * 1000;
  const gcalFetcher =
    options && 'googleFreeBusyFetcher' in options
      ? options.googleFreeBusyFetcher
      : isGoogleCalendarConfigured()
      ? (minIso: string, maxIso: string) =>
          fetchGoogleCalendarFreeBusy(minIso, maxIso)
      : null;

  const gcalPromise: Promise<BusyInterval[]> = gcalFetcher
    ? gcalFetcher(
        new Date(windowStartMs).toISOString(),
        new Date(windowEndMs).toISOString()
      )
    : Promise.resolve([]);

  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
    try {
      const gcalBusy = await gcalPromise;
      return {
        servicesCatalog: SERVICES_DATABASE,
        studioSettings: DEFAULT_STUDIO_SETTINGS,
        galleryPhotos: DEFAULT_GALLERY_PHOTOS,
        busyIntervals: gcalBusy,
        blockedRules: [],
      };
    } catch (err) {
      if (options?.throwOnDbError) {
        throw err;
      }
      return {
        servicesCatalog: SERVICES_DATABASE,
        studioSettings: DEFAULT_STUDIO_SETTINGS,
        galleryPhotos: DEFAULT_GALLERY_PHOTOS,
        busyIntervals: [],
        blockedRules: [],
      };
    }
  }

  try {
    const supabase = createSupabaseServiceClient();

    const [servicesRes, settingsRes, blockedRes, apptsRes, galleryRes, gcalBusy] =
      await Promise.all([
        supabase
          .from('services')
          .select(
            'code, step, category, sub_category, pricing_mode, name, price, unit, description, icon_key, sort_order, is_active'
          )
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('studio_settings')
          .select(
            'working_days, time_slots, slot_duration_minutes, min_lead_hours, booking_horizon_days, deposit_amount, whatsapp_phone'
          )
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('blocked_dates')
          .select('date, time_slot')
          .gte('date', todayCdmx),
        supabase
          .from('appointments')
          .select('appointment_date, time_slot, duration_minutes')
          .eq('status', 'confirmed')
          .gte('appointment_date', todayCdmx),
        supabase
          .from('gallery_photos')
          .select('id, image_url, storage_path, caption, sort_order, is_visible')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true }),
        gcalPromise,
      ]);

    if (
      servicesRes.error ||
      settingsRes.error ||
      blockedRes.error ||
      apptsRes.error
    ) {
      throw new Error('Supabase availability query failed.');
    }

    const servicesCatalog: Record<string, ServiceItem> =
      servicesRes.data && servicesRes.data.length > 0
        ? Object.fromEntries(
            servicesRes.data.map((row) => [
              row.code,
              mapDbServiceRowToItem(row as DbServiceRow),
            ])
          )
        : SERVICES_DATABASE;

    const studioSettings = mapDbSettingsRow(settingsRes.data ?? null);

    // Strip any PII fields explicitly: only date + optional timeSlot
    const blockedRules: BlockedRule[] = (blockedRes.data ?? []).map((r) => ({
      date: r.date,
      timeSlot: r.time_slot ?? null,
    }));

    const dbBusy = confirmedAppointmentsToBusyIntervals(apptsRes.data ?? []);
    const busyIntervals = [...dbBusy, ...gcalBusy];

    const galleryPhotos: GalleryPhoto[] =
      !galleryRes.error && galleryRes.data && galleryRes.data.length > 0
        ? galleryRes.data.map((g) => ({
            id: g.id,
            imageUrl: g.image_url,
            storagePath: g.storage_path,
            caption: g.caption ?? '',
            sortOrder: g.sort_order ?? 100,
            isVisible: Boolean(g.is_visible),
          }))
        : DEFAULT_GALLERY_PHOTOS;

    return {
      servicesCatalog,
      studioSettings,
      galleryPhotos,
      busyIntervals,
      blockedRules,
    };
  } catch (err) {
    if (options?.throwOnDbError) {
      throw err;
    }
    return {
      servicesCatalog: SERVICES_DATABASE,
      studioSettings: DEFAULT_STUDIO_SETTINGS,
      galleryPhotos: DEFAULT_GALLERY_PHOTOS,
      busyIntervals: [],
      blockedRules: [],
    };
  }
}

export interface AvailabilityHandlerDeps {
  nowUtc?: Date;
  loadAvailabilityInputs?: () => Promise<{
    settings: StudioSettings;
    blockedRules: BlockedRule[];
    busyIntervals: BusyInterval[];
  }>;
}

export async function handleGetAvailability(
  monthParam: string | null,
  deps?: AvailabilityHandlerDeps
): Promise<NextResponse> {
  const nowUtc = deps?.nowUtc ?? new Date();
  const cdmxNow = getMexicoCityNow(nowUtc);
  const [defaultYear, defaultMonth] = cdmxNow.dateStr.split('-').map(Number);

  let targetYear = defaultYear;
  let targetMonth1 = defaultMonth;

  if (monthParam) {
    const match = /^(\d{4})-(\d{2})$/.exec(monthParam.trim());
    if (!match) {
      return NextResponse.json(
        { error: 'Formato de mes inválido. Usa YYYY-MM.' },
        { status: 400 }
      );
    }
    const y = Number(match[1]);
    const m = Number(match[2]);
    if (m < 1 || m > 12) {
      return NextResponse.json(
        { error: 'Mes fuera de rango (01 a 12).' },
        { status: 400 }
      );
    }
    targetYear = y;
    targetMonth1 = m;
  }

  let settings = DEFAULT_STUDIO_SETTINGS;
  let blockedRules: BlockedRule[] = [];
  let busyIntervals: BusyInterval[] = [];

  try {
    if (deps?.loadAvailabilityInputs) {
      const loaded = await deps.loadAvailabilityInputs();
      settings = loaded.settings;
      blockedRules = loaded.blockedRules;
      busyIntervals = loaded.busyIntervals;
    } else {
      const bootstrap = await loadPublicStudioBootstrap({
        throwOnDbError: true,
      });
      settings = bootstrap.studioSettings;
      blockedRules = bootstrap.blockedRules;
      busyIntervals = bootstrap.busyIntervals;
    }
  } catch {
    return NextResponse.json(
      { error: 'No se pudo consultar la disponibilidad en este momento.' },
      { status: 503 }
    );
  }

  const days = computeMonthAvailability(
    targetYear,
    targetMonth1 - 1,
    settings,
    busyIntervals,
    blockedRules,
    nowUtc
  );

  return NextResponse.json({
    month: `${targetYear}-${targetMonth1.toString().padStart(2, '0')}`,
    config: {
      workingDays: settings.workingDays,
      timeSlots: settings.timeSlots,
      slotDurationMinutes: settings.slotDurationMinutes,
      minLeadHours: settings.minLeadHours,
      bookingHorizonDays: settings.bookingHorizonDays,
      timezone: settings.timezone,
    },
    days,
  });
}

export interface PostAppointmentPayload {
  shapeId?: ShapeId | null;
  baseId?: string | null;
  retiroId?: string;
  decorations?: Record<string, number>;
  appointmentDate?: string;
  timeSlot?: string;
  clientName?: string;
  clientPhone?: string;
  notes?: string;
}

export interface PendingAppointmentInsert {
  client_name: string;
  client_phone: string;
  appointment_date: string;
  time_slot: string;
  duration_minutes: number;
  status: 'pending_deposit';
  breakdown_json: AppointmentBreakdown;
  subtotal: number;
  deposit_amount: number;
  total: number;
  balance: number;
  notes: string;
}

export interface PostAppointmentDeps {
  nowUtc?: Date;
  isPersisted?: boolean;
  loadBookingContext?: () => Promise<{
    catalog?: Record<string, ServiceItem>;
    settings: StudioSettings;
    blockedRules: BlockedRule[];
    busyIntervals: BusyInterval[];
  }>;
  insertPendingAppointment?: (
    row: PendingAppointmentInsert
  ) => Promise<{ id: string; folio: string }>;
}

export async function handlePostAppointment(
  payload: PostAppointmentPayload,
  deps?: PostAppointmentDeps
): Promise<NextResponse> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return NextResponse.json(
      { error: 'Formato de solicitud inválido.' },
      { status: 400 }
    );
  }

  const nowUtc = deps?.nowUtc ?? new Date();
  const isPersisted =
    deps?.isPersisted ??
    (isSupabaseConfigured() && isSupabaseAdminConfigured());

  let catalog = SERVICES_DATABASE;
  let settings = DEFAULT_STUDIO_SETTINGS;
  let blockedRules: BlockedRule[] = [];
  let busyIntervals: BusyInterval[] = [];

  try {
    if (deps?.loadBookingContext) {
      const ctx = await deps.loadBookingContext();
      catalog = ctx.catalog ?? SERVICES_DATABASE;
      settings = ctx.settings;
      blockedRules = ctx.blockedRules;
      busyIntervals = ctx.busyIntervals;
    } else {
      const bootstrap = await loadPublicStudioBootstrap({
        throwOnDbError: true,
      });
      catalog = bootstrap.servicesCatalog;
      settings = bootstrap.studioSettings;
      blockedRules = bootstrap.blockedRules;
      busyIntervals = bootstrap.busyIntervals;
    }
  } catch {
    return NextResponse.json(
      { error: 'No se pudo verificar disponibilidad de agenda. Intenta nuevamente.' },
      { status: 503 }
    );
  }

  const shapeId = typeof payload.shapeId === 'string' ? payload.shapeId : null;
  const baseId = typeof payload.baseId === 'string' ? payload.baseId : null;
  const retiroId =
    typeof payload.retiroId === 'string' ? payload.retiroId : 'RET-000';
  const decorations =
    payload.decorations &&
    typeof payload.decorations === 'object' &&
    !Array.isArray(payload.decorations)
      ? payload.decorations
      : {};
  const appointmentDate =
    typeof payload.appointmentDate === 'string'
      ? payload.appointmentDate.trim()
      : '';
  const timeSlot =
    typeof payload.timeSlot === 'string' ? payload.timeSlot.trim() : '';
  const clientName =
    typeof payload.clientName === 'string' ? payload.clientName.trim() : '';
  const clientPhone =
    typeof payload.clientPhone === 'string' ? payload.clientPhone : '';

  const validation = validateClientForm(
    {
      baseId,
      clientName,
      clientPhone,
      selectedDate: appointmentDate || null,
      selectedTime: timeSlot || null,
    },
    catalog
  );

  if (!validation.isValid) {
    return NextResponse.json(
      { error: validation.errorMsg, field: validation.firstErrorField },
      { status: 400 }
    );
  }

  if (!isValidCalendarDate(appointmentDate) || !isValidTime24(timeSlot)) {
    return NextResponse.json(
      { error: 'Fecha o horario de cita inválido.' },
      { status: 400 }
    );
  }

  const dayAvailability = computeDayAvailability(
    appointmentDate,
    settings,
    busyIntervals,
    blockedRules,
    nowUtc
  );
  const matchedSlot = dayAvailability.slots.find((s) => s.time === timeSlot);

  if (!matchedSlot || matchedSlot.status !== 'available') {
    return NextResponse.json(
      {
        error:
          'Ese horario ya no está disponible o dejó de cumplir el mínimo de anticipación. Elige otro turno disponible.',
      },
      { status: 409 }
    );
  }

  const summary = calculateQuote(
    {
      shapeId,
      baseId,
      retiroId,
      decorations,
    },
    catalog,
    settings.depositAmount
  );

  const breakdown: AppointmentBreakdown = {
    shapeName: summary.shapeItem?.name ?? null,
    baseName: summary.baseItem?.name ?? null,
    retiroName:
      summary.retiroItem && summary.retiroItem.price > 0
        ? summary.retiroItem.name
        : null,
    decors: summary.activeDecors.map((d) => ({
      id: d.id,
      name: d.name,
      count: d.count,
      unit: d.unit,
      subtotal: d.subtotal,
    })),
  };

  if (!isPersisted) {
    return NextResponse.json({
      mode: 'local_fallback',
      appointment: {
        id: null,
        folio: null,
        appointment_date: appointmentDate,
        time_slot: timeSlot,
        subtotal: summary.subtotal,
        deposit_amount: summary.deposit,
        total: summary.total,
        balance: summary.balance,
      },
    });
  }

  const insertPayload: PendingAppointmentInsert = {
    client_name: clientName,
    client_phone: validation.normalizedPhone,
    appointment_date: appointmentDate,
    time_slot: timeSlot,
    duration_minutes: settings.slotDurationMinutes,
    status: 'pending_deposit',
    breakdown_json: breakdown,
    subtotal: summary.subtotal,
    deposit_amount: summary.deposit,
    total: summary.total,
    balance: summary.balance,
    notes: (payload.notes ?? '').trim().slice(0, 500),
  };

  try {
    let created: { id: string; folio: string };
    if (deps?.insertPendingAppointment) {
      created = await deps.insertPendingAppointment(insertPayload);
    } else {
      const supabase = createSupabaseServiceClient();
      const { data, error } = await supabase
        .from('appointments')
        .insert(insertPayload)
        .select('id, folio')
        .single();
      if (error || !data) {
        return NextResponse.json(
          { error: 'No se pudo registrar la solicitud de cita en la base de datos.' },
          { status: 500 }
        );
      }
      created = { id: data.id, folio: data.folio };
    }

    return NextResponse.json(
      {
        mode: 'persisted',
        appointment: {
          id: created.id,
          folio: created.folio,
          appointment_date: appointmentDate,
          time_slot: timeSlot,
          subtotal: summary.subtotal,
          deposit_amount: summary.deposit,
          total: summary.total,
          balance: summary.balance,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Ocurrió un error al guardar tu solicitud de cita.' },
      { status: 500 }
    );
  }
}
