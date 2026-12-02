'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';

export function AdminLoginForm({
  supabaseReady,
}: {
  supabaseReady: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo iniciar sesión.');
        setLoading(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setErrorMsg('Error de red al conectar con el servidor.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-goth-950 text-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md glass-panel rounded-3xl p-6 sm:p-8 border border-lilac-500/35 shadow-2xl space-y-6">
        <div className="text-center space-y-1.5">
          <div className="font-gothic text-4xl text-metallic-lilac">JS Nails</div>
          <p className="text-xs font-luxury uppercase tracking-[0.22em] text-slate-300">
            Acceso Privado Administrador
          </p>
        </div>

        {!supabaseReady && (
          <div className="rounded-2xl bg-amber-950/40 border border-amber-500/40 p-3.5 text-xs text-amber-200 leading-relaxed">
            <strong>Falta conectar Supabase:</strong> configura{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>,{' '}
            <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> y{' '}
            <code className="font-mono">ADMIN_ALLOWED_EMAILS</code> en tu entorno para habilitar el acceso.
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-950/60 border border-rose-500/50 px-4 py-3 text-xs text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
            >
              <Mail className="w-3.5 h-3.5 inline text-lilac-300 mr-1.5" />
              Correo electrónico
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ejemplo.com"
              className="w-full rounded-xl bg-goth-900 border border-slate-700 focus:border-lilac-400 focus:outline-none px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
            >
              <KeyRound className="w-3.5 h-3.5 inline text-lilac-300 mr-1.5" />
              Contraseña
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl bg-goth-900 border border-slate-700 focus:border-lilac-400 focus:outline-none px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !supabaseReady}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-lilac-600 to-purple-600 hover:from-lilac-500 hover:to-purple-500 text-white font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Verificando...' : 'Entrar al Panel'}</span>
          </button>
        </form>

        <div className="pt-2 border-t border-slate-800 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-lilac-200 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al cotizador</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
