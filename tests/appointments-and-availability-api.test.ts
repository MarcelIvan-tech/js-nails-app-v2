import { describe, it, expect, vi } from 'vitest';
import {
  buildAdminConfirmationWhatsAppMessage,
  buildAdminReminderWhatsAppMessage,
  generateWhatsAppMessage,
} from '@/lib/pricing';
import {
  confirmedAppointmentsToBusyIntervals,
  handleGetAvailability,
  handlePostAppointment,
} from '@/lib/studio-data';
import type { AppointmentRecord } from '@/lib/types';

describe('Public Availability (zero PII) & Appointment Booking API', () => {
  it('converts confirmed appointments in America/Mexico_City (-06:00) into UTC BusyIntervals', () => {
    const busy = confirmedAppointmentsToBusyIntervals([
      {
        appointment_date: '2026-12-07',
        time_slot: '10:00',
        duration_minutes: 150,
      },
    ]);
    expect(busy).toEqual([
      {
        startIso: '2026-12-07T16:00:00.000Z',
        endIso: '2026-12-07T18:30:00.000Z',
      },
    ]);
  });

  it('GET /api/availability marks confirmed slots & blocked_dates unavailable, keeps pending_deposit free, and leaks 0 PII', async () => {
    const res = await handleGetAvailability('2026-12', {
      nowUtc: new Date('2026-12-01T15:00:00.000Z'), // Tue 09:00 CDMX
      loadAvailabilityInputs: async () => ({
        settings: {
          workingDays: [1, 2, 3, 4, 5],
          timeSlots: ['10:00', '13:00', '17:00'],
          slotDurationMinutes: 150,
          minLeadHours: 3,
          bookingHorizonDays: 60,
          timezone: 'America/Mexico_City',
          depositAmount: 50,
          whatsappPhone: '522711045293',
        },
        blockedRules: [
          {
            date: '2026-12-08',
            timeSlot: '13:00',
            reason: 'Cita privada médica',
          } as never,
        ],
        busyIntervals: confirmedAppointmentsToBusyIntervals([
          {
            appointment_date: '2026-12-07',
            time_slot: '10:00',
            duration_minutes: 150,
          },
        ]),
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    const jsonStr = JSON.stringify(body);
    expect(jsonStr).not.toContain('client_name');
    expect(jsonStr).not.toContain('client_phone');
    expect(jsonStr).not.toContain('Cita privada médica');
    expect(jsonStr).not.toContain('"reason":');

    const day7 = body.days.find((d: { date: string }) => d.date === '2026-12-07');
    expect(day7.slots.find((s: { time: string }) => s.time === '10:00').status).toBe(
      'unavailable'
    );
    expect(day7.slots.find((s: { time: string }) => s.time === '13:00').status).toBe(
      'available'
    );

    const day8 = body.days.find((d: { date: string }) => d.date === '2026-12-08');
    expect(day8.slots.find((s: { time: string }) => s.time === '13:00').status).toBe(
      'unavailable'
    );
  });

  it('POST /api/appointments recomputes pricing server-side, persists pending_deposit and returns #JSN-001', async () => {
    const insertSpy = vi.fn().mockResolvedValue({
      id: 'appt-1',
      folio: 'JSN-001',
    });

    const res = await handlePostAppointment(
      {
        shapeId: 'almendra',
        baseId: 'EXT-003',
        retiroId: 'RET-002',
        decorations: { 'DEC-002': 4, 'DEC-008': 1, 'DEC-020': 2 },
        appointmentDate: '2026-12-07',
        timeSlot: '13:00',
        clientName: 'Mariana López',
        clientPhone: '+52 271 104 5293',
      },
      {
        nowUtc: new Date('2026-12-01T15:00:00.000Z'),
        isPersisted: true,
        loadBookingContext: async () => ({
          catalog: undefined,
          settings: {
            workingDays: [1, 2, 3, 4, 5],
            timeSlots: ['10:00', '13:00', '17:00'],
            slotDurationMinutes: 150,
            minLeadHours: 3,
            bookingHorizonDays: 60,
            timezone: 'America/Mexico_City',
            depositAmount: 50,
            whatsappPhone: '522711045293',
          },
          blockedRules: [],
          busyIntervals: [],
        }),
        insertPendingAppointment: insertSpy,
      }
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.mode).toBe('persisted');
    expect(body.appointment.folio).toBe('JSN-001');
    expect(body.appointment.total).toBe(495);
    expect(body.appointment.deposit_amount).toBe(50);
    expect(body.appointment.balance).toBe(445);

    expect(insertSpy).toHaveBeenCalledTimes(1);
    const inserted = insertSpy.mock.calls[0][0];
    expect(inserted.status).toBe('pending_deposit');
    expect(inserted.client_phone).toBe('2711045293');
    expect(inserted.total).toBe(495);
  });

  it('POST /api/appointments returns 409 when chosen slot is already confirmed or blocked', async () => {
    const res = await handlePostAppointment(
      {
        shapeId: 'almendra',
        baseId: 'APL-001',
        retiroId: 'RET-000',
        decorations: {},
        appointmentDate: '2026-12-07',
        timeSlot: '10:00',
        clientName: 'Sofía Núñez',
        clientPhone: '2711045293',
      },
      {
        nowUtc: new Date('2026-12-01T15:00:00.000Z'),
        isPersisted: true,
        loadBookingContext: async () => ({
          catalog: undefined,
          settings: {
            workingDays: [1, 2, 3, 4, 5],
            timeSlots: ['10:00', '13:00', '17:00'],
            slotDurationMinutes: 150,
            minLeadHours: 3,
            bookingHorizonDays: 60,
            timezone: 'America/Mexico_City',
            depositAmount: 50,
            whatsappPhone: '522711045293',
          },
          blockedRules: [],
          busyIntervals: confirmedAppointmentsToBusyIntervals([
            {
              appointment_date: '2026-12-07',
              time_slot: '10:00',
              duration_minutes: 150,
            },
          ]),
        }),
        insertPendingAppointment: vi.fn(),
      }
    );

    expect(res.status).toBe(409);
  });

  it('includes folio in WhatsApp message and omits manicura line for Press On kits; admin WhatsApp helpers stay brand-safe', () => {
    const pressOnMsg = generateWhatsAppMessage(
      {
        shapeId: 'coffin',
        baseId: 'EXT-025',
        retiroId: 'RET-000',
        decorations: {},
      },
      'Camila Ruiz',
      '2711045293',
      { date: '2026-12-07', time: '13:00', label: '1:00 PM' },
      { folio: 'JSN-012' }
    );
    expect(pressOnMsg).toContain('#JSN-012');
    expect(pressOnMsg).not.toContain('manicura combinada');
    expect(pressOnMsg).not.toMatch(/studio/i);

    const sampleAppt: AppointmentRecord = {
      id: 'appt-1',
      folio: 'JSN-001',
      client_name: 'Mariana López',
      client_phone: '2711045293',
      appointment_date: '2026-12-07',
      time_slot: '10:00',
      duration_minutes: 150,
      status: 'confirmed',
      breakdown_json: {
        shapeName: 'Almendra',
        baseName: 'Soft Gel con Refuerzo - Largo #3',
        retiroName: null,
        decors: [],
      },
      subtotal: 300,
      deposit_amount: 50,
      total: 300,
      balance: 250,
      google_event_id: null,
      notes: '',
      created_at: '2026-12-01T15:00:00.000Z',
    };

    const confirmMsg = buildAdminConfirmationWhatsAppMessage(sampleAppt);
    const reminderMsg = buildAdminReminderWhatsAppMessage(sampleAppt);
    expect(confirmMsg).toContain('#JSN-001');
    expect(confirmMsg).toContain('$250 MXN');
    expect(confirmMsg).not.toMatch(/studio/i);
    expect(reminderMsg).toContain('Mariana López');
    expect(reminderMsg).not.toMatch(/studio/i);
  });
});
