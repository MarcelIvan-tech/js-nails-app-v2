import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdminSession } from '@/lib/supabase/admin-guard';

export const dynamic = 'force-dynamic';

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const guard = await requireAdminSession();

  if (!guard.ok) {
    if (guard.status === 503) {
      return (
        <div className="min-h-screen bg-goth-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg glass-panel rounded-3xl p-6 sm:p-8 border border-amber-500/40 space-y-4">
            <h1 className="font-gothic text-3xl text-metallic-lilac">
              JS Nails — Panel Admin
            </h1>
            <p className="text-sm text-slate-300">
              Para activar el panel de administración primero conecta tu proyecto gratuito de{' '}
              <strong>Supabase</strong> agregando las variables de entorno en{' '}
              <code className="font-mono text-lilac-300">.env.local</code> y Netlify:
            </p>
            <ul className="text-xs font-mono text-amber-200 space-y-1 bg-goth-900 p-4 rounded-2xl border border-slate-800">
              <li>NEXT_PUBLIC_SUPABASE_URL</li>
              <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
              <li>SUPABASE_SERVICE_ROLE_KEY</li>
              <li>ADMIN_ALLOWED_EMAILS</li>
            </ul>
            <Link
              href="/"
              className="inline-block px-4 py-2 rounded-xl bg-lilac-600 text-white text-xs font-bold"
            >
              Volver al cotizador
            </Link>
          </div>
        </div>
      );
    }
    redirect('/admin/login');
  }

  return <>{children}</>;
}
