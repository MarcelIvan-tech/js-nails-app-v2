import { NextResponse } from 'next/server';
import { getOptionalAdminSession } from '@/lib/supabase/admin-guard';

export async function GET() {
  const session = await getOptionalAdminSession();
  return NextResponse.json(session);
}
