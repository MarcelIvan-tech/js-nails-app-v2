'use client';

import React, {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import {
  computeDayAvailability,
  DEFAULT_SCHEDULE_CONFIG,
  formatTimeLabel,
} from '@/lib/availability';
import {
  FIXED_DEPOSIT_MXN,
  SERVICES_DATABASE,
  STUDIO_WHATSAPP,
} from '@/lib/catalog';
import {
  buildWhatsAppUrl,
  calculateQuote,
  generateWhatsAppMessage,
} from '@/lib/pricing';
import {
  INITIAL_QUOTE_STATE,
  quoteReducer,
  type ExtensionCategory,
} from '@/lib/quote-reducer';
import type {
  BaseCategory,
  BlockedRule,
  BookingSlotSelection,
  BusyInterval,
  DecorFilterCategory,
  GalleryPhoto,
  ServiceItem,
  ShapeId,
  StudioScheduleConfig,
  StudioSettings,
} from '@/lib/types';
import { validateClientForm } from '@/lib/validation';
import { BatParticles, useBatParticles } from './BatParticles';
import { GothicFrame } from './GothicFrame';
import { MobileFloatingBar } from './MobileFloatingBar';
import { SocialShowcase } from './SocialShowcase';
import { StepBaseService } from './StepBaseService';
import {
  StepBookingCalendar,
  type BookingFeedback,
} from './StepBookingCalendar';
import { StepDecorations } from './StepDecorations';
import { StepRetiro } from './StepRetiro';
import { StepShapeSelector } from './StepShapeSelector';

interface CotizadorAppProps {
  nowUtc?: Date;
  scheduleConfig?: StudioScheduleConfig;
  studioSettings?: StudioSettings;
  servicesCatalog?: Record<string, ServiceItem>;
  galleryPhotos?: GalleryPhoto[];
  initialBusyIntervals?: BusyInterval[];
  initialBlockedRules?: BlockedRule[];
  availabilityUnavailable?: boolean;
  initialIsAdmin?: boolean;
  adminEmail?: string | null;
  persistAppointments?: boolean;
}

// Hydration-safe external clock store (null during SSR, live 30s tick on client)
let cachedClientClock: Date | null = null;
function getClientClockSnapshot(): Date {
  if (!cachedClientClock) {
    cachedClientClock = new Date();
  }
  return cachedClientClock;
}
function getServerClockSnapshot(): Date | null {
  return null;
}
function subscribeClientClock(listener: () => void): () => void {
  const id = window.setInterval(() => {
    cachedClientClock = new Date();
    listener();
  }, 30_000);
  return () => window.clearInterval(id);
}

export function CotizadorApp({
  nowUtc,
  scheduleConfig,
  studioSettings,
  servicesCatalog = SERVICES_DATABASE,
  galleryPhotos,
  initialBusyIntervals = [],
  initialBlockedRules = [],
  availabilityUnavailable = false,
  initialIsAdmin = false,
  adminEmail = null,
  persistAppointments = false,
}: CotizadorAppProps) {
  const router = useRouter();
  const [state, dispatch] = useReducer(quoteReducer, INITIAL_QUOTE_STATE);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingFeedback, setBookingFeedback] =
    useState<BookingFeedback | null>(null);

  const effectiveSchedule: StudioScheduleConfig =
    studioSettings ?? scheduleConfig ?? DEFAULT_SCHEDULE_CONFIG;
  const depositAmount = studioSettings?.depositAmount ?? FIXED_DEPOSIT_MXN;
  const studioWhatsapp = studioSettings?.whatsappPhone ?? STUDIO_WHATSAPP;

  const liveClientClock = useSyncExternalStore(
    subscribeClientClock,
    getClientClockSnapshot,
    getServerClockSnapshot
  );
  const effectiveNow = nowUtc ?? liveClientClock;

  const toastTimerRef = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  const { particles, spawnBats } = useBatParticles();

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const summary = useMemo(
    () => calculateQuote(state, servicesCatalog, depositAmount),
    [state, servicesCatalog, depositAmount]
  );

  const baseValidation = useMemo(
    () =>
      validateClientForm(
        {
          baseId: state.baseId,
          clientName: state.clientName,
          clientPhone: state.clientPhone,
          selectedDate: state.selectedDate,
          selectedTime: state.selectedTime,
        },
        servicesCatalog
      ),
    [
      state.baseId,
      state.clientName,
      state.clientPhone,
      state.selectedDate,
      state.selectedTime,
      servicesCatalog,
    ]
  );

  // Also ensure the chosen slot has not expired across the lead-time boundary
  const slotStillAvailable = useMemo(() => {
    if (!state.selectedDate || !state.selectedTime || !effectiveNow) return true;
    const day = computeDayAvailability(
      state.selectedDate,
      effectiveSchedule,
      initialBusyIntervals,
      initialBlockedRules,
      effectiveNow
    );
    const matched = day.slots.find((s) => s.time === state.selectedTime);
    return matched?.status === 'available';
  }, [
    state.selectedDate,
    state.selectedTime,
    effectiveNow,
    effectiveSchedule,
    initialBusyIntervals,
    initialBlockedRules,
  ]);

  const validation = useMemo(() => {
    if (baseValidation.isValid && !slotStillAvailable) {
      return {
        ...baseValidation,
        isValid: false,
        slotValid: false,
        firstErrorField: 'slot' as const,
        errorMsg:
          'El horario seleccionado ya no cumple la antelación mínima o fue ocupado. Elige otro turno disponible.',
      };
    }
    return baseValidation;
  }, [baseValidation, slotStillAvailable]);

  const selectedSlot: BookingSlotSelection | null =
    state.selectedDate && state.selectedTime
      ? {
          date: state.selectedDate,
          time: state.selectedTime,
          label: formatTimeLabel(state.selectedTime),
        }
      : null;

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3400);
  };

  const spawnAtEvent = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || rect.left + rect.width / 2;
    const y = e.clientY || rect.top + rect.height / 2;
    spawnBats(x, y);
  };

  const handleSelectShape = (
    shapeId: ShapeId,
    e: React.MouseEvent<HTMLElement>
  ) => {
    dispatch({ type: 'SELECT_SHAPE', shapeId });
    spawnAtEvent(e);
  };

  const handleSwitchTab = (tab: BaseCategory) => {
    dispatch({ type: 'SWITCH_BASE_TAB', tab });
  };

  const handleToggleBaseService = (
    serviceId: string,
    e: React.MouseEvent<HTMLElement>
  ) => {
    dispatch({ type: 'TOGGLE_BASE_SERVICE', serviceId });
    spawnAtEvent(e);
  };

  const handleAdjustExtensionLength = (
    category: ExtensionCategory,
    delta: number,
    e: React.MouseEvent<HTMLElement>
  ) => {
    dispatch({ type: 'ADJUST_EXTENSION_LENGTH', category, delta });
    spawnAtEvent(e);
  };

  const handleSelectRetiro = (
    retiroId: string,
    e: React.MouseEvent<HTMLElement>
  ) => {
    dispatch({ type: 'SELECT_RETIRO', retiroId });
    spawnAtEvent(e);
  };

  const handleChangeDecorCount = (
    decorId: string,
    delta: number,
    e: React.MouseEvent<HTMLElement>
  ) => {
    dispatch({ type: 'CHANGE_DECOR_COUNT', decorId, delta });
    spawnAtEvent(e);
  };

  const handleSetFilter = (filter: DecorFilterCategory) => {
    dispatch({ type: 'SET_DECOR_FILTER', filter });
  };

  const handleSelectTime = (
    time: string,
    e: React.MouseEvent<HTMLElement>
  ) => {
    dispatch({ type: 'SELECT_TIME', time });
    spawnAtEvent(e);
  };

  const handleAdminLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network hiccup during signout
    }
    setIsAdmin(false);
    triggerToast('Sesión de administrador cerrada.');
    router.refresh();
  };

  const handleSendWhatsApp = async () => {
    setBookingFeedback(null);

    if (!validation.isValid) {
      setDrawerOpen(false);
      setShowValidationErrors(true);
      setBookingFeedback({ type: 'error', message: validation.errorMsg });
      triggerToast(validation.errorMsg);

      if (validation.firstErrorField === 'base') {
        document
          .getElementById('section-base-service')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (validation.firstErrorField === 'slot') {
        document
          .getElementById('section-calendar-form')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (validation.firstErrorField === 'name') {
        nameInputRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        nameInputRef.current?.focus();
      } else if (validation.firstErrorField === 'phone') {
        phoneInputRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        phoneInputRef.current?.focus();
      }
      return;
    }

    let createdFolio: string | null = null;

    if (persistAppointments && state.selectedDate && state.selectedTime) {
      if (isSubmitting) return;
      setIsSubmitting(true);
      try {
        const res = await fetch('/api/appointments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            shapeId: state.shapeId,
            baseId: state.baseId,
            retiroId: state.retiroId,
            decorations: state.decorations,
            appointmentDate: state.selectedDate,
            timeSlot: state.selectedTime,
            clientName: state.clientName,
            clientPhone: validation.normalizedPhone,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          appointment?: { folio?: string | null };
        };
        if (!res.ok) {
          const errMessage =
            data.error || 'No se pudo registrar tu solicitud. Intenta de nuevo.';
          setBookingFeedback({ type: 'error', message: errMessage });
          triggerToast(errMessage);
          if (res.status === 409) {
            router.refresh();
          }
          setIsSubmitting(false);
          return;
        }
        createdFolio = data.appointment?.folio ?? null;
      } catch {
        // Offline / network fallback keeps WhatsApp opening
      } finally {
        setIsSubmitting(false);
      }
    }

    const message = generateWhatsAppMessage(
      state,
      state.clientName,
      validation.normalizedPhone,
      selectedSlot,
      {
        catalog: servicesCatalog,
        depositAmount,
        studioWhatsapp,
        folio: createdFolio,
      }
    );
    const url = buildWhatsAppUrl(message, studioWhatsapp);
    setBookingFeedback({
      type: 'success',
      folio: createdFolio,
      whatsappUrl: url,
    });

    const popup = window.open(url, '_blank');
    if (popup) {
      popup.opener = null;
    } else if (
      typeof navigator !== 'undefined' &&
      !/jsdom/i.test(navigator.userAgent)
    ) {
      window.location.assign(url);
    }

    triggerToast(
      createdFolio
        ? `Solicitud #${createdFolio} registrada. Abriendo WhatsApp...`
        : 'Abriendo WhatsApp con tu cotización oficial...'
    );
  };

  const handleCopySummary = async () => {
    const message = generateWhatsAppMessage(
      state,
      state.clientName,
      validation.normalizedPhone || state.clientPhone,
      selectedSlot,
      {
        catalog: servicesCatalog,
        depositAmount,
        studioWhatsapp,
      }
    );
    try {
      await navigator.clipboard.writeText(message);
      triggerToast('Cotización copiada al portapapeles.');
    } catch {
      triggerToast('No se pudo copiar automáticamente.');
    }
  };

  const handleReset = () => {
    dispatch({ type: 'RESET_ALL' });
    setShowValidationErrors(false);
    setBookingFeedback(null);
    setDrawerOpen(false);
    triggerToast('Cotizador reiniciado a $0 MXN');
  };

  return (
    <GothicFrame>
      <BatParticles particles={particles} />

      {/* Admin Active Bar (Hidden for normal public users) */}
      {isAdmin && (
        <div className="mb-5 rounded-2xl bg-lilac-950/90 border border-lilac-400/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2 text-xs text-lilac-100">
            <ShieldCheck className="w-4 h-4 text-lilac-300 flex-shrink-0" />
            <span className="font-bold">Modo Admin activo</span>
            {adminEmail && (
              <span className="hidden sm:inline text-lilac-300/80 font-mono">
                • {adminEmail}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="px-3 py-1.5 rounded-xl bg-lilac-600 hover:bg-lilac-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Ir al Panel</span>
            </Link>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="px-3 py-1.5 rounded-xl bg-goth-900 hover:bg-rose-950/60 text-slate-200 hover:text-rose-200 border border-slate-700 hover:border-rose-500/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="alert"
          className="fixed top-20 right-4 z-50 max-w-sm rounded-2xl bg-goth-900/95 border border-lilac-400/50 px-4 py-3 text-xs sm:text-sm font-medium text-white shadow-2xl flex items-center gap-2.5"
        >
          <Sparkles className="w-4 h-4 text-lilac-300 flex-shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Trust & Hygiene Pill Header */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2.5 text-[11px] font-mono text-slate-200">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-goth-900/90 border border-lilac-500/35">
          <ShieldCheck className="w-3.5 h-3.5 text-lilac-300" />
          Herramientas esterilizadas
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-goth-900/90 border border-lilac-500/35">
          <Sparkles className="w-3.5 h-3.5 text-lilac-300" />
          Manicura combinada incluida
        </span>
      </div>

      {/* Main 5-Step Flow */}
      <div className="space-y-6">
        <StepShapeSelector
          selectedShape={state.shapeId}
          onSelectShape={handleSelectShape}
        />

        <StepBaseService
          activeTab={state.activeTab}
          selectedBaseId={state.baseId}
          selectedShape={state.shapeId}
          categoryLengths={state.categoryLengths}
          catalog={servicesCatalog}
          onSwitchTab={handleSwitchTab}
          onToggleBaseService={handleToggleBaseService}
          onAdjustExtensionLength={handleAdjustExtensionLength}
        />

        <StepRetiro
          selectedRetiroId={state.retiroId}
          catalog={servicesCatalog}
          onSelectRetiro={handleSelectRetiro}
        />

        <StepDecorations
          decorations={state.decorations}
          activeFilter={state.decorFilter}
          catalog={servicesCatalog}
          onSetFilter={handleSetFilter}
          onChangeDecorCount={handleChangeDecorCount}
          onClearDecorations={() => dispatch({ type: 'CLEAR_DECORATIONS' })}
        />

        <StepBookingCalendar
          selectedDate={state.selectedDate}
          selectedTime={state.selectedTime}
          clientName={state.clientName}
          clientPhone={state.clientPhone}
          summary={summary}
          validation={validation}
          showValidationErrors={showValidationErrors}
          scheduleConfig={effectiveSchedule}
          busyIntervals={initialBusyIntervals}
          blockedRules={initialBlockedRules}
          availabilityUnavailable={availabilityUnavailable}
          depositAmount={depositAmount}
          studioWhatsapp={studioWhatsapp}
          isAdmin={isAdmin}
          isSubmitting={isSubmitting}
          bookingFeedback={bookingFeedback}
          onToast={triggerToast}
          nowUtc={effectiveNow}
          nameInputRef={nameInputRef}
          phoneInputRef={phoneInputRef}
          onSelectDate={(date) => dispatch({ type: 'SELECT_DATE', date })}
          onSelectTime={handleSelectTime}
          onChangeClientName={(name) =>
            dispatch({ type: 'SET_CLIENT_NAME', name })
          }
          onChangeClientPhone={(phone) =>
            dispatch({ type: 'SET_CLIENT_PHONE', phone })
          }
          onSendWhatsApp={handleSendWhatsApp}
          onCopySummary={handleCopySummary}
          onReset={handleReset}
        />

        <SocialShowcase
          galleryPhotos={galleryPhotos}
          whatsappPhone={studioWhatsapp}
          depositAmount={depositAmount}
          isAdmin={isAdmin}
        />
      </div>

      <MobileFloatingBar
        summary={summary}
        depositAmount={depositAmount}
        selectedSlot={selectedSlot}
        drawerOpen={drawerOpen}
        onOpenDrawer={() => setDrawerOpen(true)}
        onCloseDrawer={() => setDrawerOpen(false)}
        onSendWhatsAppFromDrawer={handleSendWhatsApp}
      />
    </GothicFrame>
  );
}
