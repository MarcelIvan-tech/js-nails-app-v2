import { NextResponse } from 'next/server';
import {
  handleAdminCreateAppointment,
  handleAdminListAppointments,
} from '@/lib/admin-api';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handleAdminListAppointments();
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return handleAdminCreateAppointment(body);
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
}
