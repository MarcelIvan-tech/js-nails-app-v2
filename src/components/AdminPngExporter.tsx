'use client';

import React, { useRef, useState } from 'react';
import { CalendarDays, Download, Loader2 } from 'lucide-react';
import { exportElementToPngHd } from '@/lib/png-export';
import type {
  BookingSlotSelection,
  DayAvailability,
  QuoteSummary,
} from '@/lib/types';

function formatShortDayEs(dateStr: string, dayOfWeek: number): string {
  const names = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
  ];
  const [, m, d] = dateStr.split('-').map(Number);
  return `${names[dayOfWeek]} ${d} ${months[m - 1]}`;
}

function formatDurationLabel(minutes: number): string {
  const hrs = minutes / 60;
  return Number.isInteger(hrs) ? `${hrs} hrs` : `${hrs.toFixed(1)} hrs`;
}

export function TicketPngTemplate({
  summary,
  clientName,
  selectedSlot,
  depositCap,
  studioWhatsapp,
}: {
  summary: QuoteSummary;
  clientName: string;
  selectedSlot: BookingSlotSelection | null;
  depositCap: number;
  studioWhatsapp: string;
}) {
  const waFormatted =
    studioWhatsapp === '522711045293'
      ? '+52 271 104 5293'
      : `+${studioWhatsapp.replace(/\D/g, '')}`;

  return (
    <div
      style={{
        width: 540,
        backgroundColor: '#09070f',
        color: '#f8fafc',
        border: '2px solid rgba(196, 181, 253, 0.55)',
        borderRadius: 24,
        padding: 28,
        fontFamily: 'var(--font-sans), system-ui, sans-serif',
      }}
    >
      <div
        style={{
          borderBottom: '1px solid rgba(167, 139, 250, 0.35)',
          paddingBottom: 16,
          marginBottom: 18,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-gothic), serif',
            fontSize: 42,
            lineHeight: 1.05,
            color: '#e9d5ff',
          }}
        >
          JS Nails
        </div>
        <div
          style={{
            fontFamily: 'var(--font-luxury), serif',
            fontSize: 11,
            letterSpacing: '0.26em',
            color: '#cbd5e1',
            marginTop: 4,
            textTransform: 'uppercase',
          }}
        >
          Cotización Oficial ♰ Ticket Digital
        </div>
      </div>

      {(clientName.trim() || selectedSlot) && (
        <div
          style={{
            backgroundColor: '#130f20',
            border: '1px solid rgba(167, 139, 250, 0.3)',
            borderRadius: 14,
            padding: '10px 14px',
            marginBottom: 16,
            fontSize: 12,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <span style={{ color: '#94a3b8' }}>Clienta: </span>
            <strong style={{ color: '#fff' }}>
              {clientName.trim() || 'Cotización general'}
            </strong>
          </div>
          {selectedSlot && (
            <div style={{ textAlign: 'right' }}>
              <span style={{ color: '#c4b5fd', fontWeight: 700 }}>
                {selectedSlot.date} • {selectedSlot.label}
              </span>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
        <div
          style={{
            backgroundColor: '#161126',
            borderRadius: 12,
            padding: '10px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 13,
          }}
        >
          <span>
            Servicio base:{' '}
            <strong style={{ color: '#fff' }}>
              {summary.baseItem ? summary.baseItem.name : 'Sin seleccionar'}
            </strong>
          </span>
          <strong style={{ color: '#e9d5ff' }}>
            ${summary.baseItem ? summary.baseItem.price : 0} MXN
          </strong>
        </div>

        <div
          style={{
            backgroundColor: '#110d1c',
            borderRadius: 12,
            padding: '8px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 12,
          }}
        >
          <span style={{ color: '#cbd5e1' }}>
            Punta: {summary.shapeItem ? summary.shapeItem.name : 'Por confirmar'}
          </span>
          <span style={{ color: '#34d399', fontWeight: 700 }}>$0 MXN (Incluida)</span>
        </div>

        {summary.retiroItem && summary.retiroItem.price > 0 && (
          <div
            style={{
              backgroundColor: '#1e1612',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: 12,
              padding: '8px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12,
            }}
          >
            <span style={{ color: '#fde68a' }}>{summary.retiroItem.name}</span>
            <strong style={{ color: '#fcd34d' }}>
              +${summary.retiroItem.price} MXN
            </strong>
          </div>
        )}

        {summary.activeDecors.map((d) => (
          <div
            key={d.id}
            style={{
              backgroundColor: '#120e1e',
              borderRadius: 10,
              padding: '7px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12,
            }}
          >
            <span style={{ color: '#e2e8f0' }}>
              {d.count}x {d.name}
            </span>
            <strong style={{ color: '#c4b5fd' }}>+${d.subtotal} MXN</strong>
          </div>
        ))}
      </div>

      <div
        style={{
          backgroundColor: '#18112b',
          border: '1px solid rgba(167, 139, 250, 0.45)',
          borderRadius: 16,
          padding: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 12,
            color: '#cbd5e1',
            marginBottom: 6,
          }}
        >
          <span>Subtotal</span>
          <span>${summary.subtotal} MXN</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            fontSize: 22,
            fontWeight: 900,
            color: '#f5f3ff',
            paddingBottom: 10,
            borderBottom: '1px solid rgba(167, 139, 250, 0.25)',
          }}
        >
          <span>TOTAL</span>
          <span>${summary.total} MXN</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 13,
            marginTop: 10,
            color: '#c4b5fd',
            fontWeight: 700,
          }}
        >
          <span>Anticipo fijo reglamentario (cap ${depositCap})</span>
          <span>${summary.deposit} MXN</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 14,
            marginTop: 6,
            color: '#34d399',
            fontWeight: 800,
          }}
        >
          <span>Saldo a liquidar en tu cita</span>
          <span>${summary.balance} MXN</span>
        </div>
      </div>

      <div
        style={{
          marginTop: 16,
          textAlign: 'center',
          fontSize: 11,
          color: '#94a3b8',
        }}
      >
        Agenda por WhatsApp: {waFormatted} • @_j.s_nails_
      </div>
    </div>
  );
}

/**
 * Pure availability-only PNG template (weekly view with time slots).
 * Structurally excludes any client name, phone, folio or internal reason.
 */
export function CalendarWeeklyPngTemplate({
  weekDays,
  slotDurationMinutes,
  depositAmount = 50,
  studioWhatsapp = '522711045293',
}: {
  weekDays: DayAvailability[];
  slotDurationMinutes: number;
  depositAmount?: number;
  studioWhatsapp?: string;
}) {
  const waFormatted =
    studioWhatsapp === '522711045293'
      ? '+52 271 104 5293'
      : `+${studioWhatsapp.replace(/\D/g, '')}`;
  return (
    <div
      style={{
        width: 540,
        backgroundColor: '#09070f',
        color: '#f8fafc',
        border: '2px solid rgba(196, 181, 253, 0.55)',
        borderRadius: 24,
        padding: 26,
        fontFamily: 'var(--font-sans), system-ui, sans-serif',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <div
          style={{
            fontFamily: 'var(--font-gothic), serif',
            fontSize: 40,
            color: '#e9d5ff',
            lineHeight: 1.05,
          }}
        >
          JS Nails
        </div>
        <div
          style={{
            fontFamily: 'var(--font-luxury), serif',
            fontSize: 12,
            letterSpacing: '0.2em',
            color: '#cbd5e1',
            textTransform: 'uppercase',
            marginTop: 4,
          }}
        >
          Disponibilidad Semanal • Bloques de {formatDurationLabel(slotDurationMinutes)}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {weekDays.map((day) => (
          <div
            key={day.date}
            style={{
              backgroundColor: '#130f20',
              border: '1px solid rgba(167, 139, 250, 0.25)',
              borderRadius: 14,
              padding: '10px 14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: day.isWorkingDay ? 8 : 0,
              }}
            >
              <strong style={{ fontSize: 13, color: '#fff' }}>
                {formatShortDayEs(day.date, day.dayOfWeek)}
              </strong>
              {!day.isWorkingDay && (
                <span style={{ fontSize: 11, color: '#64748b' }}>Descanso</span>
              )}
            </div>

            {day.isWorkingDay && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {day.slots.map((slot) => {
                  const busy = slot.status === 'unavailable';
                  return (
                    <div
                      key={slot.time}
                      style={{
                        flex: '1 1 135px',
                        padding: '7px 10px',
                        borderRadius: 10,
                        border: busy
                          ? '1px solid rgba(244, 63, 94, 0.5)'
                          : '1px solid rgba(52, 211, 153, 0.45)',
                        backgroundColor: busy
                          ? 'rgba(136, 19, 55, 0.35)'
                          : 'rgba(6, 78, 59, 0.28)',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>
                        {slot.label}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: busy ? '#fda4af' : '#6ee7b7',
                        }}
                      >
                        {busy ? 'No disponible' : 'Disponible'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 14,
          textAlign: 'center',
          fontSize: 11,
          color: '#cbd5e1',
        }}
      >
        Reserva tu cita con ${depositAmount} MXN de anticipo • WhatsApp {waFormatted}
      </div>
    </div>
  );
}

/**
 * Pure availability-only PNG template (monthly view).
 * Structurally excludes any client PII.
 */
export function CalendarMonthlyPngTemplate({
  monthTitle,
  monthDays,
  slotDurationMinutes,
  depositAmount = 50,
  studioWhatsapp = '522711045293',
}: {
  monthTitle: string;
  monthDays: DayAvailability[];
  slotDurationMinutes: number;
  depositAmount?: number;
  studioWhatsapp?: string;
}) {
  const waFormatted =
    studioWhatsapp === '522711045293'
      ? '+52 271 104 5293'
      : `+${studioWhatsapp.replace(/\D/g, '')}`;
  const firstDow = monthDays[0]?.dayOfWeek ?? 1;
  const leading = (firstDow + 6) % 7;
  const weekdays = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

  return (
    <div
      style={{
        width: 540,
        backgroundColor: '#09070f',
        color: '#f8fafc',
        border: '2px solid rgba(196, 181, 253, 0.55)',
        borderRadius: 24,
        padding: 26,
        fontFamily: 'var(--font-sans), system-ui, sans-serif',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <div
          style={{
            fontFamily: 'var(--font-gothic), serif',
            fontSize: 40,
            color: '#e9d5ff',
            lineHeight: 1.05,
          }}
        >
          JS Nails
        </div>
        <div
          style={{
            fontFamily: 'var(--font-luxury), serif',
            fontSize: 14,
            letterSpacing: '0.16em',
            color: '#fff',
            textTransform: 'uppercase',
            marginTop: 4,
          }}
        >
          Agenda {monthTitle}
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
          Bloques de {formatDurationLabel(slotDurationMinutes)} • Verde: lugares libres • Rojo: lleno
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 6,
          marginBottom: 8,
          textAlign: 'center',
        }}
      >
        {weekdays.map((wd) => (
          <div key={wd} style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700 }}>
            {wd}
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 6,
        }}
      >
        {Array.from({ length: leading }, (_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {monthDays.map((day) => {
          const dayNum = Number(day.date.split('-')[2]);
          const freeCount = day.slots.filter((s) => s.status === 'available').length;
          const isRest = !day.isWorkingDay;
          const outOfRange = day.slots.every((s) => s.reasonCode === 'out_of_range');

          return (
            <div
              key={day.date}
              style={{
                borderRadius: 12,
                padding: '8px 4px',
                textAlign: 'center',
                border:
                  isRest || outOfRange
                    ? '1px solid rgba(51, 65, 85, 0.35)'
                    : freeCount > 0
                    ? '1px solid rgba(167, 139, 250, 0.45)'
                    : '1px solid rgba(244, 63, 94, 0.5)',
                backgroundColor:
                  isRest || outOfRange
                    ? 'rgba(15, 23, 42, 0.35)'
                    : freeCount > 0
                    ? '#18112b'
                    : 'rgba(136, 19, 55, 0.35)',
                opacity: isRest || outOfRange ? 0.45 : 1,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>
                {dayNum}
              </div>
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  marginTop: 2,
                  color:
                    isRest
                      ? '#64748b'
                      : freeCount > 0
                      ? '#6ee7b7'
                      : '#fda4af',
                }}
              >
                {outOfRange
                  ? '—'
                  : isRest
                  ? 'Descanso'
                  : freeCount > 0
                  ? `${freeCount} libre`
                  : 'Lleno'}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 14,
          textAlign: 'center',
          fontSize: 11,
          color: '#cbd5e1',
        }}
      >
        Reserva tu cita con ${depositAmount} MXN de anticipo • WhatsApp {waFormatted}
      </div>
    </div>
  );
}

export function AdminTicketPngButton({
  summary,
  clientName,
  selectedSlot,
  depositCap,
  studioWhatsapp,
  onToast,
}: {
  summary: QuoteSummary;
  clientName: string;
  selectedSlot: BookingSlotSelection | null;
  depositCap: number;
  studioWhatsapp: string;
  onToast?: (msg: string) => void;
}) {
  const captureRef = useRef<HTMLDivElement | null>(null);
  const [exporting, setExporting] = useState(false);

  const handleDownload = async () => {
    if (!captureRef.current || exporting) return;
    setExporting(true);
    try {
      const slug = selectedSlot ? selectedSlot.date : 'cotizacion';
      await exportElementToPngHd(
        captureRef.current,
        `js-nails-ticket-${slug}.png`
      );
      onToast?.('Ticket PNG HD descargado.');
    } catch {
      onToast?.('No se pudo exportar la imagen PNG.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleDownload}
        disabled={exporting}
        className="px-3.5 py-2 rounded-xl bg-lilac-950 hover:bg-lilac-900 text-lilac-200 border border-lilac-400/50 text-xs font-semibold flex items-center gap-1.5 transition-[background-color,transform] duration-150 active:scale-95 cursor-pointer"
      >
        {exporting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Download className="w-3.5 h-3.5 text-lilac-300" />
        )}
        <span>Descargar Ticket (PNG HD)</span>
      </button>

      {/* Off-screen 2x capture canvas */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 pointer-events-none"
      >
        <div ref={captureRef}>
          <TicketPngTemplate
            summary={summary}
            clientName={clientName}
            selectedSlot={selectedSlot}
            depositCap={depositCap}
            studioWhatsapp={studioWhatsapp}
          />
        </div>
      </div>
    </>
  );
}

export function AdminCalendarPngControls({
  weekDays,
  monthTitle,
  monthDays,
  slotDurationMinutes,
  depositAmount = 50,
  studioWhatsapp = '522711045293',
  onToast,
}: {
  weekDays: DayAvailability[];
  monthTitle: string;
  monthDays: DayAvailability[];
  slotDurationMinutes: number;
  depositAmount?: number;
  studioWhatsapp?: string;
  onToast?: (msg: string) => void;
}) {
  const [mode, setMode] = useState<'weekly' | 'monthly'>('weekly');
  const [exporting, setExporting] = useState(false);
  const captureRef = useRef<HTMLDivElement | null>(null);

  const handleDownload = async () => {
    if (!captureRef.current || exporting) return;
    setExporting(true);
    try {
      await exportElementToPngHd(
        captureRef.current,
        `js-nails-agenda-${mode}.png`
      );
      onToast?.(
        mode === 'weekly'
          ? 'Calendario semanal PNG HD descargado.'
          : 'Calendario mensual PNG HD descargado.'
      );
    } catch {
      onToast?.('No se pudo exportar el calendario PNG.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mt-4 pt-3 border-t border-lilac-500/25 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5" role="group" aria-label="Modo de imagen PNG del calendario">
        <button
          type="button"
          aria-pressed={mode === 'weekly'}
          onClick={() => setMode('weekly')}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
            mode === 'weekly'
              ? 'bg-lilac-600/35 border-lilac-400 text-white'
              : 'bg-goth-950 border-slate-700 text-slate-300'
          }`}
        >
          Vista Semanal
        </button>
        <button
          type="button"
          aria-pressed={mode === 'monthly'}
          onClick={() => setMode('monthly')}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
            mode === 'monthly'
              ? 'bg-lilac-600/35 border-lilac-400 text-white'
              : 'bg-goth-950 border-slate-700 text-slate-300'
          }`}
        >
          Vista Mensual
        </button>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        disabled={exporting}
        className="px-3 py-1.5 rounded-xl bg-lilac-950 hover:bg-lilac-900 text-lilac-200 border border-lilac-400/50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
      >
        {exporting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <CalendarDays className="w-3.5 h-3.5 text-lilac-300" />
        )}
        <span>Descargar Calendario (PNG HD)</span>
      </button>

      {/* Off-screen 2x availability-only capture canvas */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 pointer-events-none"
      >
        <div ref={captureRef}>
          {mode === 'weekly' ? (
            <CalendarWeeklyPngTemplate
              weekDays={weekDays}
              slotDurationMinutes={slotDurationMinutes}
              depositAmount={depositAmount}
              studioWhatsapp={studioWhatsapp}
            />
          ) : (
            <CalendarMonthlyPngTemplate
              monthTitle={monthTitle}
              monthDays={monthDays}
              slotDurationMinutes={slotDurationMinutes}
              depositAmount={depositAmount}
              studioWhatsapp={studioWhatsapp}
            />
          )}
        </div>
      </div>
    </div>
  );
}
