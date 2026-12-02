import { NextResponse } from 'next/server';
import { handleAdminLoginRequest } from '@/lib/supabase/admin-guard';

export async function POST(request: Request) {
  let body: { email?: string; password?: string } = {};
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json(
      { error: 'Formato de solicitud inválido.' },
      { status: 400 }
    );
  }
  return handleAdminLoginRequest(body);
}
