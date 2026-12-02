import { NextResponse } from 'next/server';
import {
  handleAdminGetSchedule,
  handleAdminUpdateSchedule,
} from '@/lib/admin-api';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handleAdminGetSchedule();
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    return handleAdminUpdateSchedule(body);
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
}
