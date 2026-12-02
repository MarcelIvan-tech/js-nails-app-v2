import { NextResponse } from 'next/server';
import {
  isAllowedAdminEmail,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from '@/lib/admin-auth';
import { createSupabaseServerClient } from './server';

export type AdminGuardResult =
  | { ok: true; user: { id: string; email: string } }
  | { ok: false; status: 401 | 403 | 503; error: string };

export interface AdminGuardDeps {
  isConfigured?: () => boolean;
  isAdminConfigured?: () => boolean;
  getServerClient?: () => Promise<Awaited<ReturnType<typeof createSupabaseServerClient>>>;
  allowedEmailsRaw?: string;
}

export async function requireAdminSession(
  deps?: AdminGuardDeps
): Promise<AdminGuardResult> {
  const isConfigured = deps?.isConfigured ?? isSupabaseConfigured;
  const isAdminConfigured =
    deps?.isAdminConfigured ?? isSupabaseAdminConfigured;
  if (!isConfigured() || !isAdminConfigured()) {
    return {
      ok: false,
      status: 503,
      error: 'Supabase no está configurado en este entorno.',
    };
  }

  try {
    const getClient = deps?.getServerClient ?? createSupabaseServerClient;
    const supabase = await getClient();
    const { data, error } = await supabase.auth.getUser();

    if (error || !data?.user || !data.user.email) {
      return {
        ok: false,
        status: 401,
        error: 'Sesión requerida para acceder al panel administrador.',
      };
    }

    const email = data.user.email.trim().toLowerCase();
    const allowed = isAllowedAdminEmail(
      email,
      deps && 'allowedEmailsRaw' in deps
        ? deps.allowedEmailsRaw
        : process.env.ADMIN_ALLOWED_EMAILS
    );

    if (!allowed) {
      return {
        ok: false,
        status: 403,
        error: 'Este correo no está autorizado como administrador de JS Nails.',
      };
    }

    return {
      ok: true,
      user: {
        id: data.user.id,
        email,
      },
    };
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'No se pudo validar la sesión de administrador.',
    };
  }
}

export async function getOptionalAdminSession(deps?: AdminGuardDeps): Promise<{
  authenticated: boolean;
  isAdmin: boolean;
  email: string | null;
}> {
  const guard = await requireAdminSession(deps);
  if (guard.ok) {
    return {
      authenticated: true,
      isAdmin: true,
      email: guard.user.email,
    };
  }
  return {
    authenticated: false,
    isAdmin: false,
    email: null,
  };
}

export async function handleAdminLoginRequest(
  payload: { email?: string; password?: string },
  deps?: AdminGuardDeps
): Promise<NextResponse> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return NextResponse.json(
      { error: 'Formato de solicitud inválido.' },
      { status: 400 }
    );
  }
  const isConfigured = deps?.isConfigured ?? isSupabaseConfigured;
  if (!isConfigured()) {
    return NextResponse.json(
      { error: 'Supabase no está configurado en el servidor.' },
      { status: 503 }
    );
  }

  const email = (
    typeof payload.email === 'string' ? payload.email : ''
  )
    .trim()
    .toLowerCase();
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!email || !password) {
    return NextResponse.json(
      { error: 'Ingresa tu correo y contraseña.' },
      { status: 400 }
    );
  }

  const getClient = deps?.getServerClient ?? createSupabaseServerClient;
  const supabase = await getClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data?.user?.email) {
    return NextResponse.json(
      { error: 'Correo o contraseña incorrectos.' },
      { status: 401 }
    );
  }

  const allowed = isAllowedAdminEmail(
    data.user.email,
    deps && 'allowedEmailsRaw' in deps
      ? deps.allowedEmailsRaw
      : process.env.ADMIN_ALLOWED_EMAILS
  );

  if (!allowed) {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: 'Acceso denegado: este correo no tiene permisos de administrador.' },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: data.user.id,
      email: data.user.email.trim().toLowerCase(),
    },
  });
}
