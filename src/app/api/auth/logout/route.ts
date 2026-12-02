import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/admin-auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true });
  }
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore cookie clearing errors if session already expired
  }
  return NextResponse.json({ ok: true });
}
