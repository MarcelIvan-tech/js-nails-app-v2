import { NextResponse } from 'next/server';
import { cdmxSlotStartUtcMs } from './availability';
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  fetchGoogleCalendarFreeBusy,
  isGoogleCalendarConfigured,
} from './google-calendar';
import {
  DEFAULT_STUDIO_SETTINGS,
  type DbServiceRow,
  mapDbServiceRowToItem,
} from './studio-data';
import {
  requireAdminSession,
  type AdminGuardResult,
} from './supabase/admin-guard';
import { createSupabaseServiceClient } from './supabase/server';
import type {
  AppointmentBreakdown,
  AppointmentRecord,
  AppointmentStatus,
  BaseCategory,
  BusyInterval,
  DecorFilterCategory,
  ServiceStep,
} from './types';
import {
  isValidCalendarDate,
  isValidTime24,
  normalizePhone,
} from './validation';

const MAX_MONEY_MXN = 100_000;
const ALLOWED_SUBCATEGORIES = new Set<Exclude<DecorFilterCategory, 'all'>>([
  'efectos',
  'charms',
  'stickers',
  'relieve',
  'art',
]);

function mapSupabaseMutationError(err: { code?: string; message?: string }) {
  if (err.code === 'PGRST116') {
    return NextResponse.json(
      { error: 'El registro solicitado no existe.' },
      { status: 404 }
    );
  }
  if (err.code === '22P02') {
    return NextResponse.json(
      { error: 'Identificador inválido.' },
      { status: 400 }
    );
  }
  return null;
}

export interface AdminGoogleCalendarAdapter {
  isConfigured: () => boolean;
  fetchFreeBusy: (minIso: string, maxIso: string) => Promise<BusyInterval[]>;
  createEvent: (appt: AppointmentRecord) => Promise<{ eventId: string }>;
  deleteEvent: (eventId: string) => Promise<void>;
}

const DEFAULT_GCAL_ADAPTER: AdminGoogleCalendarAdapter = {
  isConfigured: () => isGoogleCalendarConfigured(),
  fetchFreeBusy: (minIso, maxIso) => fetchGoogleCalendarFreeBusy(minIso, maxIso),
  createEvent: (appt) => createGoogleCalendarEvent(appt),
  deleteEvent: (eventId) => deleteGoogleCalendarEvent(eventId),
};

async function checkGoogleSlotFree(
  gcal: AdminGoogleCalendarAdapter,
  appointmentDate: string,
  timeSlot: string,
  durationMinutes: number
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const startMs = cdmxSlotStartUtcMs(appointmentDate, timeSlot);
  const endMs = startMs + Math.max(30, durationMinutes || 150) * 60_000;

  let busy: BusyInterval[];
  try {
    busy = await gcal.fetchFreeBusy(
      new Date(startMs).toISOString(),
      new Date(endMs).toISOString()
    );
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            'No se pudo verificar disponibilidad en Google Calendar. Intenta de nuevo en unos segundos.',
        },
        { status: 503 }
      ),
    };
  }

  const overlapped = busy.some((interval) => {
    const bStart = new Date(interval.startIso).getTime();
    const bEnd = new Date(interval.endIso).getTime();
    return startMs < bEnd && endMs > bStart;
  });

  if (overlapped) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            'Ese horario ya está ocupado por un evento en Google Calendar. Elige otro horario libre.',
        },
        { status: 409 }
      ),
    };
  }

  return { ok: true };
}

export interface AdminApiDeps {
  requireAdmin?: () => Promise<AdminGuardResult>;
  getServiceClient?: () => ReturnType<typeof createSupabaseServiceClient>;
  googleCalendar?: AdminGoogleCalendarAdapter;
}

async function authorizeAdmin(deps?: AdminApiDeps) {
  const guard = await (deps?.requireAdmin ?? requireAdminSession)();
  if (!guard.ok) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: guard.error }, { status: guard.status }),
    };
  }
  const db = (deps?.getServiceClient ?? createSupabaseServiceClient)();
  return { ok: true as const, user: guard.user, db };
}

/* -------------------------------------------------------------------------- */
/* 1. Appointments CRUD                                                       */
/* -------------------------------------------------------------------------- */

export async function handleAdminListAppointments(deps?: AdminApiDeps) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.db
    .from('appointments')
    .select('*')
    .order('appointment_date', { ascending: true })
    .order('time_slot', { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: 'No se pudieron cargar las citas.' },
      { status: 500 }
    );
  }
  return NextResponse.json({ appointments: data ?? [] });
}

export async function handleAdminCreateAppointment(
  body: {
    clientName?: string;
    clientPhone?: string;
    appointmentDate?: string;
    timeSlot?: string;
    durationMinutes?: number;
    status?: AppointmentStatus;
    total?: number;
    depositAmount?: number;
    serviceSummary?: string;
    notes?: string;
  },
  deps?: AdminApiDeps
) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const clientName = (body.clientName ?? '').trim();
  const appointmentDate = (body.appointmentDate ?? '').trim();
  const timeSlot = (body.timeSlot ?? '').trim();
  const normalizedPhone = normalizePhone(body.clientPhone ?? '');
  const status: AppointmentStatus =
    body.status === 'pending_deposit' ? 'pending_deposit' : 'confirmed';
  const rawTotal = Number(body.total);
  const total = Number.isNaN(rawTotal)
    ? 0
    : Math.min(MAX_MONEY_MXN, Math.max(0, Math.round(rawTotal)));
  const rawDeposit =
    body.depositAmount !== undefined ? Number(body.depositAmount) : 50;
  const depositAmount = Number.isNaN(rawDeposit)
    ? Math.min(total, 50)
    : Math.max(0, Math.min(total, Math.round(rawDeposit)));
  const balance = Math.max(0, total - depositAmount);
  const durationMinutes = Math.min(
    480,
    Math.max(30, Math.round(Number(body.durationMinutes) || 150))
  );

  if (
    !clientName ||
    clientName.length > 120 ||
    !isValidCalendarDate(appointmentDate) ||
    !isValidTime24(timeSlot)
  ) {
    return NextResponse.json(
      { error: 'Ingresa nombre, fecha (YYYY-MM-DD) y horario (HH:MM) válidos.' },
      { status: 400 }
    );
  }

  const breakdown: AppointmentBreakdown = {
    shapeName: null,
    baseName: (body.serviceSummary ?? '').trim() || 'Cita manual / Bloqueo Admin',
    retiroName: null,
    decors: [],
  };

  const gcal = deps?.googleCalendar ?? DEFAULT_GCAL_ADAPTER;
  if (status === 'confirmed' && gcal.isConfigured()) {
    const slotCheck = await checkGoogleSlotFree(
      gcal,
      appointmentDate,
      timeSlot,
      durationMinutes
    );
    if (!slotCheck.ok) return slotCheck.response;
  }

  const { data, error } = await auth.db
    .from('appointments')
    .insert({
      client_name: clientName,
      client_phone: normalizedPhone || '0000000000',
      appointment_date: appointmentDate,
      time_slot: timeSlot,
      duration_minutes: durationMinutes,
      status,
      breakdown_json: breakdown,
      subtotal: total,
      deposit_amount: depositAmount,
      total,
      balance,
      notes: (body.notes ?? '').trim().slice(0, 500),
    })
    .select('*')
    .single();

  if (error || !data) {
    if (error?.code === '23505') {
      return NextResponse.json(
        {
          error:
            'Ese horario ya tiene otra cita confirmada. Cancélala antes de confirmar una nueva.',
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'No se pudo crear la cita manual.' },
      { status: 500 }
    );
  }

  if (status === 'confirmed' && gcal.isConfigured()) {
    let createdEventId: string | null = null;
    try {
      const { eventId } = await gcal.createEvent(data as AppointmentRecord);
      createdEventId = eventId;
      const { data: syncedRow, error: syncErr } = await auth.db
        .from('appointments')
        .update({ google_event_id: eventId })
        .eq('id', data.id)
        .select('*')
        .single();
      if (syncErr || !syncedRow) {
        throw new Error('Failed to store google_event_id.');
      }
      return NextResponse.json({ appointment: syncedRow }, { status: 201 });
    } catch {
      if (createdEventId) {
        try {
          await gcal.deleteEvent(createdEventId);
        } catch {
          // Best-effort cleanup of orphan Google Calendar event
        }
      }
      await auth.db.from('appointments').delete().eq('id', data.id);
      return NextResponse.json(
        {
          error:
            'No se pudo sincronizar el evento con Google Calendar. No se guardó la cita para evitar desincronización.',
        },
        { status: 503 }
      );
    }
  }

  return NextResponse.json({ appointment: data }, { status: 201 });
}

export async function handleAdminUpdateAppointment(
  id: string,
  body: { status?: AppointmentStatus; notes?: string },
  deps?: AdminApiDeps
) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const patch: Record<string, unknown> = {};
  if (body.status) {
    const allowedStatuses: AppointmentStatus[] = [
      'pending_deposit',
      'confirmed',
      'completed',
      'cancelled',
    ];
    if (!allowedStatuses.includes(body.status)) {
      return NextResponse.json(
        { error: 'Estado de cita inválido.' },
        { status: 400 }
      );
    }
    patch.status = body.status;
  }
  if (typeof body.notes === 'string') {
    patch.notes = body.notes.trim().slice(0, 500);
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: 'No hay cambios válidos para actualizar.' },
      { status: 400 }
    );
  }

  const gcal = deps?.googleCalendar ?? DEFAULT_GCAL_ADAPTER;
  const needsGoogleConfirmSync =
    patch.status === 'confirmed' && gcal.isConfigured();
  const needsGoogleCancelSync =
    patch.status === 'cancelled' && gcal.isConfigured();

  let currentRow: AppointmentRecord | null = null;
  if (needsGoogleConfirmSync || needsGoogleCancelSync) {
    const { data: fetched, error: fetchErr } = await auth.db
      .from('appointments')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchErr || !fetched) {
      if (fetchErr) {
        const mapped = mapSupabaseMutationError(fetchErr);
        if (mapped) return mapped;
      }
      return NextResponse.json(
        { error: 'No se encontró la cita.' },
        { status: 404 }
      );
    }
    currentRow = fetched as AppointmentRecord;
  }

  const shouldCreateGoogleEvent =
    needsGoogleConfirmSync &&
    currentRow !== null &&
    !(
      currentRow.google_event_id &&
      (currentRow.status === 'confirmed' || currentRow.status === 'completed')
    );

  if (shouldCreateGoogleEvent && currentRow) {
    const slotCheck = await checkGoogleSlotFree(
      gcal,
      currentRow.appointment_date,
      currentRow.time_slot,
      currentRow.duration_minutes
    );
    if (!slotCheck.ok) return slotCheck.response;
  }

  if (needsGoogleCancelSync && currentRow?.google_event_id) {
    try {
      await gcal.deleteEvent(currentRow.google_event_id);
    } catch {
      return NextResponse.json(
        {
          error:
            'No se pudo eliminar el evento de Google Calendar. Intenta cancelar nuevamente.',
        },
        { status: 503 }
      );
    }
  }
  if (patch.status === 'cancelled') {
    patch.google_event_id = null;
  }

  let updateQuery = auth.db.from('appointments').update(patch).eq('id', id);
  if (shouldCreateGoogleEvent && currentRow) {
    // Compare-and-set on prior status so concurrent confirm requests cannot both create Google events
    updateQuery = updateQuery.eq('status', currentRow.status);
  }

  const { data, error } = await updateQuery.select('*').single();

  if (error || !data) {
    if (error?.code === '23505') {
      return NextResponse.json(
        {
          error:
            'Ese día y horario ya tiene otra cita confirmada. Libera o cancela la cita existente primero.',
        },
        { status: 409 }
      );
    }
    if (error?.code === 'PGRST116' && shouldCreateGoogleEvent) {
      return NextResponse.json(
        { error: 'La cita ya fue confirmada o modificada en otro dispositivo.' },
        { status: 409 }
      );
    }
    if (error) {
      const mapped = mapSupabaseMutationError(error);
      if (mapped) return mapped;
    }
    return NextResponse.json(
      { error: 'No se pudo actualizar la cita.' },
      { status: 500 }
    );
  }

  if (shouldCreateGoogleEvent && currentRow) {
    let createdEventId: string | null = null;
    try {
      const { eventId } = await gcal.createEvent(data as AppointmentRecord);
      createdEventId = eventId;
      const { data: syncedRow, error: syncErr } = await auth.db
        .from('appointments')
        .update({ google_event_id: eventId })
        .eq('id', id)
        .select('*')
        .single();
      if (syncErr || !syncedRow) {
        throw new Error('Failed to store google_event_id.');
      }
      return NextResponse.json({ appointment: syncedRow });
    } catch {
      if (createdEventId) {
        try {
          await gcal.deleteEvent(createdEventId);
        } catch {
          // Best-effort cleanup of orphan Google Calendar event
        }
      }
      await auth.db
        .from('appointments')
        .update({
          status: currentRow.status,
          notes: currentRow.notes,
        })
        .eq('id', id);
      return NextResponse.json(
        {
          error:
            'Falló la sincronización con Google Calendar. Se revirtió la confirmación para evitar empalmes.',
        },
        { status: 503 }
      );
    }
  }

  return NextResponse.json({ appointment: data });
}

/* -------------------------------------------------------------------------- */
/* 2. Services Catalog CRUD                                                   */
/* -------------------------------------------------------------------------- */

export async function handleAdminListServices(deps?: AdminApiDeps) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.db
    .from('services')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: 'No se pudo cargar el catálogo.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    services: (data ?? []).map((row) => mapDbServiceRowToItem(row as DbServiceRow)),
  });
}

const CREATABLE_STEPS: ServiceStep[] = [
  'base_natural',
  'base_presson',
  'retiro',
  'decor',
];

const STEP_TO_CATEGORY: Partial<Record<ServiceStep, BaseCategory>> = {
  base_natural: 'natural',
  base_presson: 'presson',
};

export async function handleAdminCreateService(
  body: {
    step?: ServiceStep;
    subCategory?: Exclude<DecorFilterCategory, 'all'> | null;
    name?: string;
    price?: number;
    unit?: string;
    description?: string;
    iconKey?: string;
  },
  deps?: AdminApiDeps
) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const step = body.step;
  const name = (body.name ?? '').trim();
  const price = Math.round(Number(body.price));
  const unit = (body.unit ?? '').trim() || 'Set completo';

  if (
    !step ||
    !CREATABLE_STEPS.includes(step) ||
    !name ||
    name.length > 140 ||
    Number.isNaN(price) ||
    price < 0 ||
    price > MAX_MONEY_MXN
  ) {
    return NextResponse.json(
      { error: 'Datos de servicio inválidos (categoría, nombre o precio).' },
      { status: 400 }
    );
  }

  if (step === 'decor' && body.subCategory && !ALLOWED_SUBCATEGORIES.has(body.subCategory)) {
    return NextResponse.json(
      { error: 'Subcategoría de decoración inválida.' },
      { status: 400 }
    );
  }

  const prefix =
    step === 'base_natural'
      ? 'APL'
      : step === 'base_presson'
      ? 'EXT'
      : step === 'retiro'
      ? 'RET'
      : 'DEC';
  const code = `${prefix}-${Date.now().toString().slice(-6)}-${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;
  const subCategory =
    step === 'decor' ? body.subCategory ?? 'efectos' : null;
  const pricingMode = step === 'decor' ? 'per_unit' : 'fixed';

  const { data, error } = await auth.db
    .from('services')
    .insert({
      code,
      step,
      category: STEP_TO_CATEGORY[step] ?? null,
      sub_category: subCategory,
      pricing_mode: pricingMode,
      name,
      price,
      unit,
      description: (body.description ?? '').trim(),
      icon_key: (body.iconKey ?? 'sparkles').trim() || 'sparkles',
      sort_order: 200,
      is_active: true,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: 'No se pudo crear el nuevo servicio.' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { service: mapDbServiceRowToItem(data as DbServiceRow) },
    { status: 201 }
  );
}

export async function handleAdminUpdateService(
  code: string,
  body: {
    name?: string;
    price?: number;
    unit?: string;
    description?: string;
    isActive?: boolean;
  },
  deps?: AdminApiDeps
) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const patch: Record<string, unknown> = {};
  if (typeof body.name === 'string') {
    const trimmed = body.name.trim();
    if (!trimmed) {
      return NextResponse.json(
        { error: 'El nombre no puede quedar vacío.' },
        { status: 400 }
      );
    }
    patch.name = trimmed;
  }
  if (body.price !== undefined) {
    const num = Math.round(Number(body.price));
    if (Number.isNaN(num) || num < 0 || num > MAX_MONEY_MXN) {
      return NextResponse.json(
        { error: 'Precio inválido.' },
        { status: 400 }
      );
    }
    patch.price = num;
  }
  if (typeof body.unit === 'string' && body.unit.trim()) {
    patch.unit = body.unit.trim();
  }
  if (typeof body.description === 'string') {
    patch.description = body.description.trim();
  }
  if (typeof body.isActive === 'boolean') {
    patch.is_active = body.isActive;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: 'No se enviaron campos para actualizar.' },
      { status: 400 }
    );
  }

  const { data, error } = await auth.db
    .from('services')
    .update(patch)
    .eq('code', code)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: 'No se pudo actualizar el servicio.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    service: mapDbServiceRowToItem(data as DbServiceRow),
  });
}

/* -------------------------------------------------------------------------- */
/* 3. Schedule, Blocked Dates & Studio Settings                               */
/* -------------------------------------------------------------------------- */

export async function handleAdminGetSchedule(deps?: AdminApiDeps) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const [settingsRes, blockedRes] = await Promise.all([
    auth.db.from('studio_settings').select('*').eq('id', 1).maybeSingle(),
    auth.db
      .from('blocked_dates')
      .select('id, date, time_slot, reason, created_at')
      .order('date', { ascending: true }),
  ]);

  const row = settingsRes.data;
  const settings = row
    ? {
        workingDays: row.working_days ?? DEFAULT_STUDIO_SETTINGS.workingDays,
        timeSlots: row.time_slots ?? DEFAULT_STUDIO_SETTINGS.timeSlots,
        slotDurationMinutes:
          row.slot_duration_minutes ?? DEFAULT_STUDIO_SETTINGS.slotDurationMinutes,
        minLeadHours:
          row.min_lead_hours ?? DEFAULT_STUDIO_SETTINGS.minLeadHours,
        bookingHorizonDays:
          row.booking_horizon_days ?? DEFAULT_STUDIO_SETTINGS.bookingHorizonDays,
        timezone: 'America/Mexico_City' as const,
        depositAmount:
          row.deposit_amount ?? DEFAULT_STUDIO_SETTINGS.depositAmount,
        whatsappPhone:
          row.whatsapp_phone ?? DEFAULT_STUDIO_SETTINGS.whatsappPhone,
      }
    : DEFAULT_STUDIO_SETTINGS;

  return NextResponse.json({
    settings,
    blockedDates: blockedRes.data ?? [],
  });
}

export async function handleAdminUpdateSchedule(
  body: {
    workingDays?: number[];
    timeSlots?: string[];
    slotDurationMinutes?: number;
    minLeadHours?: number;
    bookingHorizonDays?: number;
    depositAmount?: number;
    whatsappPhone?: string;
  },
  deps?: AdminApiDeps
) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const patch: Record<string, unknown> = { id: 1 };

  if (body.workingDays !== undefined) {
    if (
      !Array.isArray(body.workingDays) ||
      body.workingDays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)
    ) {
      return NextResponse.json(
        { error: 'Días laborales inválidos (0 a 6).' },
        { status: 400 }
      );
    }
    patch.working_days = Array.from(new Set(body.workingDays)).sort(
      (a, b) => a - b
    );
  }

  if (body.timeSlots !== undefined) {
    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (
      !Array.isArray(body.timeSlots) ||
      body.timeSlots.length === 0 ||
      body.timeSlots.some((t) => typeof t !== 'string' || !validTime.test(t.trim()))
    ) {
      return NextResponse.json(
        { error: 'Horarios inválidos. Usa formato 24h HH:MM (ej. 10:00, 13:00, 17:00).' },
        { status: 400 }
      );
    }
    patch.time_slots = Array.from(
      new Set(body.timeSlots.map((t) => t.trim()))
    ).sort();
  }

  if (body.slotDurationMinutes !== undefined) {
    const dur = Math.round(Number(body.slotDurationMinutes));
    if (Number.isNaN(dur) || dur < 30 || dur > 480) {
      return NextResponse.json(
        { error: 'La duración por cita debe estar entre 30 y 480 minutos.' },
        { status: 400 }
      );
    }
    patch.slot_duration_minutes = dur;
  }

  if (body.minLeadHours !== undefined) {
    const lead = Math.round(Number(body.minLeadHours));
    if (Number.isNaN(lead) || lead < 0 || lead > 72) {
      return NextResponse.json(
        { error: 'La antelación mínima debe estar entre 0 y 72 horas.' },
        { status: 400 }
      );
    }
    patch.min_lead_hours = lead;
  }

  if (body.bookingHorizonDays !== undefined) {
    const horizon = Math.round(Number(body.bookingHorizonDays));
    if (Number.isNaN(horizon) || horizon < 7 || horizon > 180) {
      return NextResponse.json(
        { error: 'El horizonte futuro debe estar entre 7 y 180 días.' },
        { status: 400 }
      );
    }
    patch.booking_horizon_days = horizon;
  }

  if (body.depositAmount !== undefined) {
    const dep = Math.round(Number(body.depositAmount));
    if (Number.isNaN(dep) || dep < 0 || dep > 2000) {
      return NextResponse.json(
        { error: 'Monto de anticipo inválido.' },
        { status: 400 }
      );
    }
    patch.deposit_amount = dep;
  }

  if (body.whatsappPhone !== undefined) {
    const digits = body.whatsappPhone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      return NextResponse.json(
        { error: 'Número de WhatsApp receptor inválido.' },
        { status: 400 }
      );
    }
    patch.whatsapp_phone =
      digits.length === 10 ? `52${digits}` : digits;
  }

  const { data, error } = await auth.db
    .from('studio_settings')
    .upsert(patch, { onConflict: 'id' })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: 'No se pudo guardar la configuración de agenda.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ settings: data });
}

export async function handleAdminCreateBlockedDate(
  body: { date?: string; timeSlot?: string | null; reason?: string },
  deps?: AdminApiDeps
) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const date = (body.date ?? '').trim();
  const timeSlot = body.timeSlot ? body.timeSlot.trim() : null;
  if (!isValidCalendarDate(date)) {
    return NextResponse.json(
      { error: 'Fecha inválida (YYYY-MM-DD).' },
      { status: 400 }
    );
  }
  if (timeSlot && !isValidTime24(timeSlot)) {
    return NextResponse.json(
      { error: 'Horario inválido (HH:MM).' },
      { status: 400 }
    );
  }

  const { data, error } = await auth.db
    .from('blocked_dates')
    .insert({
      date,
      time_slot: timeSlot,
      reason: (body.reason ?? '').trim().slice(0, 200),
    })
    .select('id, date, time_slot, reason, created_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Esa fecha/horario ya se encuentra bloqueado.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'No se pudo bloquear la fecha.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ blockedDate: data }, { status: 201 });
}

export async function handleAdminDeleteBlockedDate(
  id: string,
  deps?: AdminApiDeps
) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const { error } = await auth.db.from('blocked_dates').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { error: 'No se pudo eliminar el bloqueo.' },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true });
}

/* -------------------------------------------------------------------------- */
/* 4. Gallery Photos CRUD + Storage Upload                                    */
/* -------------------------------------------------------------------------- */

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function handleAdminListGallery(deps?: AdminApiDeps) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.db
    .from('gallery_photos')
    .select('id, image_url, storage_path, caption, sort_order, is_visible')
    .order('sort_order', { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: 'No se pudo cargar la galería.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    photos: (data ?? []).map((g) => ({
      id: g.id,
      imageUrl: g.image_url,
      storagePath: g.storage_path,
      caption: g.caption ?? '',
      sortOrder: g.sort_order ?? 100,
      isVisible: Boolean(g.is_visible),
    })),
  });
}

export async function handleAdminUploadGalleryPhoto(
  formData: FormData,
  deps?: AdminApiDeps
) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const file = formData.get('file');
  const caption = String(formData.get('caption') ?? '').trim().slice(0, 140);

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Selecciona una imagen válida.' },
      { status: 400 }
    );
  }

  if (!ALLOWED_IMAGE_MIME.has(file.type)) {
    return NextResponse.json(
      { error: 'Solo se permiten imágenes JPG, PNG o WebP.' },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: 'La imagen debe pesar máximo 5 MB.' },
      { status: 400 }
    );
  }

  const ext =
    file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
      ? 'webp'
      : 'jpg';
  const storagePath = `sets/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const { error: uploadErr } = await auth.db.storage
    .from('gallery')
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: 'No se pudo subir la foto al almacenamiento.' },
      { status: 500 }
    );
  }

  const { data: pubData } = auth.db.storage
    .from('gallery')
    .getPublicUrl(storagePath);

  const { data, error } = await auth.db
    .from('gallery_photos')
    .insert({
      image_url: pubData.publicUrl,
      storage_path: storagePath,
      caption,
      sort_order: 10,
      is_visible: true,
    })
    .select('id, image_url, storage_path, caption, sort_order, is_visible')
    .single();

  if (error || !data) {
    await auth.db.storage.from('gallery').remove([storagePath]);
    return NextResponse.json(
      { error: 'No se pudo registrar la foto en galería.' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      photo: {
        id: data.id,
        imageUrl: data.image_url,
        storagePath: data.storage_path,
        caption: data.caption ?? '',
        sortOrder: data.sort_order ?? 10,
        isVisible: Boolean(data.is_visible),
      },
    },
    { status: 201 }
  );
}

export async function handleAdminUpdateGalleryPhoto(
  id: string,
  body: { caption?: string; isVisible?: boolean },
  deps?: AdminApiDeps
) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const patch: Record<string, unknown> = {};
  if (typeof body.caption === 'string') {
    patch.caption = body.caption.trim().slice(0, 140);
  }
  if (typeof body.isVisible === 'boolean') {
    patch.is_visible = body.isVisible;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: 'No se enviaron cambios válidos.' },
      { status: 400 }
    );
  }

  const { data, error } = await auth.db
    .from('gallery_photos')
    .update(patch)
    .eq('id', id)
    .select('id, image_url, storage_path, caption, sort_order, is_visible')
    .single();

  if (error || !data) {
    if (error) {
      const mapped = mapSupabaseMutationError(error);
      if (mapped) return mapped;
    }
    return NextResponse.json(
      { error: 'No se pudo actualizar la foto.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    photo: {
      id: data.id,
      imageUrl: data.image_url,
      storagePath: data.storage_path,
      caption: data.caption ?? '',
      sortOrder: data.sort_order ?? 100,
      isVisible: Boolean(data.is_visible),
    },
  });
}

export async function handleAdminDeleteGalleryPhoto(
  id: string,
  deps?: AdminApiDeps
) {
  const auth = await authorizeAdmin(deps);
  if (!auth.ok) return auth.response;

  const { data: existing } = await auth.db
    .from('gallery_photos')
    .select('storage_path')
    .eq('id', id)
    .maybeSingle();

  if (existing?.storage_path) {
    await auth.db.storage.from('gallery').remove([existing.storage_path]);
  }

  const { error } = await auth.db.from('gallery_photos').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { error: 'No se pudo eliminar la foto.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
