import { NextResponse } from 'next/server';
import { handleAdminUpdateService } from '@/lib/admin-api';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = await request.json();
    return handleAdminUpdateService(code, body);
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
}
