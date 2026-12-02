import { NextResponse } from 'next/server';
import {
  handleAdminCreateService,
  handleAdminListServices,
} from '@/lib/admin-api';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handleAdminListServices();
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return handleAdminCreateService(body);
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
}
