'use client';

import React, {
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import {
  computeDayAvailability,
  DEFAULT_SCHEDULE_CONFIG,
  formatTimeLabel,
} from '@/lib/availability';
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
  BusyInterval,
  DecorFilterCategory,
  ShapeId,
  StudioScheduleConfig,
} from '@/lib/types';
import { validateClientForm } from '@/lib/validation';
import { BatParticles, useBatParticles } from './BatParticles';
import { GothicFrame } from './GothicFrame';
import { MobileFloatingBar } from './MobileFloatingBar';
import { SocialShowcase } from './SocialShowcase';
import { StepBaseService } from './StepBaseService';
import { StepBookingCalendar } from './StepBookingCalendar';
import { StepDecorations } from './StepDecorations';
import { StepRetiro } from './StepRetiro';
import { StepShapeSelector } from './StepShapeSelector';

interface CotizadorAppProps {
  nowUtc?: Date;
  scheduleConfig?: StudioScheduleConfig;
  initialBusyIntervals?: BusyInterval[];
  initialBlockedRules?: BlockedRule[];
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
  scheduleConfig = DEFAULT_SCHEDULE_CONFIG,
  initialBusyIntervals = [],
  initialBlockedRules = [],
}: CotizadorAppProps) {
  const [state, dispatch] = useReducer(quoteReducer, INITIAL_QUOTE_STATE);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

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

  const summary = useMemo(() => calculateQuote(state), [state]);

  const baseValidation = useMemo(
    () =>
      validateClientForm({
        baseId: state.baseId,
        clientName: state.clientName,
        clientPhone: state.clientPhone,
        selectedDate: state.selectedDate,
        selectedTime: state.selectedTime,
      }),
    [
      state.baseId,
      state.clientName,
      state.clientPhone,
      state.selectedDate,
      state.selectedTime,
    ]
  );

  // Also ensure the chosen slot has not expired across the 3-hour lead-time boundary
  const slotStillAvailable = useMemo(() => {
    if (!state.selectedDate || !state.selectedTime || !effectiveNow) return true;
    const day = computeDayAvailability(
      state.selectedDate,
      scheduleConfig,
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
    scheduleConfig,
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

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3200);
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

  const handleSendWhatsApp = () => {
    if (!validation.isValid) {
      setDrawerOpen(false);
      setShowValidationErrors(true);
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

    const slot =
      state.selectedDate && state.selectedTime
        ? {
            date: state.selectedDate,
            time: state.selectedTime,
            label: formatTimeLabel(state.selectedTime),
          }
        : null;

    const message = generateWhatsAppMessage(
      state,
      state.clientName,
      validation.normalizedPhone,
      slot
    );
    const url = buildWhatsAppUrl(message);
    window.open(url, '_blank', 'noopener,noreferrer');
    triggerToast('Abriendo WhatsApp con tu cotización oficial...');
  };

  const handleCopySummary = async () => {
    const slot =
      state.selectedDate && state.selectedTime
        ? {
            date: state.selectedDate,
            time: state.selectedTime,
            label: formatTimeLabel(state.selectedTime),
          }
        : null;
    const message = generateWhatsAppMessage(
      state,
      state.clientName,
      validation.normalizedPhone || state.clientPhone,
      slot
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
    setDrawerOpen(false);
    triggerToast('Cotizador reiniciado a $0 MXN');
  };

  return (
    <GothicFrame>
      <BatParticles particles={particles} />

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
          onSwitchTab={handleSwitchTab}
          onToggleBaseService={handleToggleBaseService}
          onAdjustExtensionLength={handleAdjustExtensionLength}
        />

        <StepRetiro
          selectedRetiroId={state.retiroId}
          onSelectRetiro={handleSelectRetiro}
        />

        <StepDecorations
          decorations={state.decorations}
          activeFilter={state.decorFilter}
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
          scheduleConfig={scheduleConfig}
          busyIntervals={initialBusyIntervals}
          blockedRules={initialBlockedRules}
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

        <SocialShowcase />
      </div>

      <MobileFloatingBar
        summary={summary}
        drawerOpen={drawerOpen}
        onOpenDrawer={() => setDrawerOpen(true)}
        onCloseDrawer={() => setDrawerOpen(false)}
        onSendWhatsAppFromDrawer={handleSendWhatsApp}
      />
    </GothicFrame>
  );
}
