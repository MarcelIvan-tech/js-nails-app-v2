import crypto from 'node:crypto';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  buildGoogleEventPayload,
  clearGoogleTokenCacheForTests,
  createGoogleCalendarEvent,
  createServiceAccountJwt,
  deleteGoogleCalendarEvent,
  fetchGoogleCalendarFreeBusy,
  isGoogleCalendarConfigured,
  normalizePrivateKey,
  parseGoogleCalendarIds,
} from '@/lib/google-calendar';
import {
  handleAdminCreateAppointment,
  handleAdminUpdateAppointment,
} from '@/lib/admin-api';
import { computeDayAvailability, DEFAULT_SCHEDULE_CONFIG } from '@/lib/availability';
import {
  confirmedAppointmentsToBusyIntervals,
  handleGetAvailability,
  loadPublicStudioBootstrap,
} from '@/lib/studio-data';
import type { AppointmentRecord } from '@/lib/types';

describe('Google Calendar Zero-Dependency Client (Phase 3)', () => {
  beforeEach(() => {
    clearGoogleTokenCacheForTests();
    vi.restoreAllMocks();
  });

  it('parses comma-separated GOOGLE_CALENDAR_IDS and checks configuration fail-closed', () => {
    expect(parseGoogleCalendarIds(undefined)).toEqual(['primary']);
    expect(parseGoogleCalendarIds('')).toEqual(['primary']);
    expect(
      parseGoogleCalendarIds(' novia@gmail.com , personal@gmail.com ')
    ).toEqual(['novia@gmail.com', 'personal@gmail.com']);

    expect(
      isGoogleCalendarConfigured({
        email: '',
        privateKey: 'key',
      })
    ).toBe(false);
    expect(
      isGoogleCalendarConfigured({
        email: 'bot@proj.iam.gserviceaccount.com',
        privateKey: '',
      })
    ).toBe(false);
    expect(
      isGoogleCalendarConfigured({
        email: 'bot@proj.iam.gserviceaccount.com',
        privateKey: '""',
      })
    ).toBe(false);
    expect(
      isGoogleCalendarConfigured({
        email: 'bot@proj.iam.gserviceaccount.com',
        privateKey: '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
      })
    ).toBe(true);
  });

  it('normalizes escaped \\n newlines and surrounding quotes in private keys', () => {
    const raw = '"-----BEGIN PRIVATE KEY-----\\r\\nLINE1\\nLINE2\\n-----END PRIVATE KEY-----"';
    expect(normalizePrivateKey(raw)).toBe(
      '-----BEGIN PRIVATE KEY-----\nLINE1\nLINE2\n-----END PRIVATE KEY-----'
    );
  });

  it('signs a valid RS256 Service Account JWT verifiable with the RSA public key', () => {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });

    const jwt = createServiceAccountJwt(
      'js-nails-bot@project.iam.gserviceaccount.com',
      privateKey,
      1_700_000_000
    );
    const parts = jwt.split('.');
    expect(parts).toHaveLength(3);

    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    const claim = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    expect(header).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(claim.iss).toBe('js-nails-bot@project.iam.gserviceaccount.com');
    expect(claim.scope).toBe('https://www.googleapis.com/auth/calendar');
    expect(claim.exp).toBe(1_700_003_600);

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    expect(verifier.verify(publicKey, parts[2], 'base64url')).toBe(true);
  });

  it('fetchGoogleCalendarFreeBusy merges multi-calendar busy intervals, exposes zero PII, and throws on error', async () => {
    const { privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });

    const fetchMock = vi
      .fn()
      // OAuth token call
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'tok-123', expires_in: 3600 }),
      })
      // FreeBusy call
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          calendars: {
            'novia@gmail.com': {
              busy: [
                {
                  start: '2026-12-07T16:00:00Z',
                  end: '2026-12-07T18:00:00Z',
                },
              ],
            },
            'personal@gmail.com': {
              busy: [
                {
                  start: '2026-12-08T19:00:00Z',
                  end: '2026-12-08T20:00:00Z',
                },
              ],
            },
          },
        }),
      });

    const intervals = await fetchGoogleCalendarFreeBusy(
      '2026-12-01T00:00:00Z',
      '2026-12-31T23:59:59Z',
      {
        serviceAccountEmail: 'bot@project.iam.gserviceaccount.com',
        privateKey,
        calendarIds: ['novia@gmail.com', 'personal@gmail.com'],
        fetchFn: fetchMock as unknown as typeof fetch,
      }
    );

    expect(intervals).toEqual([
      { startIso: '2026-12-07T16:00:00Z', endIso: '2026-12-07T18:00:00Z' },
      { startIso: '2026-12-08T19:00:00Z', endIso: '2026-12-08T20:00:00Z' },
    ]);

    // Fails closed if Google reports per-calendar error (e.g. calendar not shared)
    const errFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'tok-err', expires_in: 3600 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          calendars: {
            'novia@gmail.com': {
              errors: [{ domain: 'calendar', reason: 'notFound' }],
              busy: [],
            },
          },
        }),
      });

    await expect(
      fetchGoogleCalendarFreeBusy(
        '2026-12-01T00:00:00Z',
        '2026-12-31T23:59:59Z',
        {
          serviceAccountEmail: 'bot@project.iam.gserviceaccount.com',
          privateKey,
          calendarIds: ['novia@gmail.com'],
          fetchFn: errFetch as unknown as typeof fetch,
        }
      )
    ).rejects.toThrow(/Google Calendar FreeBusy/i);
  });

  it('buildGoogleEventPayload uses Q2 purple JS Nails format without Studio; create/delete work as expected', async () => {
    const { privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });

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
        shapeName: 'Almendra (Almond)',
        baseName: 'Soft Gel con Refuerzo - Largo #3',
        retiroName: 'Retiro de gel',
        decors: [
          {
            id: 'DEC-002',
            name: 'Efecto ojo de gato (Cat Eye)',
            count: 4,
            unit: 'Por uña',
            subtotal: 20,
          },
        ],
      },
      subtotal: 370,
      deposit_amount: 50,
      total: 370,
      balance: 320,
      google_event_id: null,
      notes: 'Trae diseño de referencia',
      created_at: '2026-12-01T15:00:00.000Z',
    };

    const payload = buildGoogleEventPayload(sampleAppt);
    expect(payload.summary).toBe(
      '💅 #JSN-001 | Mariana López — Soft Gel con Refuerzo - Largo #3'
    );
    expect(payload.colorId).toBe('3');
    expect(payload.start).toEqual({
      dateTime: '2026-12-07T10:00:00-06:00',
      timeZone: 'America/Mexico_City',
    });
    expect(payload.end).toEqual({
      dateTime: '2026-12-07T12:30:00-06:00',
      timeZone: 'America/Mexico_City',
    });
    expect(payload.description).toContain('2711045293');
    expect(payload.description).toContain('$50 MXN');
    expect(payload.description).toContain('$320 MXN');
    expect(payload.description).not.toMatch(/studio/i);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'tok-abc', expires_in: 3600 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ id: 'gcal-evt-99' }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => 'Not Found',
      });

    const created = await createGoogleCalendarEvent(sampleAppt, {
      serviceAccountEmail: 'bot@project.iam.gserviceaccount.com',
      privateKey,
      calendarIds: ['novia@gmail.com'],
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    expect(created).toEqual({ eventId: 'gcal-evt-99' });

    // 404 on delete is treated as idempotent success
    await expect(
      deleteGoogleCalendarEvent('gcal-evt-99', {
        serviceAccountEmail: 'bot@project.iam.gserviceaccount.com',
        privateKey,
        calendarIds: ['novia@gmail.com'],
        fetchFn: fetchMock as unknown as typeof fetch,
      })
    ).resolves.toBeUndefined();
  });

  it('loadPublicStudioBootstrap merges Google Calendar FreeBusy with Supabase intervals and fails closed on throwOnDbError', async () => {
    const nowUtc = new Date('2026-12-01T15:00:00.000Z');
    const bootstrap = await loadPublicStudioBootstrap({
      throwOnDbError: true,
      nowUtc,
      googleFreeBusyFetcher: async () => [
        {
          // Personal Google Calendar event on Dec 7 13:00-14:30 CDMX (19:00-20:30Z)
          startIso: '2026-12-07T19:00:00.000Z',
          endIso: '2026-12-07T20:30:00.000Z',
        },
      ],
    });

    const day7 = computeDayAvailability(
      '2026-12-07',
      DEFAULT_SCHEDULE_CONFIG,
      bootstrap.busyIntervals,
      bootstrap.blockedRules,
      nowUtc
    );
    expect(day7.slots.find((s) => s.time === '10:00')?.status).toBe('available');
    expect(day7.slots.find((s) => s.time === '13:00')?.status).toBe('unavailable');

    await expect(
      loadPublicStudioBootstrap({
        throwOnDbError: true,
        nowUtc,
        googleFreeBusyFetcher: async () => {
          throw new Error('Google API 500');
        },
      })
    ).rejects.toThrow(/Google API 500/i);

    const api503 = await handleGetAvailability('2026-12', {
      loadAvailabilityInputs: async () => {
        const res = await loadPublicStudioBootstrap({
          throwOnDbError: true,
          nowUtc,
          googleFreeBusyFetcher: async () => {
            throw new Error('Google down');
          },
        });
        return {
          settings: res.studioSettings,
          blockedRules: res.blockedRules,
          busyIntervals: res.busyIntervals,
        };
      },
    });
    expect(api503.status).toBe(503);
    expect(confirmedAppointmentsToBusyIntervals([])).toEqual([]);
  });

  it('Admin confirm checks FreeBusy (409/503), creates Google event, rolls back DB if Google fails, and deletes event on cancel', async () => {
    const okGuard = async () => ({
      ok: true as const,
      user: { id: 'admin-1', email: 'novia@jsnails.com' },
    });

    const pendingRow: AppointmentRecord = {
      id: 'appt-sync-1',
      folio: 'JSN-015',
      client_name: 'Sofía Núñez',
      client_phone: '2711045293',
      appointment_date: '2026-12-07',
      time_slot: '13:00',
      duration_minutes: 150,
      status: 'pending_deposit',
      breakdown_json: {
        shapeName: 'Almendra',
        baseName: 'Gel semipermanente',
        retiroName: null,
        decors: [],
      },
      subtotal: 150,
      deposit_amount: 50,
      total: 150,
      balance: 100,
      google_event_id: null,
      notes: '',
      created_at: '2026-12-01T15:00:00.000Z',
    };

    // 1. Overlapped by personal Google Calendar event -> 409 without touching DB update
    const overlapDb = {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: pendingRow, error: null }),
          }),
        }),
      }),
    };
    const res409 = await handleAdminUpdateAppointment(
      pendingRow.id,
      { status: 'confirmed' },
      {
        requireAdmin: okGuard,
        getServiceClient: () => overlapDb as never,
        googleCalendar: {
          isConfigured: () => true,
          fetchFreeBusy: async () => [
            {
              startIso: '2026-12-07T19:00:00.000Z', // 1:00 PM CDMX
              endIso: '2026-12-07T20:00:00.000Z',
            },
          ],
          createEvent: vi.fn(),
          deleteEvent: vi.fn(),
        },
      }
    );
    expect(res409.status).toBe(409);

    // 2. If createEvent throws after DB update, rollback DB status to pending_deposit and return 503
    const updateCalls: Array<Record<string, unknown>> = [];
    const rollbackDb = {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: pendingRow, error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => {
          updateCalls.push(patch);
          const queryNode = {
            eq: () => queryNode,
            select: () => ({
              single: async () => ({
                data: { ...pendingRow, ...patch },
                error: null,
              }),
            }),
          };
          return queryNode;
        },
      }),
    };

    const resRollback = await handleAdminUpdateAppointment(
      pendingRow.id,
      { status: 'confirmed' },
      {
        requireAdmin: okGuard,
        getServiceClient: () => rollbackDb as never,
        googleCalendar: {
          isConfigured: () => true,
          fetchFreeBusy: async () => [],
          createEvent: async () => {
            throw new Error('Google write failed');
          },
          deleteEvent: vi.fn(),
        },
      }
    );
    expect(resRollback.status).toBe(503);
    expect(updateCalls).toEqual([
      { status: 'confirmed' },
      { status: 'pending_deposit', notes: '' },
    ]);

    // 3. Clean confirm saves google_event_id; cancel deletes Google event and clears google_event_id
    const persistedPatches: Array<Record<string, unknown>> = [];
    const happyDb = {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: pendingRow, error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => {
          persistedPatches.push(patch);
          const queryNode = {
            eq: () => queryNode,
            select: () => ({
              single: async () => ({
                data: { ...pendingRow, ...patch },
                error: null,
              }),
            }),
          };
          return queryNode;
        },
      }),
    };

    const createEventSpy = vi
      .fn()
      .mockResolvedValue({ eventId: 'gcal-evt-2026' });
    const resConfirmOk = await handleAdminUpdateAppointment(
      pendingRow.id,
      { status: 'confirmed' },
      {
        requireAdmin: okGuard,
        getServiceClient: () => happyDb as never,
        googleCalendar: {
          isConfigured: () => true,
          fetchFreeBusy: async () => [],
          createEvent: createEventSpy,
          deleteEvent: vi.fn(),
        },
      }
    );
    expect(resConfirmOk.status).toBe(200);
    const bodyOk = await resConfirmOk.json();
    expect(bodyOk.appointment.google_event_id).toBe('gcal-evt-2026');
    expect(persistedPatches).toContainEqual({ google_event_id: 'gcal-evt-2026' });

    const deleteEventSpy = vi.fn().mockResolvedValue(undefined);
    const confirmedRow = {
      ...pendingRow,
      status: 'confirmed' as const,
      google_event_id: 'gcal-evt-2026',
    };
    const cancelPatches: Array<Record<string, unknown>> = [];
    const cancelDb = {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: confirmedRow, error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => {
          cancelPatches.push(patch);
          return {
            eq: () => ({
              select: () => ({
                single: async () => ({
                  data: { ...confirmedRow, ...patch },
                  error: null,
                }),
              }),
            }),
          };
        },
      }),
    };
    const resCancel = await handleAdminUpdateAppointment(
      confirmedRow.id,
      { status: 'cancelled' },
      {
        requireAdmin: okGuard,
        getServiceClient: () => cancelDb as never,
        googleCalendar: {
          isConfigured: () => true,
          fetchFreeBusy: vi.fn(),
          createEvent: vi.fn(),
          deleteEvent: deleteEventSpy,
        },
      }
    );
    expect(resCancel.status).toBe(200);
    expect(deleteEventSpy).toHaveBeenCalledWith('gcal-evt-2026');
    expect(cancelPatches).toEqual([
      { status: 'cancelled', google_event_id: null },
    ]);

    // 4. Manual confirmed appointment creates Google event and rolls back delete if Google fails
    const deleteRowSpy = vi.fn().mockResolvedValue({ error: null });
    const manualDb = {
      from: () => ({
        insert: () => ({
          select: () => ({
            single: async () => ({
              data: { ...pendingRow, id: 'manual-9', status: 'confirmed' },
              error: null,
            }),
          }),
        }),
        delete: () => ({
          eq: deleteRowSpy,
        }),
      }),
    };
    const resManualFail = await handleAdminCreateAppointment(
      {
        clientName: 'Andrea Torres',
        appointmentDate: '2026-12-09',
        timeSlot: '10:00',
        status: 'confirmed',
        total: 300,
      },
      {
        requireAdmin: okGuard,
        getServiceClient: () => manualDb as never,
        googleCalendar: {
          isConfigured: () => true,
          fetchFreeBusy: async () => [],
          createEvent: async () => {
            throw new Error('GCal error');
          },
          deleteEvent: vi.fn(),
        },
      }
    );
    expect(resManualFail.status).toBe(503);
    expect(deleteRowSpy).toHaveBeenCalledWith('id', 'manual-9');

    // 5. If saving google_event_id fails in DB after createEvent, deleteEvent rolls back orphan and returns 503
    const orphanDeleteSpy = vi.fn().mockResolvedValue(undefined);
    const orphanDb = {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: pendingRow, error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => {
          const isSavingEventId = 'google_event_id' in patch;
          const queryNode = {
            eq: () => queryNode,
            select: () => ({
              single: async () =>
                isSavingEventId
                  ? { data: null, error: { message: 'write failed' } }
                  : { data: { ...pendingRow, ...patch }, error: null },
            }),
          };
          return queryNode;
        },
      }),
    };
    const resOrphanSaveFail = await handleAdminUpdateAppointment(
      pendingRow.id,
      { status: 'confirmed' },
      {
        requireAdmin: okGuard,
        getServiceClient: () => orphanDb as never,
        googleCalendar: {
          isConfigured: () => true,
          fetchFreeBusy: async () => [],
          createEvent: async () => ({ eventId: 'evt-orphan-1' }),
          deleteEvent: orphanDeleteSpy,
        },
      }
    );
    expect(resOrphanSaveFail.status).toBe(503);
    expect(orphanDeleteSpy).toHaveBeenCalledWith('evt-orphan-1');
  });

  it('chunks FreeBusy queries >60 days to avoid Google 90-day limit and flags availabilityUnavailable on SSR failure', async () => {
    const { privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'tok-chunk', expires_in: 3600 }),
      })
      .mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          calendars: { primary: { busy: [] } },
        }),
      });

    // 150-day range must be split into 3 chunks (<= 60 days each) + 1 token call = 4 fetches
    await fetchGoogleCalendarFreeBusy(
      '2026-12-01T00:00:00Z',
      '2027-04-30T00:00:00Z',
      {
        serviceAccountEmail: 'bot@project.iam.gserviceaccount.com',
        privateKey,
        calendarIds: ['primary'],
        fetchFn: fetchMock as unknown as typeof fetch,
      }
    );
    expect(fetchMock).toHaveBeenCalledTimes(4);

    // SSR fallback sets availabilityUnavailable: true when Google FreeBusy errors
    const ssrRes = await loadPublicStudioBootstrap({
      throwOnDbError: false,
      nowUtc: new Date('2026-12-01T15:00:00.000Z'),
      googleFreeBusyFetcher: async () => {
        throw new Error('Google outage');
      },
    });
    expect(ssrRes.availabilityUnavailable).toBe(true);
  });
});
