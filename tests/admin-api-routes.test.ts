import { describe, it, expect, vi } from 'vitest';
import {
  handleAdminCreateAppointment,
  handleAdminCreateBlockedDate,
  handleAdminCreateService,
  handleAdminDeleteBlockedDate,
  handleAdminDeleteGalleryPhoto,
  handleAdminGetSchedule,
  handleAdminListAppointments,
  handleAdminListGallery,
  handleAdminListServices,
  handleAdminUpdateAppointment,
  handleAdminUpdateSchedule,
  handleAdminUpdateService,
  handleAdminUploadGalleryPhoto,
} from '@/lib/admin-api';

describe('Protected Admin CRUD API Handlers (Security & Validation)', () => {
  it('denies every admin handler with 401 when unauthenticated or 403 when non-admin', async () => {
    const unauthGuard = async () => ({
      ok: false as const,
      status: 401 as const,
      error: 'No autenticado',
    });
    const forbiddenGuard = async () => ({
      ok: false as const,
      status: 403 as const,
      error: 'No autorizado',
    });

    const calls = [
      () => handleAdminListAppointments({ requireAdmin: unauthGuard }),
      () => handleAdminCreateAppointment({}, { requireAdmin: unauthGuard }),
      () =>
        handleAdminUpdateAppointment(
          'appt-1',
          { status: 'confirmed' },
          { requireAdmin: unauthGuard }
        ),
      () => handleAdminListServices({ requireAdmin: unauthGuard }),
      () => handleAdminCreateService({}, { requireAdmin: unauthGuard }),
      () =>
        handleAdminUpdateService('APL-001', { price: 180 }, { requireAdmin: unauthGuard }),
      () => handleAdminGetSchedule({ requireAdmin: unauthGuard }),
      () => handleAdminUpdateSchedule({}, { requireAdmin: unauthGuard }),
      () => handleAdminCreateBlockedDate({}, { requireAdmin: unauthGuard }),
      () => handleAdminDeleteBlockedDate('b-1', { requireAdmin: unauthGuard }),
      () => handleAdminListGallery({ requireAdmin: unauthGuard }),
      () => handleAdminUploadGalleryPhoto(new FormData(), { requireAdmin: unauthGuard }),
      () => handleAdminDeleteGalleryPhoto('g-1', { requireAdmin: unauthGuard }),
    ];

    for (const fn of calls) {
      const res = await fn();
      expect(res.status).toBe(401);
    }

    const r403 = await handleAdminListAppointments({ requireAdmin: forbiddenGuard });
    expect(r403.status).toBe(403);
  });

  it('maps PostgreSQL unique violation 23505 on confirming an already-booked slot to HTTP 409 Conflict', async () => {
    const okGuard = async () => ({
      ok: true as const,
      user: { id: 'a1', email: 'novia@jsnails.com' },
    });

    const singleSpy = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '23505', message: 'duplicate key value violates unique constraint' },
    });

    const fakeDb = {
      from: () => ({
        update: () => ({
          eq: () => ({
            select: () => ({
              single: singleSpy,
            }),
          }),
        }),
      }),
    };

    const res = await handleAdminUpdateAppointment(
      'appt-2',
      { status: 'confirmed' },
      {
        requireAdmin: okGuard,
        getServiceClient: () => fakeDb as never,
        googleCalendar: {
          isConfigured: () => false,
          fetchFreeBusy: async () => [],
          createEvent: vi.fn(),
          deleteEvent: vi.fn(),
        },
      }
    );

    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error).toMatch(/ya tiene otra cita confirmada/i);
  });

  it('validates working_days, time_slots, slot_duration_minutes, min_lead_hours and deposit_amount in PUT /api/admin/schedule', async () => {
    const okGuard = async () => ({
      ok: true as const,
      user: { id: 'a1', email: 'novia@jsnails.com' },
    });

    const badTimeRes = await handleAdminUpdateSchedule(
      {
        workingDays: [1, 2, 3],
        timeSlots: ['25:99'],
        slotDurationMinutes: 150,
        minLeadHours: 3,
        bookingHorizonDays: 60,
        depositAmount: 50,
        whatsappPhone: '522711045293',
      },
      { requireAdmin: okGuard, getServiceClient: () => ({}) as never }
    );
    expect(badTimeRes.status).toBe(400);

    const badDurationRes = await handleAdminUpdateSchedule(
      {
        workingDays: [1, 2, 3, 4, 5],
        timeSlots: ['10:00', '13:00', '17:00'],
        slotDurationMinutes: 10, // too short
        minLeadHours: 3,
        bookingHorizonDays: 60,
        depositAmount: 50,
        whatsappPhone: '522711045293',
      },
      { requireAdmin: okGuard, getServiceClient: () => ({}) as never }
    );
    expect(badDurationRes.status).toBe(400);
  });

  it('rejects non-image MIME types or oversized files (>5MB) in POST /api/admin/gallery with HTTP 400', async () => {
    const okGuard = async () => ({
      ok: true as const,
      user: { id: 'a1', email: 'novia@jsnails.com' },
    });

    const badForm = new FormData();
    badForm.set(
      'file',
      new File(['<script>alert(1)</script>'], 'evil.svg', {
        type: 'image/svg+xml',
      })
    );

    const resType = await handleAdminUploadGalleryPhoto(badForm, {
      requireAdmin: okGuard,
      getServiceClient: () => ({}) as never,
    });
    expect(resType.status).toBe(400);

    const bigBuffer = new Uint8Array(5 * 1024 * 1024 + 10);
    const bigForm = new FormData();
    bigForm.set(
      'file',
      new File([bigBuffer], 'huge.png', { type: 'image/png' })
    );

    const resSize = await handleAdminUploadGalleryPhoto(bigForm, {
      requireAdmin: okGuard,
      getServiceClient: () => ({}) as never,
    });
    expect(resSize.status).toBe(400);
  });
});
