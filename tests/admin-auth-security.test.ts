import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  isAllowedAdminEmail,
  parseAdminAllowedEmails,
} from '@/lib/admin-auth';
import {
  requireAdminSession,
  handleAdminLoginRequest,
} from '@/lib/supabase/admin-guard';

describe('Admin allowlist & fail-closed security', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('denies every email when ADMIN_ALLOWED_EMAILS is empty or undefined', () => {
    expect(parseAdminAllowedEmails(undefined).size).toBe(0);
    expect(parseAdminAllowedEmails('').size).toBe(0);
    expect(isAllowedAdminEmail('novia@jsnails.com', undefined)).toBe(false);
    expect(isAllowedAdminEmail('novia@jsnails.com', '')).toBe(false);
    expect(isAllowedAdminEmail('', 'novia@jsnails.com')).toBe(false);
    expect(isAllowedAdminEmail(null, 'novia@jsnails.com')).toBe(false);
  });

  it('accepts exact allowlisted emails case-insensitively and rejects outsiders or substrings', () => {
    const raw = ' Novia@JSNails.com , dev@Marcel.mx ';
    expect(isAllowedAdminEmail('novia@jsnails.com', raw)).toBe(true);
    expect(isAllowedAdminEmail('DEV@marcel.mx', raw)).toBe(true);
    expect(isAllowedAdminEmail('clienta@gmail.com', raw)).toBe(false);
    expect(isAllowedAdminEmail('fake-novia@jsnails.com', raw)).toBe(false);
    expect(isAllowedAdminEmail('novia@jsnails.com.evil.org', raw)).toBe(false);
  });

  it('requireAdminSession returns 503 when Supabase is not configured', async () => {
    const res = await requireAdminSession({
      isConfigured: () => false,
      getServerClient: async () => {
        throw new Error('should not be called');
      },
      allowedEmailsRaw: 'novia@jsnails.com',
    });
    expect(res).toEqual({
      ok: false,
      status: 503,
      error: 'Supabase no está configurado en este entorno.',
    });
  });

  it('requireAdminSession returns 401 when unauthenticated', async () => {
    const res = await requireAdminSession({
      isConfigured: () => true,
      isAdminConfigured: () => true,
      getServerClient: async () =>
        ({
          auth: {
            getUser: async () => ({ data: { user: null }, error: null }),
          },
        }) as never,
      allowedEmailsRaw: 'novia@jsnails.com',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(401);
    }
  });

  it('requireAdminSession returns 403 when authenticated user is NOT in ADMIN_ALLOWED_EMAILS', async () => {
    const res = await requireAdminSession({
      isConfigured: () => true,
      isAdminConfigured: () => true,
      getServerClient: async () =>
        ({
          auth: {
            getUser: async () => ({
              data: { user: { id: 'u-1', email: 'curiosa@gmail.com' } },
              error: null,
            }),
          },
        }) as never,
      allowedEmailsRaw: 'novia@jsnails.com, dev@marcel.mx',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(403);
    }
  });

  it('requireAdminSession returns ok: true for authorized admin email', async () => {
    const res = await requireAdminSession({
      isConfigured: () => true,
      isAdminConfigured: () => true,
      getServerClient: async () =>
        ({
          auth: {
            getUser: async () => ({
              data: { user: { id: 'u-admin', email: 'Novia@JSNails.com' } },
              error: null,
            }),
          },
        }) as never,
      allowedEmailsRaw: 'novia@jsnails.com, dev@marcel.mx',
    });
    expect(res).toEqual({
      ok: true,
      user: { id: 'u-admin', email: 'novia@jsnails.com' },
    });
  });

  it('POST /api/auth/login immediately signs out and returns 403 when signed-in account is not allowlisted', async () => {
    const signOutSpy = vi.fn().mockResolvedValue({ error: null });
    const signInSpy = vi.fn().mockResolvedValue({
      data: { user: { id: 'u-99', email: 'intruso@gmail.com' } },
      error: null,
    });

    const response = await handleAdminLoginRequest(
      { email: 'intruso@gmail.com', password: 'secret' },
      {
        isConfigured: () => true,
        getServerClient: async () =>
          ({
            auth: {
              signInWithPassword: signInSpy,
              signOut: signOutSpy,
            },
          }) as never,
        allowedEmailsRaw: 'novia@jsnails.com, dev@marcel.mx',
      }
    );

    expect(signInSpy).toHaveBeenCalledTimes(1);
    expect(signOutSpy).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(403);
  });
});
