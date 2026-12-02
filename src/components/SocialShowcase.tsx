'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ExternalLink, Lock, MapPin, Share2 } from 'lucide-react';
import type { GalleryPhoto } from '@/lib/types';

function InstagramMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const DEFAULT_POSTS: GalleryPhoto[] = Array.from({ length: 9 }, (_, i) => ({
  id: `default-${i + 1}`,
  imageUrl: `/assets/instagram/post-${i + 1}.webp`,
  storagePath: null,
  caption: `Trabajo JS Nails ${i + 1}`,
  sortOrder: i + 1,
  isVisible: true,
}));

const INSTAGRAM_URL =
  'https://www.instagram.com/_j.s_nails_?stkn=OXhpdjAzeTRpZmo3';
const FACEBOOK_URL = 'https://www.facebook.com/share/19QGrfbAjf/';

function formatDisplayPhone(waDigits: string): string {
  const digits = waDigits.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('52')) {
    const local = digits.slice(2);
    return `+52 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }
  return `+${digits || '52 271 104 5293'}`;
}

export function SocialShowcase({
  galleryPhotos = DEFAULT_POSTS,
  whatsappPhone = '522711045293',
  depositAmount = 50,
  isAdmin = false,
}: {
  galleryPhotos?: GalleryPhoto[];
  whatsappPhone?: string;
  depositAmount?: number;
  isAdmin?: boolean;
}) {
  const visiblePhotos = galleryPhotos.filter((p) => p.isVisible);
  const displayPhotos = visiblePhotos.length > 0 ? visiblePhotos : DEFAULT_POSTS;

  return (
    <div className="space-y-6">
      {/* Instagram Showcase */}
      <section className="glass-panel rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-5 border-b border-goth-700/70 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <Image
              src="/assets/instagram/profile-pic.jpg"
              alt="JS Nails @_j.s_nails_"
              width={48}
              height={48}
              className="w-12 h-12 rounded-full object-cover border-2 border-lilac-400"
            />
            <div>
              <h2 className="text-lg sm:text-xl font-luxury font-bold text-white flex items-center justify-center sm:justify-start gap-2">
                <InstagramMark className="w-5 h-5 text-lilac-300" />
                <span>@_j.s_nails_</span>
              </h2>
              <p className="text-xs text-slate-300 flex items-center justify-center sm:justify-start gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-lilac-300" />
                <span>@jennifer.juarez_sk8 • Monte Blanco, Fortín</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-center font-mono text-xs">
            <div>
              <strong className="block text-sm text-white">186</strong>
              <span className="text-slate-400">posts</span>
            </div>
            <div>
              <strong className="block text-sm text-white">398</strong>
              <span className="text-slate-400">seguidores</span>
            </div>
            <div>
              <strong className="block text-sm text-white">424</strong>
              <span className="text-slate-400">siguiendo</span>
            </div>
          </div>

          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-bold text-xs tracking-wider uppercase shadow-md"
          >
            <span>Abrir Instagram</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-5">
          {displayPhotos.map((photo) => (
            <a
              key={photo.id}
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square rounded-2xl overflow-hidden border border-lilac-500/20 bg-goth-900"
            >
              <Image
                src={photo.imageUrl}
                alt={photo.caption || 'Trabajo JS Nails'}
                width={320}
                height={320}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </a>
          ))}
        </div>
      </section>

      {/* Official Facebook Link */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div>
          <h3 className="text-lg font-luxury font-bold text-white flex items-center justify-center sm:justify-start gap-2">
            <Share2 className="w-4 h-4 text-lilac-300" />
            <span>Página de Facebook</span>
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Avisos de agenda, nuevos sets góticos y novedades de nuestra comunidad.
          </p>
        </div>

        <a
          href={FACEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs tracking-wider uppercase shadow-md flex-shrink-0"
        >
          <span>Página de Facebook</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </section>

      {/* Footer (Without 'Studio') */}
      <footer className="pt-4 pb-6 text-center text-xs text-slate-400 space-y-2">
        <div className="font-luxury text-slate-200 tracking-wider">
          JS NAILS ♰ THE BLACK PARADE ATELIER
        </div>
        <p>
          Manicura combinada rusa/híbrida incluida • Atención previa cita • Anticipo fijo ${depositAmount} MXN
        </p>
        <p className="text-[11px] text-slate-500 font-mono">
          WhatsApp oficial: {formatDisplayPhone(whatsappPhone)}
        </p>
        {!isAdmin && (
          <div className="pt-2">
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-goth-900/75 hover:bg-goth-850 border border-slate-800 hover:border-lilac-500/40 text-[11px] text-slate-400 hover:text-lilac-200 transition-colors"
            >
              <Lock className="w-3 h-3 text-lilac-300" />
              <span>Iniciar sesión</span>
            </Link>
          </div>
        )}
      </footer>
    </div>
  );
}
