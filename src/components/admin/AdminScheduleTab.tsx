'use client';

import React, { useState } from 'react';
import { CalendarOff, Plus, Save, Trash2 } from 'lucide-react';
import { formatTimeLabel } from '@/lib/availability';
import type { StudioSettings } from '@/lib/types';

export interface BlockedDateRow {
  id: string;
  date: string;
  time_slot: string | null;
  reason: string;
}

const WEEKDAYS = [
  { id: 1, label: 'Lun' },
  { id: 2, label: 'Mar' },
  { id: 3, label: 'Mié' },
  { id: 4, label: 'Jue' },
  { id: 5, label: 'Vie' },
  { id: 6, label: 'Sáb' },
  { id: 0, label: 'Dom' },
];

export function AdminScheduleTab({
  settings,
  blockedDates,
  onSettingsChange,
  onBlockedDatesChange,
  onNotify,
}: {
  settings: StudioSettings;
  blockedDates: BlockedDateRow[];
  onSettingsChange: (next: StudioSettings) => void;
  onBlockedDatesChange: (next: BlockedDateRow[]) => void;
  onNotify: (msg: string) => void;
}) {
  const [workingDays, setWorkingDays] = useState<number[]>(settings.workingDays);
  const [timeSlotsText, setTimeSlotsText] = useState(
    settings.timeSlots.join(', ')
  );
  const [durationMinutes, setDurationMinutes] = useState(
    String(settings.slotDurationMinutes)
  );
  const [minLeadHours, setMinLeadHours] = useState(String(settings.minLeadHours));
  const [horizonDays, setHorizonDays] = useState(
    String(settings.bookingHorizonDays)
  );
  const [saving, setSaving] = useState(false);

  const [blockDate, setBlockDate] = useState('');
  const [blockSlot, setBlockSlot] = useState('');
  const [blockReason, setBlockReason] = useState('');
  const [blocking, setBlocking] = useState(false);

  const toggleDay = (dayId: number) => {
    setWorkingDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((d) => d !== dayId)
        : [...prev, dayId].sort((a, b) => a - b)
    );
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    const parsedSlots = timeSlotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/admin/schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workingDays,
          timeSlots: parsedSlots,
          slotDurationMinutes: Number(durationMinutes),
          minLeadHours: Number(minLeadHours),
          bookingHorizonDays: Number(horizonDays),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onNotify(data.error || 'No se pudo guardar la agenda.');
        return;
      }
      onSettingsChange({
        ...settings,
        workingDays,
        timeSlots: parsedSlots,
        slotDurationMinutes: Number(durationMinutes),
        minLeadHours: Number(minLeadHours),
        bookingHorizonDays: Number(horizonDays),
      });
      onNotify('Horarios y días laborales actualizados.');
    } catch {
      onNotify('Error de red al guardar horarios.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockDate || blocking) return;
    setBlocking(true);
    try {
      const res = await fetch('/api/admin/blocked-dates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: blockDate,
          timeSlot: blockSlot || null,
          reason: blockReason,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        blockedDate?: BlockedDateRow;
      };
      if (!res.ok || !data.blockedDate) {
        onNotify(data.error || 'No se pudo bloquear la fecha.');
        return;
      }
      onBlockedDatesChange([...blockedDates, data.blockedDate]);
      setBlockDate('');
      setBlockSlot('');
      setBlockReason('');
      onNotify('Fecha bloqueada correctamente.');
    } catch {
      onNotify('Error de red al bloquear fecha.');
    } finally {
      setBlocking(false);
    }
  };

  const handleDeleteBlock = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/blocked-dates/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        onNotify('No se pudo eliminar el bloqueo.');
        return;
      }
      onBlockedDatesChange(blockedDates.filter((b) => b.id !== id));
      onNotify('Bloqueo eliminado.');
    } catch {
      onNotify('Error de red al eliminar bloqueo.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-goth-900 border border-lilac-500/30 p-4 space-y-4">
        <h3 className="text-sm font-bold text-white">
          Días laborales y horarios disponibles
        </h3>

        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((wd) => {
            const active = workingDays.includes(wd.id);
            return (
              <button
                key={wd.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDay(wd.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                  active
                    ? 'bg-lilac-600 text-white border-lilac-300'
                    : 'bg-goth-850 text-slate-400 border-slate-700'
                }`}
              >
                {wd.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="admin-time-slots"
              className="block text-[11px] font-mono text-slate-300 mb-1"
            >
              Turnos del día (formato 24h separados por coma)
            </label>
            <input
              id="admin-time-slots"
              type="text"
              value={timeSlotsText}
              onChange={(e) => setTimeSlotsText(e.target.value)}
              placeholder="10:00, 13:00, 17:00"
              className="w-full rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="admin-slot-duration"
              className="block text-[11px] font-mono text-slate-300 mb-1"
            >
              Duración del bloque (min — 150 = 2.5h, 180 = 3h)
            </label>
            <input
              id="admin-slot-duration"
              type="number"
              min="30"
              max="480"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="admin-lead-hours"
              className="block text-[11px] font-mono text-slate-300 mb-1"
            >
              Mínimo mismo día (horas de anticipación)
            </label>
            <input
              id="admin-lead-hours"
              type="number"
              min="0"
              max="72"
              value={minLeadHours}
              onChange={(e) => setMinLeadHours(e.target.value)}
              className="w-full rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="admin-horizon-days"
              className="block text-[11px] font-mono text-slate-300 mb-1"
            >
              Días futuros visibles en calendario
            </label>
            <input
              id="admin-horizon-days"
              type="number"
              min="7"
              max="180"
              value={horizonDays}
              onChange={(e) => setHorizonDays(e.target.value)}
              className="w-full rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSaveSchedule}
          className="px-4 py-2 rounded-xl bg-lilac-600 hover:bg-lilac-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Guardando...' : 'Guardar Horarios'}</span>
        </button>
      </div>

      {/* Manual Blocked Dates */}
      <form
        onSubmit={handleAddBlock}
        className="rounded-2xl bg-goth-900 border border-slate-800 p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
          <CalendarOff className="w-4 h-4 text-rose-400" />
          <span>Bloquear día inhábil o turno específico</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="date"
            required
            value={blockDate}
            onChange={(e) => setBlockDate(e.target.value)}
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
          />
          <select
            value={blockSlot}
            onChange={(e) => setBlockSlot(e.target.value)}
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
          >
            <option value="">Todo el día</option>
            {settings.timeSlots.map((slot) => (
              <option key={slot} value={slot}>
                Solo {formatTimeLabel(slot)}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={blockReason}
            onChange={(e) => setBlockReason(e.target.value)}
            placeholder="Nota interna (privada)"
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={blocking}
            className="px-3 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Bloquear</span>
          </button>
        </div>

        {blockedDates.length > 0 && (
          <div className="space-y-1.5 pt-2">
            {blockedDates.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-xl bg-goth-950/70 border border-slate-800 px-3 py-2 text-xs"
              >
                <span className="font-mono text-slate-200">
                  {b.date}{' '}
                  {b.time_slot
                    ? `• ${formatTimeLabel(b.time_slot)}`
                    : '• Día completo'}{' '}
                  {b.reason ? (
                    <span className="text-slate-400">({b.reason})</span>
                  ) : null}
                </span>
                <button
                  type="button"
                  aria-label={`Desbloquear ${b.date}`}
                  onClick={() => handleDeleteBlock(b.id)}
                  className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}
