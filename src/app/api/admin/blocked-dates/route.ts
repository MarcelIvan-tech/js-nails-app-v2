import { NextResponse } from 'next/server';
import { handleAdminCreateBlockedDate } from '@/lib/admin-api';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return handleAdminCreateBlockedDate(body);
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
}
