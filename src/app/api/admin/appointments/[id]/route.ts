import { NextResponse } from 'next/server';
import { handleAdminUpdateAppointment } from '@/lib/admin-api';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    return handleAdminUpdateAppointment(id, body);
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
}
