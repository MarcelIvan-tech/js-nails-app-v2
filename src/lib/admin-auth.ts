export function parseAdminAllowedEmails(
  raw: string | undefined = process.env.ADMIN_ALLOWED_EMAILS
): Set<string> {
  if (!raw) return new Set();
  const emails = raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return new Set(emails);
}

/**
 * Strictly fail-closed email check for Admin authorization.
 * Returns false whenever email or ADMIN_ALLOWED_EMAILS is empty/missing.
 */
export function isAllowedAdminEmail(
  email: string | null | undefined,
  allowedRaw: string | undefined = process.env.ADMIN_ALLOWED_EMAILS
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const allowed = parseAdminAllowedEmails(allowedRaw);
  if (allowed.size === 0) return false;
  return allowed.has(normalized);
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}
