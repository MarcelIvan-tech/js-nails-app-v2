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
        privateKey: '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
      })
    ).toBe(true);
  });

  it('normalizes escaped \\n newlines and surrounding quotes in private keys', () => {
    const raw = '"-----BEGIN PRIVATE KEY-----\\nLINE1\\nLINE2\\n-----END PRIVATE KEY-----"';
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
});
