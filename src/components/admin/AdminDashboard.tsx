'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CalendarClock,
  ClipboardList,
  ExternalLink,
  Image as ImageIcon,
  LogOut,
  Sparkles,
  Tag,
} from 'lucide-react';
import type {
  AppointmentRecord,
  GalleryPhoto,
  ServiceItem,
  StudioSettings,
} from '@/lib/types';
import { AdminAppointmentsTab } from './AdminAppointmentsTab';
import { AdminCatalogTab } from './AdminCatalogTab';
import {
  AdminScheduleTab,
  type BlockedDateRow,
} from './AdminScheduleTab';
import { AdminGalleryConfigTab } from './AdminGalleryConfigTab';

type AdminTab = 'appointments' | 'catalog' | 'schedule' | 'gallery';

export function AdminDashboard({
  adminEmail,
  initialAppointments,
  initialServices,
  initialSettings,
  initialBlockedDates,
  initialGalleryPhotos,
}: {
  adminEmail: string;
  initialAppointments: AppointmentRecord[];
  initialServices: ServiceItem[];
  initialSettings: StudioSettings;
  initialBlockedDates: BlockedDateRow[];
  initialGalleryPhotos: GalleryPhoto[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('appointments');
  const [appointments, setAppointments] = useState(initialAppointments);
  const [services, setServices] = useState(initialServices);
  const [settings, setSettings] = useState(initialSettings);
  const [blockedDates, setBlockedDates] = useState(initialBlockedDates);
  const [photos, setPhotos] = useState(initialGalleryPhotos);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'appointments', label: 'Solicitudes y Citas', icon: ClipboardList },
    { id: 'catalog', label: 'Catálogo y Precios', icon: Tag },
    { id: 'schedule', label: 'Horarios y Días', icon: CalendarClock },
    { id: 'gallery', label: 'Galería y Config', icon: ImageIcon },
  ];

  return (
    <div className="min-h-screen bg-goth-950 text-slate-100 pb-16">
      <header className="sticky top-0 z-40 bg-goth-950/95 backdrop-blur-md border-b border-lilac-500/25 px-4 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-gothic text-2xl sm:text-3xl text-metallic-lilac">
                JS Nails
              </span>
              <span className="text-xs font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-lilac-950 border border-lilac-500/40 text-lilac-200">
                Panel Admin
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Sesión: {adminEmail}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="px-3 py-1.5 rounded-xl bg-goth-900 hover:bg-goth-850 border border-lilac-500/35 text-xs font-semibold text-lilac-200 flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Ver Cotizador</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-goth-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/40 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {toast && (
          <div
            role="status"
            className="rounded-2xl bg-lilac-950/85 border border-lilac-400/50 px-4 py-2.5 text-xs text-lilac-100 flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-lilac-300 flex-shrink-0" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-[11px] text-lilac-300 hover:text-white cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* 4 Mobile-First Module Tabs */}
        <div
          role="tablist"
          aria-label="Módulos de administración"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-lilac-600/25 border-lilac-400 text-white shadow-[0_0_16px_rgba(167,139,250,0.25)]'
                    : 'bg-goth-900 border-slate-800 text-slate-300 hover:border-lilac-500/40'
                }`}
              >
                <Icon className="w-4 h-4 text-lilac-300 flex-shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <section className="glass-panel rounded-3xl p-4 sm:p-6">
          {activeTab === 'appointments' && (
            <AdminAppointmentsTab
              appointments={appointments}
              defaultDeposit={settings.depositAmount}
              defaultDuration={settings.slotDurationMinutes}
              timeSlots={settings.timeSlots}
              onAppointmentsChange={setAppointments}
              onNotify={notify}
            />
          )}

          {activeTab === 'catalog' && (
            <AdminCatalogTab
              services={services}
              onServicesChange={setServices}
              onNotify={notify}
            />
          )}

          {activeTab === 'schedule' && (
            <AdminScheduleTab
              settings={settings}
              blockedDates={blockedDates}
              onSettingsChange={setSettings}
              onBlockedDatesChange={setBlockedDates}
              onNotify={notify}
            />
          )}

          {activeTab === 'gallery' && (
            <AdminGalleryConfigTab
              photos={photos}
              settings={settings}
              onPhotosChange={setPhotos}
              onSettingsChange={setSettings}
              onNotify={notify}
            />
          )}
        </section>
      </main>
    </div>
  );
}
