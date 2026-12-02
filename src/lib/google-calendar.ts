import crypto from 'node:crypto';
import { cdmxSlotStartUtcMs } from './availability';
import type { AppointmentRecord, BusyInterval } from './types';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
const GOOGLE_CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar';
const CDMX_OFFSET_MS = -6 * 60 * 60 * 1000;
const GOOGLE_FETCH_TIMEOUT_MS = 10_000;
const MAX_FREEBUSY_CHUNK_MS = 60 * 24 * 60 * 60 * 1000;

export interface GoogleCalendarRuntimeOptions {
  serviceAccountEmail?: string;
  privateKey?: string;
  calendarIds?: string[];
  fetchFn?: typeof fetch;
}

let cachedAccessToken: {
  cacheKey: string;
  token: string;
  expiresAtMs: number;
} | null = null;

export function clearGoogleTokenCacheForTests(): void {
  cachedAccessToken = null;
}

export function parseGoogleCalendarIds(
  raw: string | undefined = process.env.GOOGLE_CALENDAR_IDS
): string[] {
  if (!raw || !raw.trim()) return ['primary'];
  const parsed = raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : ['primary'];
}

export function normalizePrivateKey(raw: string): string {
  const trimmed = raw.trim();
  const unquoted =
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
      ? trimmed.slice(1, -1)
      : trimmed;
  return unquoted.replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n').trim();
}

export function isGoogleCalendarConfigured(override?: {
  email?: string;
  privateKey?: string;
}): boolean {
  const email = (
    override?.email ?? process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? ''
  ).trim();
  const rawKey =
    override?.privateKey ?? process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? '';
  const key = normalizePrivateKey(rawKey);
  return Boolean(email && key);
}

function getResolvedConfig(opts?: GoogleCalendarRuntimeOptions) {
  const email = (
    opts?.serviceAccountEmail ??
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ??
    ''
  ).trim();
  const rawKey =
    opts?.privateKey ?? process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? '';
  const privateKey = normalizePrivateKey(rawKey);
  const calendarIds =
    opts?.calendarIds && opts.calendarIds.length > 0
      ? opts.calendarIds
      : parseGoogleCalendarIds();
  const fetchFn = opts?.fetchFn ?? fetch;

  if (!email || !privateKey) {
    throw new Error('Google Calendar Service Account credentials are not configured.');
  }

  return {
    email,
    privateKey,
    calendarIds,
    primaryCalendarId: calendarIds[0] || 'primary',
    fetchFn,
  };
}

function buildTokenCacheKey(email: string, privateKey: string): string {
  const keyDigest = crypto
    .createHash('sha256')
    .update(privateKey)
    .digest('hex')
    .slice(0, 16);
  return `${email}:${keyDigest}`;
}

export function createServiceAccountJwt(
  serviceAccountEmail: string,
  privateKeyPem: string,
  nowEpochSeconds: number = Math.floor(Date.now() / 1000)
): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'RS256', typ: 'JWT' })
  ).toString('base64url');

  const claimSet = Buffer.from(
    JSON.stringify({
      iss: serviceAccountEmail,
      scope: GOOGLE_CALENDAR_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat: nowEpochSeconds,
      exp: nowEpochSeconds + 3600,
    })
  ).toString('base64url');

  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(privateKeyPem, 'base64url');

  return `${signingInput}.${signature}`;
}

export async function getGoogleAccessToken(
  opts?: GoogleCalendarRuntimeOptions
): Promise<string> {
  const cfg = getResolvedConfig(opts);
  const cacheKey = buildTokenCacheKey(cfg.email, cfg.privateKey);
  const nowMs = Date.now();

  if (
    cachedAccessToken &&
    cachedAccessToken.cacheKey === cacheKey &&
    cachedAccessToken.expiresAtMs - 60_000 > nowMs
  ) {
    return cachedAccessToken.token;
  }

  const assertion = createServiceAccountJwt(
    cfg.email,
    cfg.privateKey,
    Math.floor(nowMs / 1000)
  );

  const res = await cfg.fetchFn(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
    cache: 'no-store',
    signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`Google OAuth token exchange failed (${res.status}).`);
  }

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) {
    throw new Error('Google OAuth response did not include access_token.');
  }

  const expiresInMs = Math.max(60, Number(data.expires_in) || 3600) * 1000;
  cachedAccessToken = {
    cacheKey,
    token: data.access_token,
    expiresAtMs: nowMs + expiresInMs,
  };

  return data.access_token;
}

async function fetchFreeBusyChunk(
  chunkStartIso: string,
  chunkEndIso: string,
  cfg: ReturnType<typeof getResolvedConfig>,
  token: string
): Promise<BusyInterval[]> {
  const res = await cfg.fetchFn(`${GOOGLE_CALENDAR_API_BASE}/freeBusy`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      timeMin: chunkStartIso,
      timeMax: chunkEndIso,
      timeZone: 'America/Mexico_City',
      items: cfg.calendarIds.map((id) => ({ id })),
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS),
  });

  if (res.status === 401) {
    cachedAccessToken = null;
  }
  if (!res.ok) {
    throw new Error(`Google Calendar FreeBusy request failed (${res.status}).`);
  }

  const data = (await res.json()) as {
    calendars?: Record<
      string,
      {
        errors?: Array<{ domain?: string; reason?: string }>;
        busy?: Array<{ start?: string; end?: string }>;
      }
    >;
  };

  const merged: BusyInterval[] = [];
  const rawCalendars = data.calendars ?? {};
  const lowerLookup = new Map(
    Object.entries(rawCalendars).map(([k, v]) => [k.toLowerCase(), v])
  );

  for (const calId of cfg.calendarIds) {
    const entry = rawCalendars[calId] ?? lowerLookup.get(calId.toLowerCase());
    if (!entry) {
      throw new Error(`Google Calendar FreeBusy missing calendar ${calId}.`);
    }
    if (Array.isArray(entry.errors) && entry.errors.length > 0) {
      const reason = entry.errors.map((e) => e.reason || 'error').join(', ');
      throw new Error(`Google Calendar FreeBusy error (${calId}): ${reason}`);
    }
    for (const block of entry.busy ?? []) {
      if (block.start && block.end) {
        merged.push({
          startIso: block.start,
          endIso: block.end,
        });
      }
    }
  }

  return merged;
}

/**
 * Fetches FreeBusy intervals across configured Google Calendars.
 * Automatically chunks ranges >60 days to stay safely under Google's ~90-day limit.
 */
export async function fetchGoogleCalendarFreeBusy(
  timeMinIso: string,
  timeMaxIso: string,
  opts?: GoogleCalendarRuntimeOptions
): Promise<BusyInterval[]> {
  const cfg = getResolvedConfig(opts);
  const token = await getGoogleAccessToken(opts);

  const startMs = new Date(timeMinIso).getTime();
  const endMs = new Date(timeMaxIso).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return [];
  }

  const chunks: Array<[string, string]> = [];
  let cursor = startMs;
  while (cursor < endMs) {
    const next = Math.min(endMs, cursor + MAX_FREEBUSY_CHUNK_MS);
    chunks.push([new Date(cursor).toISOString(), new Date(next).toISOString()]);
    cursor = next;
  }

  const chunkResults = await Promise.all(
    chunks.map(([cMin, cMax]) => fetchFreeBusyChunk(cMin, cMax, cfg, token))
  );

  return chunkResults.flat();
}

function formatCdmxDateTimeFromUtcMs(utcMs: number): string {
  const shifted = new Date(utcMs + CDMX_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = (shifted.getUTCMonth() + 1).toString().padStart(2, '0');
  const d = shifted.getUTCDate().toString().padStart(2, '0');
  const hh = shifted.getUTCHours().toString().padStart(2, '0');
  const mm = shifted.getUTCMinutes().toString().padStart(2, '0');
  const ss = shifted.getUTCSeconds().toString().padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}-06:00`;
}

export interface GoogleCalendarEventPayload {
  summary: string;
  description: string;
  colorId: string;
  start: { dateTime: string; timeZone: 'America/Mexico_City' };
  end: { dateTime: string; timeZone: 'America/Mexico_City' };
}

export function buildGoogleEventPayload(
  appt: AppointmentRecord
): GoogleCalendarEventPayload {
  const startUtcMs = cdmxSlotStartUtcMs(appt.appointment_date, appt.time_slot);
  const durationMs = Math.max(30, appt.duration_minutes || 150) * 60_000;
  const endUtcMs = startUtcMs + durationMs;

  const baseName = appt.breakdown_json?.baseName ?? 'Servicio personalizado';
  const summary = `💅 #${appt.folio} | ${appt.client_name} — ${baseName}`;

  const decors = Array.isArray(appt.breakdown_json?.decors)
    ? appt.breakdown_json.decors
    : [];
  const decorsText =
    decors.length > 0
      ? decors
          .map((d) => `• ${d.count}x ${d.name} (+$${d.subtotal} MXN)`)
          .join('\n')
      : '• Esmaltado liso (sin extras)';

  const lines = [
    `CLIENTA: ${appt.client_name}`,
    `WHATSAPP: ${appt.client_phone}`,
    `FOLIO: #${appt.folio}`,
    '',
    `BASE: ${baseName}`,
    `PUNTA: ${appt.breakdown_json?.shapeName ?? 'Por confirmar'}`,
    appt.breakdown_json?.retiroName
      ? `RETIRO: ${appt.breakdown_json.retiroName}`
      : 'RETIRO: Ninguno',
    '',
    'DECORACIONES:',
    decorsText,
    '',
    `Subtotal: $${appt.subtotal} MXN`,
    `Total: $${appt.total} MXN`,
    `Anticipo confirmado: $${appt.deposit_amount} MXN`,
    `Saldo por cobrar en cita: $${appt.balance} MXN`,
  ];

  const cleanNotes = (appt.notes ?? '').trim();
  if (cleanNotes) {
    lines.push('', `Notas: ${cleanNotes}`);
  }

  return {
    summary,
    description: lines.join('\n'),
    colorId: '3',
    start: {
      dateTime: formatCdmxDateTimeFromUtcMs(startUtcMs),
      timeZone: 'America/Mexico_City',
    },
    end: {
      dateTime: formatCdmxDateTimeFromUtcMs(endUtcMs),
      timeZone: 'America/Mexico_City',
    },
  };
}

export async function createGoogleCalendarEvent(
  appt: AppointmentRecord,
  opts?: GoogleCalendarRuntimeOptions
): Promise<{ eventId: string }> {
  const cfg = getResolvedConfig(opts);
  const token = await getGoogleAccessToken(opts);
  const payload = buildGoogleEventPayload(appt);

  const res = await cfg.fetchFn(
    `${GOOGLE_CALENDAR_API_BASE}/calendars/${encodeURIComponent(
      cfg.primaryCalendarId
    )}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS),
    }
  );

  if (res.status === 401) {
    cachedAccessToken = null;
  }
  if (!res.ok) {
    throw new Error(`Google Calendar event creation failed (${res.status}).`);
  }

  const data = (await res.json()) as { id?: string };
  if (!data.id) {
    throw new Error('Google Calendar event response did not include an id.');
  }
  return { eventId: data.id };
}

export async function deleteGoogleCalendarEvent(
  eventId: string,
  opts?: GoogleCalendarRuntimeOptions
): Promise<void> {
  const cleanEventId = eventId.trim();
  if (!cleanEventId) {
    return;
  }

  const cfg = getResolvedConfig(opts);
  const token = await getGoogleAccessToken(opts);

  const res = await cfg.fetchFn(
    `${GOOGLE_CALENDAR_API_BASE}/calendars/${encodeURIComponent(
      cfg.primaryCalendarId
    )}/events/${encodeURIComponent(cleanEventId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS),
    }
  );

  if (res.status === 401) {
    cachedAccessToken = null;
  }
  // 204 = deleted, 404/410 = already removed from Google Calendar
  if (res.ok || res.status === 204 || res.status === 404 || res.status === 410) {
    return;
  }

  throw new Error(`Google Calendar event deletion failed (${res.status}).`);
}
