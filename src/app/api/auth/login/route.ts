import { NextResponse } from 'next/server';
import { handleAdminLoginRequest } from '@/lib/supabase/admin-guard';

export async function POST(request: Request) {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Formato de solicitud inválido.' },
      { status: 400 }
    );
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json(
      { error: 'Formato de solicitud inválido.' },
      { status: 400 }
    );
  }
  return handleAdminLoginRequest(body as { email?: string; password?: string });
}
