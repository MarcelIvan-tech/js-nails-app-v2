'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ListChecks,
  Lock,
  MessageCircle,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import {
  computeMonthAvailability,
  DEFAULT_SCHEDULE_CONFIG,
  formatTimeLabel,
  getMexicoCityNow,
} from '@/lib/availability';
import { FIXED_DEPOSIT_MXN, STUDIO_WHATSAPP } from '@/lib/catalog';
import { getWeekDaysWindow } from '@/lib/png-export';
import type {
  BlockedRule,
  BookingSlotSelection,
  BusyInterval,
  QuoteSummary,
  StudioScheduleConfig,
  ValidationResult,
} from '@/lib/types';
import {
  AdminCalendarPngControls,
  AdminTicketPngButton,
} from './AdminPngExporter';
import { ServiceIcon } from './ServiceIcon';

export type BookingFeedback =
  | { type: 'error'; message: string }
  | { type: 'success'; folio: string | null; whatsappUrl: string };

interface StepBookingCalendarProps {
  selectedDate: string | null;
  selectedTime: string | null;
  clientName: string;
  clientPhone: string;
  summary: QuoteSummary;
  validation: ValidationResult;
  showValidationErrors: boolean;
  scheduleConfig?: StudioScheduleConfig;
  busyIntervals?: BusyInterval[];
  blockedRules?: BlockedRule[];
  availabilityUnavailable?: boolean;
  depositAmount?: number;
  studioWhatsapp?: string;
  isAdmin?: boolean;
  isSubmitting?: boolean;
  bookingFeedback?: BookingFeedback | null;
  onToast?: (msg: string) => void;
  nowUtc: Date | null;
  nameInputRef: React.RefObject<HTMLInputElement | null>;
  phoneInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectDate: (date: string) => void;
  onSelectTime: (time: string, e: React.MouseEvent<HTMLElement>) => void;
  onChangeClientName: (val: string) => void;
  onChangeClientPhone: (val: string) => void;
  onSendWhatsApp: () => void;
  onCopySummary: () => void;
  onReset: () => void;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAYS_HEADER = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

export function StepBookingCalendar({
  selectedDate,
  selectedTime,
  clientName,
  clientPhone,
  summary,
  validation,
  showValidationErrors,
  scheduleConfig = DEFAULT_SCHEDULE_CONFIG,
  busyIntervals = [],
  blockedRules = [],
  availabilityUnavailable = false,
  depositAmount = FIXED_DEPOSIT_MXN,
  studioWhatsapp = STUDIO_WHATSAPP,
  isAdmin = false,
  isSubmitting = false,
  bookingFeedback = null,
  onToast,
  nowUtc,
  nameInputRef,
  phoneInputRef,
  onSelectDate,
  onSelectTime,
  onChangeClientName,
  onChangeClientPhone,
  onSendWhatsApp,
  onCopySummary,
  onReset,
}: StepBookingCalendarProps) {
  const [monthOffset, setMonthOffset] = useState(0);

  const effectiveNow = nowUtc;
  const baseYearMonth = useMemo(() => {
    if (!effectiveNow) return null;
    const cdmx = getMexicoCityNow(effectiveNow);
    const [y, m] = cdmx.dateStr.split('-').map(Number);
    return { year: y, month0: m - 1 };
  }, [effectiveNow]);

  const { viewYear, viewMonth0 } = useMemo(() => {
    if (!baseYearMonth) return { viewYear: 2026, viewMonth0: 11 };
    const totalMonths = baseYearMonth.year * 12 + baseYearMonth.month0 + monthOffset;
    const y = Math.floor(totalMonths / 12);
    const m0 = totalMonths % 12;
    return { viewYear: y, viewMonth0: m0 };
  }, [baseYearMonth, monthOffset]);

  const maxMonthOffset = Math.max(
    1,
    Math.ceil(scheduleConfig.bookingHorizonDays / 28)
  );

  const weekDaysForPng = useMemo(() => {
    if (!isAdmin || !effectiveNow) return [];
    return getWeekDaysWindow(
      selectedDate,
      scheduleConfig,
      busyIntervals,
      blockedRules,
      effectiveNow
    );
  }, [
    isAdmin,
    effectiveNow,
    selectedDate,
    scheduleConfig,
    busyIntervals,
    blockedRules,
  ]);

  const durationHoursLabel = useMemo(() => {
    const hrs = scheduleConfig.slotDurationMinutes / 60;
    return Number.isInteger(hrs) ? `${hrs} hrs` : `${hrs.toFixed(1)} hrs`;
  }, [scheduleConfig.slotDurationMinutes]);

  const selectedSlotObj: BookingSlotSelection | null =
    selectedDate && selectedTime
      ? {
          date: selectedDate,
          time: selectedTime,
          label: formatTimeLabel(selectedTime),
        }
      : null;

  const monthDays = useMemo(() => {
    if (!effectiveNow) return [];
    return computeMonthAvailability(
      viewYear,
      viewMonth0,
      scheduleConfig,
      busyIntervals,
      blockedRules,
      effectiveNow
    );
  }, [
    effectiveNow,
    viewYear,
    viewMonth0,
    scheduleConfig,
    busyIntervals,
    blockedRules,
  ]);

  // Leading empty cells for Monday-first grid (0=Sun -> 6, 1=Mon -> 0)
  const firstDayOfWeek = monthDays[0]?.dayOfWeek ?? 1;
  const leadingEmpty = (firstDayOfWeek + 6) % 7;

  const selectedDayObj = useMemo(
    () => monthDays.find((d) => d.date === selectedDate) ?? null,
    [monthDays, selectedDate]
  );

  const handlePrevMonth = () => {
    setMonthOffset((prev) => Math.max(0, prev - 1));
  };

  const handleNextMonth = () => {
    setMonthOffset((prev) => Math.min(maxMonthOffset, prev + 1));
  };

  return (
    <section
      id="section-booking-ticket"
      className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-goth-700/70">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-7 h-7 rounded-xl bg-lilac-600/20 text-lilac-300 text-xs font-bold font-mono border border-lilac-500/40">
              05
            </span>
            <h2 className="text-xl sm:text-2xl font-luxury font-bold text-white tracking-wide">
              Fecha, Horario & Ticket Digital Oficial
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300/90 mt-1">
            Selecciona tu día y turno disponible. Los horarios ocupados aparecen en{' '}
            <span className="text-rose-400 font-semibold">rojo (No disponible)</span>{' '}
            para proteger la privacidad de cada clienta.
          </p>
        </div>

        <span className="rounded-full px-3 py-1 text-xs font-mono border border-lilac-500/40 bg-lilac-950/60 text-lilac-200">
          {summary.itemsCount} concepto{summary.itemsCount === 1 ? '' : 's'}
        </span>
      </div>

      {/* Calendar + Vertical Client Form Grid */}
      <div
        id="section-calendar-form"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6 border-b border-goth-700/70"
      >
        {/* Left (7 cols): Interactive Gothic Calendar (Reference layout + clean buttons) */}
        <div className="lg:col-span-7 rounded-2xl bg-goth-900/90 border border-lilac-500/25 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-lilac-300" />
              <h3 className="text-sm font-luxury font-bold text-white tracking-wide">
                {MONTH_NAMES[viewMonth0]} {viewYear}
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Mes anterior"
                disabled={monthOffset <= 0}
                onClick={handlePrevMonth}
                className="w-8 h-8 rounded-xl bg-goth-850 hover:bg-lilac-600/30 border border-slate-700 text-slate-200 flex items-center justify-center transition-[background-color,opacity] duration-150 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Mes siguiente"
                disabled={monthOffset >= maxMonthOffset}
                onClick={handleNextMonth}
                className="w-8 h-8 rounded-xl bg-goth-850 hover:bg-lilac-600/30 border border-slate-700 text-slate-200 flex items-center justify-center transition-[background-color,opacity] duration-150 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
            {WEEKDAYS_HEADER.map((wd) => (
              <span
                key={wd}
                className="text-[10px] font-mono font-bold tracking-wider text-slate-400 py-1"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Calendar Day Cells */}
          {availabilityUnavailable ? (
            <div
              role="alert"
              className="py-8 px-4 rounded-xl border border-amber-500/40 bg-amber-950/30 text-center text-xs text-amber-200"
            >
              No se pudo verificar la agenda en tiempo real en este momento. Recarga la página en unos segundos para ver horarios disponibles.
            </div>
          ) : !effectiveNow ? (
            <div className="py-10 text-center text-xs text-slate-400 font-mono">
              Cargando calendario en tiempo real...
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: leadingEmpty }, (_, i) => (
                <div key={`empty-${i}`} className="h-9 sm:h-10" />
              ))}

              {monthDays.map((day) => {
                const dayNum = Number(day.date.split('-')[2]);
                const isSelected = selectedDate === day.date;
                const hasFreeSlots = day.slots.some((s) => s.status === 'available');
                const isDisabled =
                  !day.isWorkingDay ||
                  day.slots.every((s) => s.reasonCode === 'out_of_range');

                return (
                  <button
                    key={day.date}
                    type="button"
                    disabled={isDisabled}
                    aria-label={`${day.date} ${hasFreeSlots ? 'disponible' : 'no disponible'}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectDate(day.date)}
                    className={`h-9 sm:h-10 rounded-full text-xs font-mono font-semibold flex items-center justify-center border transition-[background-color,border-color,color,transform] duration-150 active:scale-95 ${
                      isSelected
                        ? 'bg-lilac-500 text-goth-950 border-lilac-200 font-black shadow-[0_0_16px_rgba(167,139,250,0.6)] cursor-pointer'
                        : isDisabled
                        ? 'bg-transparent border-transparent text-slate-600 cursor-not-allowed opacity-45'
                        : hasFreeSlots
                        ? 'bg-goth-850/90 border-slate-700/80 text-slate-100 hover:border-lilac-400 hover:bg-lilac-600/20 cursor-pointer'
                        : 'bg-rose-950/35 border-rose-500/40 text-rose-300 cursor-pointer'
                    }`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>
          )}

          {/* 3 Fixed Time Slots for Selected Day */}
          <div className="mt-5 pt-4 border-t border-goth-700/70">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-lilac-300" />
                {selectedDayObj
                  ? `Horarios para el ${selectedDayObj.date}:`
                  : 'Selecciona un día habilitado para ver horarios:'}
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Bloques de {durationHoursLabel}
              </span>
            </div>

            {selectedDayObj ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {selectedDayObj.slots.map((slot) => {
                  const isBusy = slot.status === 'unavailable';
                  const isChosen = selectedTime === slot.time && !isBusy;

                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={isBusy}
                      aria-pressed={isChosen}
                      onClick={(e) => onSelectTime(slot.time, e)}
                      className={`py-2.5 px-3 rounded-xl border text-center transition-[background-color,border-color,color,transform] duration-150 active:scale-95 ${
                        isBusy
                          ? 'border-rose-500/50 bg-rose-950/40 text-rose-300 cursor-not-allowed'
                          : isChosen
                          ? 'border-lilac-300 bg-lilac-600 text-white shadow-[0_0_16px_rgba(167,139,250,0.5)] cursor-pointer'
                          : 'border-slate-700 bg-goth-850 hover:border-lilac-400 text-slate-100 cursor-pointer'
                      }`}
                    >
                      <span className="block text-xs font-mono font-bold">
                        {slot.label}
                      </span>
                      <span
                        className={`block text-[10px] mt-0.5 font-semibold ${
                          isBusy
                            ? 'text-rose-400'
                            : isChosen
                            ? 'text-lilac-100'
                            : 'text-emerald-400'
                        }`}
                      >
                        {isBusy
                          ? 'No disponible'
                          : isChosen
                          ? 'Seleccionado'
                          : 'Disponible'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700/80 bg-goth-950/50 py-3 px-4 text-center text-xs text-slate-400">
                Los horarios disponibles aparecerán al tocar una fecha habilitada.
              </div>
            )}

            {isAdmin && effectiveNow && (
              <AdminCalendarPngControls
                weekDays={weekDaysForPng}
                monthTitle={`${MONTH_NAMES[viewMonth0]} ${viewYear}`}
                monthDays={monthDays}
                slotDurationMinutes={scheduleConfig.slotDurationMinutes}
                depositAmount={depositAmount}
                studioWhatsapp={studioWhatsapp}
                onToast={onToast}
              />
            )}
          </div>
        </div>

        {/* Right (5 cols): Vertical Clean Client Form (matching reference capture style in Gothic palette) */}
        <div className="lg:col-span-5 rounded-2xl bg-goth-900/90 border border-lilac-500/25 p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-luxury font-bold text-white">
                Tus Datos de Reserva
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Necesarios para identificar tu cotización y enviarte confirmación por WhatsApp.
              </p>
            </div>

            <div>
              <label
                htmlFor="client-name"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5 font-mono"
              >
                <User className="w-3.5 h-3.5 inline text-lilac-300 mr-1.5" />
                Nombre de la clienta
              </label>
              <input
                ref={nameInputRef}
                id="client-name"
                type="text"
                value={clientName}
                onChange={(e) => onChangeClientName(e.target.value)}
                placeholder="Ej. Sofía Núñez"
                className={`w-full rounded-xl bg-goth-850 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 border focus:outline-none transition-[border-color] duration-150 ${
                  showValidationErrors && !validation.nameValid
                    ? 'border-rose-500 ring-2 ring-rose-500/35'
                    : 'border-slate-700 focus:border-lilac-400'
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="client-phone"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5 font-mono"
              >
                <Phone className="w-3.5 h-3.5 inline text-lilac-300 mr-1.5" />
                Tu WhatsApp (10 dígitos)
              </label>
              <input
                ref={phoneInputRef}
                id="client-phone"
                type="tel"
                inputMode="numeric"
                value={clientPhone}
                onChange={(e) => onChangeClientPhone(e.target.value)}
                placeholder="Ej. 271 104 5293"
                className={`w-full rounded-xl bg-goth-850 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 border font-mono focus:outline-none transition-[border-color] duration-150 ${
                  showValidationErrors && !validation.phoneValid
                    ? 'border-rose-500 ring-2 ring-rose-500/35'
                    : 'border-slate-700 focus:border-lilac-400'
                }`}
              />
            </div>

            <div className="rounded-xl bg-goth-950/70 border border-slate-800 p-3 text-[11px] text-slate-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-lilac-300 flex-shrink-0 mt-0.5" />
              <span>
                Tu cita queda reservada oficialmente hasta confirmar el anticipo reglamentario de{' '}
                <strong className="text-white">${depositAmount} MXN</strong>.
              </span>
            </div>
          </div>

          <div
            role="status"
            className={`text-[11px] font-mono rounded-xl px-3 py-2 border flex items-center gap-2 ${
              validation.isValid
                ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-300'
                : 'border-amber-500/30 bg-amber-950/25 text-amber-200'
            }`}
          >
            {validation.isValid ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-400" />
            )}
            <span>
              {validation.isValid
                ? 'Todo listo para enviar tu cotización a WhatsApp'
                : validation.errorMsg}
            </span>
          </div>
        </div>
      </div>

      {/* Digital Ticket Breakdown + Financial Totals */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-6 border-b border-goth-700/70">
        {/* Left (7 cols): Live Breakdown */}
        <div className="md:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider font-semibold text-slate-200 font-mono flex items-center gap-1.5">
              <ListChecks className="w-4 h-4 text-lilac-300" />
              Desglose de Servicios & Nail Art
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              Punta incluida ($0)
            </span>
          </div>

          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {/* Base Service */}
            {summary.baseItem ? (
              <div className="rounded-2xl p-3 bg-goth-850/90 border border-lilac-500/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-lilac-950/80 border border-lilac-500/35 flex items-center justify-center text-lilac-300 flex-shrink-0">
                    <ServiceIcon iconKey={summary.baseItem.iconKey} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-lilac-950 border border-lilac-500/30 text-lilac-300 font-mono">
                        Paso 02
                      </span>
                      <span className="text-xs font-bold text-white truncate">
                        {summary.baseItem.name}
                      </span>
                    </div>
                    {summary.baseItem.step !== 'base_presson' && (
                      <p className="text-[10px] text-slate-400 truncate">
                        Incluye manicura combinada rusa/híbrida
                      </p>
                    )}
                  </div>
                </div>
                <span className="font-mono font-bold text-white text-xs whitespace-nowrap tabular-nums">
                  +${summary.baseItem.price} MXN
                </span>
              </div>
            ) : (
              <div className="rounded-2xl p-2.5 bg-goth-850/40 border border-dashed border-slate-700 flex items-center justify-between text-xs text-slate-400">
                <span>Servicio Base: Ninguno seleccionado (Paso 02)</span>
                <span className="font-mono">$0 MXN</span>
              </div>
            )}

            {/* Selected Date & Slot Chip */}
            <div className="rounded-xl p-2.5 bg-goth-850/65 border border-lilac-500/25 flex items-center justify-between text-xs">
              <span className="text-slate-300 flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-lilac-300" />
                Fecha y horario:
              </span>
              <span className="font-mono font-semibold text-lilac-200 text-[11px]">
                {selectedSlotObj
                  ? `${selectedSlotObj.date} • ${selectedSlotObj.label}`
                  : 'Por seleccionar'}
              </span>
            </div>

            {/* Shape */}
            <div className="rounded-xl p-2.5 bg-goth-850/65 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-300">
                Punta:{' '}
                <strong className="text-white">
                  {summary.shapeItem ? summary.shapeItem.name : 'Por seleccionar'}
                </strong>
              </span>
              <span className="font-mono font-semibold text-emerald-400 text-[11px]">
                $0 MXN (Incluida)
              </span>
            </div>

            {/* Retiro */}
            {summary.retiroItem && summary.retiroItem.price > 0 && (
              <div className="rounded-xl p-2.5 bg-amber-950/20 border border-amber-500/30 flex items-center justify-between text-xs">
                <span className="text-amber-200 font-medium">
                  Retiro: {summary.retiroItem.name}
                </span>
                <span className="font-mono font-semibold text-amber-300 tabular-nums">
                  +${summary.retiroItem.price} MXN
                </span>
              </div>
            )}

            {/* Active Decorations */}
            {summary.activeDecors.length > 0 ? (
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-lilac-300 uppercase tracking-wider px-1">
                  <span>Nail Art & Efectos ({summary.activeDecors.length})</span>
                  <span className="font-mono tabular-nums">
                    +${summary.decorTotal} MXN
                  </span>
                </div>
                {summary.activeDecors.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl p-2 bg-goth-850/85 border border-lilac-900/50 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-lilac-950 border border-lilac-500/40 text-lilac-300 font-mono text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {d.count}x
                      </span>
                      <span className="text-slate-200 truncate">{d.name}</span>
                    </div>
                    <span className="font-mono font-semibold text-lilac-300 whitespace-nowrap tabular-nums">
                      +${d.subtotal} MXN
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl p-2 bg-goth-850/30 border border-dashed border-slate-800 text-center text-slate-400 text-[11px] font-mono flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-lilac-400/70" />
                Sin decoraciones extra (Esmaltado liso)
              </div>
            )}
          </div>
        </div>

        {/* Right (5 cols): Totals & Fixed $50 Deposit Box */}
        <div className="md:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Subtotal Servicios:</span>
              <span
                data-testid="ticket-subtotal"
                className="font-mono font-semibold text-white tabular-nums"
              >
                ${summary.subtotal} MXN
              </span>
            </div>

            <div className="flex items-baseline justify-between pt-2 border-t border-slate-800">
              <span className="text-sm font-bold tracking-wide text-white uppercase">
                Total a Pagar:
              </span>
              <span
                data-testid="ticket-total"
                className="text-2xl sm:text-3xl font-black text-metallic-lilac font-mono tabular-nums"
              >
                ${summary.total} MXN
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-br from-lilac-950/55 via-goth-850 to-goth-900 border border-lilac-500/40 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-lilac-300 font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-lilac-300" />
                Anticipo Reglamentario Fijo:
              </span>
              <span
                data-testid="ticket-deposit"
                className="text-lg font-black text-white font-mono tabular-nums"
              >
                ${summary.deposit} MXN
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-tight">
              Para apartar tu espacio oficial en agenda se requiere un anticipo reglamentario de{' '}
              <strong className="text-white">${depositAmount} pesos</strong>.
            </p>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-lilac-900/60">
              <span className="text-slate-300">Saldo a liquidar en tu cita:</span>
              <span
                data-testid="ticket-balance"
                className="font-bold text-emerald-400 font-mono text-base tabular-nums"
              >
                ${summary.balance} MXN
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-5 flex flex-col items-center space-y-3">
        <button
          type="button"
          data-testid="btn-whatsapp-send"
          disabled={isSubmitting}
          onClick={onSendWhatsApp}
          className={`w-full sm:w-auto sm:min-w-[340px] py-3.5 px-8 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm tracking-wide shadow-lg flex items-center justify-center gap-2.5 transition-[opacity,transform] duration-150 active:scale-95 cursor-pointer disabled:opacity-60 ${
            validation.isValid ? 'opacity-100' : 'opacity-75'
          }`}
        >
          <MessageCircle className="w-5 h-5" />
          <span>
            {isSubmitting ? 'Registrando folio...' : 'Enviar cotización a WhatsApp'}
          </span>
        </button>

        {bookingFeedback?.type === 'error' && (
          <div
            data-testid="booking-feedback-error"
            role="alert"
            className="w-full max-w-md rounded-2xl bg-rose-950/60 border border-rose-500/50 px-4 py-3 text-xs text-rose-200 text-center"
          >
            {bookingFeedback.message}
          </div>
        )}

        {bookingFeedback?.type === 'success' && (
          <div
            data-testid="booking-feedback-success"
            role="status"
            className="w-full max-w-md rounded-2xl bg-emerald-950/45 border border-emerald-500/45 px-4 py-3 text-xs text-emerald-100 flex flex-col items-center gap-2 text-center"
          >
            <span>
              {bookingFeedback.folio
                ? `Solicitud #${bookingFeedback.folio} guardada. Si no se abrió automáticamente, pulsa el botón:`
                : 'Tu cotización está lista. Si no se abrió automáticamente, pulsa el botón:'}
            </span>
            <a
              href={bookingFeedback.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Abrir WhatsApp ahora</span>
            </a>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {isAdmin && (
            <AdminTicketPngButton
              summary={summary}
              clientName={clientName}
              selectedSlot={selectedSlotObj}
              depositCap={depositAmount}
              studioWhatsapp={studioWhatsapp}
              onToast={onToast}
            />
          )}

          <button
            type="button"
            onClick={onCopySummary}
            className="px-3.5 py-2 rounded-xl bg-goth-800 hover:bg-goth-750 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-[background-color,transform] duration-150 active:scale-95 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-lilac-300" />
            <span>Copiar Resumen</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="px-3.5 py-2 rounded-xl bg-goth-800 hover:bg-lilac-950/60 text-slate-300 hover:text-lilac-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-[background-color,color,transform] duration-150 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>
      </div>
    </section>
  );
}
