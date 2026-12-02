import { describe, it, expect } from 'vitest';
import { calculateQuote } from '@/lib/pricing';
import { validateClientForm } from '@/lib/validation';
import { requireAdminSession } from '@/lib/supabase/admin-guard';
import {
  confirmedAppointmentsToBusyIntervals,
  handleGetAvailability,
  handlePostAppointment,
  mapDbSettingsRow,
} from '@/lib/studio-data';

describe('Phase 2 Security & Edge-Case Hardening', () => {
  it('blocks prototype property injection (constructor / toString), cross-step IDs, and bounds decoration counts', () => {
    const protoBase = validateClientForm({
      baseId: 'constructor',
      clientName: 'Mariana López',
      clientPhone: '2711045293',
      selectedDate: '2026-12-07',
      selectedTime: '10:00',
    });
    expect(protoBase.isValid).toBe(false);
    expect(protoBase.baseValid).toBe(false);

    // Passing a decor ID as baseId must fail baseValid
    const wrongStepBase = validateClientForm({
      baseId: 'DEC-001',
      clientName: 'Mariana López',
      clientPhone: '2711045293',
      selectedDate: '2026-12-07',
      selectedTime: '10:00',
    });
    expect(wrongStepBase.isValid).toBe(false);
    expect(wrongStepBase.baseValid).toBe(false);

    // calculateQuote ignores prototype keys & clamps extreme counts
    const summary = calculateQuote({
      shapeId: 'toString' as never,
      baseId: 'APL-001',
      retiroId: 'toString',
      decorations: {
        constructor: 5,
        'DEC-001': 1_000_000_000,
      },
    });
    expect(summary.shapeItem).toBeNull();
    expect(summary.retiroItem).toBeNull();
    expect(Number.isFinite(summary.total)).toBe(true);
    expect(summary.activeDecors).toHaveLength(1);
    expect(summary.activeDecors[0].count).toBeLessThanOrEqual(50);
  });

  it('rejects impossible calendar dates like 2026-02-30 with HTTP 400 in POST /api/appointments', async () => {
    const res = await handlePostAppointment(
      {
        shapeId: 'almendra',
        baseId: 'APL-001',
        retiroId: 'RET-000',
        decorations: {},
        appointmentDate: '2026-02-30',
        timeSlot: '10:00',
        clientName: 'Sofía Núñez',
        clientPhone: '2711045293',
      },
      {
        nowUtc: new Date('2026-02-20T15:00:00.000Z'),
        isPersisted: false,
      }
    );
    expect(res.status).toBe(400);
  });

  it('preserves empty workingDays: [] instead of silently reopening Mon-Fri', () => {
    const mapped = mapDbSettingsRow({
      working_days: [],
      time_slots: ['10:00', '13:00', '17:00'],
      slot_duration_minutes: 150,
      min_lead_hours: 3,
      booking_horizon_days: 60,
      deposit_amount: 50,
      whatsapp_phone: '522711045293',
    });
    expect(mapped.workingDays).toEqual([]);
  });

  it('returns 503 when loadAvailabilityInputs throws (never failing open to empty busyIntervals)', async () => {
    const res = await handleGetAvailability('2026-12', {
      loadAvailabilityInputs: async () => {
        throw new Error('DB connection error');
      },
    });
    expect(res.status).toBe(503);
  });

  it('requireAdminSession returns 503 when SUPABASE_SERVICE_ROLE_KEY is missing', async () => {
    const res = await requireAdminSession({
      isConfigured: () => true,
      isAdminConfigured: () => false,
      getServerClient: async () => {
        throw new Error('should not execute');
      },
      allowedEmailsRaw: 'novia@jsnails.com',
    });
    expect(res).toEqual({
      ok: false,
      status: 503,
      error: 'Supabase no está configurado en este entorno.',
    });
    expect(confirmedAppointmentsToBusyIntervals([])).toEqual([]);
  });
});
