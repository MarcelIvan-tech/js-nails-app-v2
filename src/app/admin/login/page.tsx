import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { isSupabaseConfigured } from '@/lib/admin-auth';
import { getOptionalAdminSession } from '@/lib/supabase/admin-guard';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getOptionalAdminSession();
  if (session.isAdmin) {
    redirect('/admin');
  }

  return <AdminLoginForm supabaseReady={isSupabaseConfigured()} />;
}
