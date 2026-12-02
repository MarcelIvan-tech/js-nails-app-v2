'use client';

import React, { useState } from 'react';
import {
  Bell,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  XCircle,
} from 'lucide-react';
import { formatTimeLabel } from '@/lib/availability';
import {
  buildAdminConfirmationWhatsAppMessage,
  buildAdminReminderWhatsAppMessage,
  buildWhatsAppUrl,
} from '@/lib/pricing';
import type { AppointmentRecord, AppointmentStatus } from '@/lib/types';

export function AdminAppointmentsTab({
  appointments,
  defaultDeposit,
  defaultDuration,
  timeSlots,
  onAppointmentsChange,
  onNotify,
}: {
  appointments: AppointmentRecord[];
  defaultDeposit: number;
  defaultDuration: number;
  timeSlots: string[];
  onAppointmentsChange: (next: AppointmentRecord[]) => void;
  onNotify: (msg: string) => void;
}) {
  const [filterTab, setFilterTab] = useState<'pending' | 'confirmed' | 'history'>(
    'pending'
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);

  // Manual appointment form state
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualDate, setManualDate] = useState('');
  const [manualSlot, setManualSlot] = useState(timeSlots[0] || '10:00');
  const [manualService, setManualService] = useState('');
  const [manualTotal, setManualTotal] = useState('250');
  const [creatingManual, setCreatingManual] = useState(false);

  const filtered = appointments.filter((a) => {
    if (filterTab === 'pending') return a.status === 'pending_deposit';
    if (filterTab === 'confirmed') return a.status === 'confirmed';
    return a.status === 'completed' || a.status === 'cancelled';
  });

  const handleStatusChange = async (
    id: string,
    nextStatus: AppointmentStatus
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/appointments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as {
        error?: string;
        appointment?: AppointmentRecord;
      };
      if (!res.ok || !data.appointment) {
        onNotify(data.error || 'No se pudo actualizar la cita.');
        return;
      }
      onAppointmentsChange(
        appointments.map((item) =>
          item.id === id ? data.appointment! : item
        )
      );
      onNotify(
        nextStatus === 'confirmed'
          ? `Cita #${data.appointment.folio} confirmada y horario bloqueado.`
          : nextStatus === 'cancelled'
          ? `Cita #${data.appointment.folio} cancelada y horario liberado.`
          : `Cita #${data.appointment.folio} marcada como completada.`
      );
    } catch {
      onNotify('Error de red al actualizar la cita.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingManual) return;
    setCreatingManual(true);
    try {
      const res = await fetch('/api/admin/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: manualName,
          clientPhone: manualPhone,
          appointmentDate: manualDate,
          timeSlot: manualSlot,
          durationMinutes: defaultDuration,
          status: 'confirmed',
          total: Number(manualTotal) || 0,
          depositAmount: defaultDeposit,
          serviceSummary: manualService || 'Cita agendada directo por Admin',
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        appointment?: AppointmentRecord;
      };
      if (!res.ok || !data.appointment) {
        onNotify(data.error || 'No se pudo crear la cita manual.');
        return;
      }
      onAppointmentsChange([data.appointment, ...appointments]);
      setShowManualModal(false);
      setManualName('');
      setManualPhone('');
      setManualService('');
      onNotify(`Cita manual #${data.appointment.folio} agendada y confirmada.`);
    } catch {
      onNotify('Error de red al crear cita manual.');
    } finally {
      setCreatingManual(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            {
              id: 'pending' as const,
              label: `Pendientes (${
                appointments.filter((a) => a.status === 'pending_deposit').length
              })`,
            },
            {
              id: 'confirmed' as const,
              label: `Confirmadas (${
                appointments.filter((a) => a.status === 'confirmed').length
              })`,
            },
            {
              id: 'history' as const,
              label: 'Historial',
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                filterTab === tab.id
                  ? 'bg-lilac-600 text-white border-lilac-400'
                  : 'bg-goth-900 text-slate-300 border-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowManualModal((v) => !v)}
          className="px-3 py-1.5 rounded-xl bg-lilac-950 hover:bg-lilac-900 border border-lilac-400/50 text-lilac-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <CalendarPlus className="w-3.5 h-3.5" />
          <span>Agendar / Bloquear manual</span>
        </button>
      </div>

      {showManualModal && (
        <form
          onSubmit={handleCreateManual}
          className="rounded-2xl bg-goth-900 border border-lilac-500/40 p-4 space-y-3"
        >
          <h3 className="text-sm font-bold text-white">
            Nueva cita manual confirmada (bloquea el horario de inmediato)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Nombre de la clienta"
              className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white"
            />
            <input
              type="tel"
              value={manualPhone}
              onChange={(e) => setManualPhone(e.target.value)}
              placeholder="WhatsApp 10 dígitos (opcional)"
              className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
            <input
              type="date"
              required
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
            <select
              value={manualSlot}
              onChange={(e) => setManualSlot(e.target.value)}
              className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            >
              {timeSlots.map((slot) => (
                <option key={slot} value={slot}>
                  {formatTimeLabel(slot)}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={manualService}
              onChange={(e) => setManualService(e.target.value)}
              placeholder="Servicio (ej. Soft Gel Largo #3)"
              className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              value={manualTotal}
              onChange={(e) => setManualTotal(e.target.value)}
              placeholder="Total MXN"
              className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualModal(false)}
              className="px-3 py-1.5 rounded-xl bg-goth-850 text-xs text-slate-300 border border-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creatingManual}
              className="px-4 py-1.5 rounded-xl bg-lilac-600 hover:bg-lilac-500 text-xs font-bold text-white cursor-pointer"
            >
              {creatingManual ? 'Guardando...' : 'Confirmar y Bloquear'}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-goth-900/50 py-8 text-center text-xs text-slate-400">
          No hay citas en esta vista por el momento.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((appt) => {
            const confirmWaUrl = buildWhatsAppUrl(
              buildAdminConfirmationWhatsAppMessage(appt),
              `52${appt.client_phone.replace(/\D/g, '')}`
            );
            const reminderWaUrl = buildWhatsAppUrl(
              buildAdminReminderWhatsAppMessage(appt),
              `52${appt.client_phone.replace(/\D/g, '')}`
            );

            return (
              <div
                key={appt.id}
                className="rounded-2xl bg-goth-900 border border-lilac-500/25 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-lilac-950 border border-lilac-500/40 text-lilac-200 font-mono text-[11px] font-bold">
                        #{appt.folio}
                      </span>
                      <strong className="text-sm text-white">
                        {appt.client_name}
                      </strong>
                      {appt.google_event_id && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-950/80 border border-purple-400/40 text-purple-200 font-mono text-[10px]">
                          Google Calendar ✓
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-3 font-mono">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-lilac-300" />
                        {appt.appointment_date} • {formatTimeLabel(appt.time_slot)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-emerald-400" />
                        {appt.client_phone}
                      </span>
                    </div>
                  </div>

                  <div className="text-right font-mono">
                    <div className="text-sm font-black text-metallic-lilac">
                      ${appt.total} MXN
                    </div>
                    <div className="text-[11px] text-emerald-400">
                      Saldo: ${appt.balance} MXN
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-goth-950/70 border border-slate-800 px-3 py-2 text-xs text-slate-300 space-y-0.5">
                  <div>
                    <strong>Base:</strong>{' '}
                    {appt.breakdown_json.baseName ?? 'Personalizado'}
                    {appt.breakdown_json.shapeName
                      ? ` • Punta: ${appt.breakdown_json.shapeName}`
                      : ''}
                  </div>
                  {appt.breakdown_json.retiroName && (
                    <div>
                      <strong>Retiro:</strong> {appt.breakdown_json.retiroName}
                    </div>
                  )}
                  {appt.breakdown_json.decors.length > 0 && (
                    <div className="text-[11px] text-slate-400">
                      <strong>Extras:</strong>{' '}
                      {appt.breakdown_json.decors
                        .map((d) => `${d.count}x ${d.name}`)
                        .join(', ')}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {appt.status === 'pending_deposit' && (
                    <button
                      type="button"
                      disabled={busyId === appt.id}
                      onClick={() => handleStatusChange(appt.id, 'confirmed')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirmar anticipo (${appt.deposit_amount})</span>
                    </button>
                  )}

                  {appt.status === 'confirmed' && (
                    <button
                      type="button"
                      disabled={busyId === appt.id}
                      onClick={() => handleStatusChange(appt.id, 'completed')}
                      className="px-3 py-1.5 rounded-xl bg-lilac-600 hover:bg-lilac-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completar</span>
                    </button>
                  )}

                  {(appt.status === 'pending_deposit' ||
                    appt.status === 'confirmed') && (
                    <>
                      <a
                        href={confirmWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Confirmar por WhatsApp</span>
                      </a>
                      <a
                        href={reminderWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-goth-850 hover:bg-goth-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Bell className="w-3.5 h-3.5 text-lilac-300" />
                        <span>Enviar recordatorio</span>
                      </a>
                      <button
                        type="button"
                        disabled={busyId === appt.id}
                        onClick={() => handleStatusChange(appt.id, 'cancelled')}
                        className="px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancelar</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
