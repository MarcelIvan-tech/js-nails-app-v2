import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SCHEDULE_CONFIG,
  computeDayAvailability,
  computeMonthAvailability,
  formatTimeLabel,
} from '@/lib/availability';

describe('Motor de disponibilidad America/Mexico_City', () => {
  it('mantiene la configuración inicial Lunes-Viernes, 3 turnos, 2.5h, 3h antelación y 60 días', () => {
    expect(DEFAULT_SCHEDULE_CONFIG.workingDays).toEqual([1, 2, 3, 4, 5]);
    expect(DEFAULT_SCHEDULE_CONFIG.timeSlots).toEqual(['10:00', '13:00', '17:00']);
    expect(DEFAULT_SCHEDULE_CONFIG.slotDurationMinutes).toBe(150);
    expect(DEFAULT_SCHEDULE_CONFIG.minLeadHours).toBe(3);
    expect(DEFAULT_SCHEDULE_CONFIG.bookingHorizonDays).toBe(60);
    expect(DEFAULT_SCHEDULE_CONFIG.timezone).toBe('America/Mexico_City');
    expect(formatTimeLabel('10:00')).toBe('10:00 AM');
    expect(formatTimeLabel('13:00')).toBe('1:00 PM');
    expect(formatTimeLabel('17:00')).toBe('5:00 PM');
  });

  it('marca Sábado y Domingo como no laborables por defecto y Lunes a Viernes como disponibles', () => {
    const nowUtc = new Date('2026-12-01T15:00:00Z'); // 09:00 AM CDMX
    const sat = computeDayAvailability('2026-12-05', DEFAULT_SCHEDULE_CONFIG, [], [], nowUtc);
    const sun = computeDayAvailability('2026-12-06', DEFAULT_SCHEDULE_CONFIG, [], [], nowUtc);
    const mon = computeDayAvailability('2026-12-07', DEFAULT_SCHEDULE_CONFIG, [], [], nowUtc);

    expect(sat.isWorkingDay).toBe(false);
    expect(sat.slots.every((s) => s.status === 'unavailable')).toBe(true);
    expect(sun.isWorkingDay).toBe(false);
    expect(sun.slots.every((s) => s.status === 'unavailable')).toBe(true);

    expect(mon.isWorkingDay).toBe(true);
    expect(mon.isBookable).toBe(true);
    expect(mon.slots.map((s) => s.status)).toEqual([
      'available',
      'available',
      'available',
    ]);
  });

  it('detecta traslape en bloques de 2.5 horas contra eventos ocupados', () => {
    const nowUtc = new Date('2026-12-01T15:00:00Z');
    // Evento personal 11:00 AM - 12:00 PM CDMX (17:00Z - 18:00Z) el lunes 2026-12-07
    const busy = [
      {
        startIso: '2026-12-07T17:00:00.000Z',
        endIso: '2026-12-07T18:00:00.000Z',
      },
    ];
    const mon = computeDayAvailability('2026-12-07', DEFAULT_SCHEDULE_CONFIG, busy, [], nowUtc);
    expect(mon.slots.find((s) => s.time === '10:00')?.status).toBe('unavailable');
    expect(mon.slots.find((s) => s.time === '10:00')?.reasonCode).toBe('busy');
    expect(mon.slots.find((s) => s.time === '13:00')?.status).toBe('available');
    expect(mon.slots.find((s) => s.time === '17:00')?.status).toBe('available');
  });

  it('aplica frontera exacta de 3 horas el mismo día en America/Mexico_City', () => {
    // 2026-12-07 07:00:00 CDMX == 13:00:00Z (faltan exactamente 3h para las 10:00 AM)
    const at700Cdmx = new Date('2026-12-07T13:00:00.000Z');
    const dayAt700 = computeDayAvailability('2026-12-07', DEFAULT_SCHEDULE_CONFIG, [], [], at700Cdmx);
    expect(dayAt700.slots.find((s) => s.time === '10:00')?.status).toBe('available');

    // 2026-12-07 07:01:00 CDMX == 13:01:00Z (faltan 2h 59m -> bloqueado)
    const at701Cdmx = new Date('2026-12-07T13:01:00.000Z');
    const dayAt701 = computeDayAvailability('2026-12-07', DEFAULT_SCHEDULE_CONFIG, [], [], at701Cdmx);
    expect(dayAt701.slots.find((s) => s.time === '10:00')?.status).toBe('unavailable');
    expect(dayAt701.slots.find((s) => s.time === '10:00')?.reasonCode).toBe('lead_time');
    expect(dayAt701.slots.find((s) => s.time === '13:00')?.status).toBe('available');
    expect(dayAt701.slots.find((s) => s.time === '17:00')?.status).toBe('available');
  });

  it('respeta fechas pasadas y horizonte máximo de 60 días', () => {
    const nowUtc = new Date('2026-12-07T15:00:00Z'); // 09:00 AM CDMX el 2026-12-07
    const past = computeDayAvailability('2026-12-06', DEFAULT_SCHEDULE_CONFIG, [], [], nowUtc);
    const day60 = computeDayAvailability('2027-02-05', DEFAULT_SCHEDULE_CONFIG, [], [], nowUtc); // Viernes (+60 días)
    const day61 = computeDayAvailability('2027-02-06', DEFAULT_SCHEDULE_CONFIG, [], [], nowUtc);

    expect(past.isBookable).toBe(false);
    expect(past.slots.every((s) => s.status === 'unavailable')).toBe(true);

    expect(day60.isBookable).toBe(true);
    expect(day60.isWorkingDay).toBe(true);
    expect(day60.slots.every((s) => s.status === 'available')).toBe(true);

    expect(day61.isBookable).toBe(false);
    expect(day61.slots.every((s) => s.status === 'unavailable')).toBe(true);
  });

  it('aplica bloqueos manuales por día completo y por turno sin filtrar PII', () => {
    const nowUtc = new Date('2026-12-01T15:00:00Z');
    const blocked = [
      { date: '2026-12-08', timeSlot: null },
      { date: '2026-12-09', timeSlot: '13:00' },
    ];
    const monthDays = computeMonthAvailability(2026, 11, DEFAULT_SCHEDULE_CONFIG, [], blocked, nowUtc);
    expect(monthDays).toHaveLength(31);

    const dec8 = monthDays.find((d) => d.date === '2026-12-08')!;
    const dec9 = monthDays.find((d) => d.date === '2026-12-09')!;
    expect(dec8.slots.every((s) => s.status === 'unavailable' && s.reasonCode === 'blocked')).toBe(true);
    expect(dec9.slots.find((s) => s.time === '13:00')?.status).toBe('unavailable');
    expect(dec9.slots.find((s) => s.time === '10:00')?.status).toBe('available');

    const serialized = JSON.stringify(monthDays);
    expect(serialized).not.toMatch(/clientName|clientPhone|summary|title|reason(?!Code)/i);
  });
});
