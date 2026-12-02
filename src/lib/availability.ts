import type {
  BlockedRule,
  BusyInterval,
  DayAvailability,
  SlotAvailability,
  StudioScheduleConfig,
} from './types';

// Mexico City observes permanent UTC-06:00 (no DST since 2022).
const CDMX_OFFSET_MS = -6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_SCHEDULE_CONFIG: StudioScheduleConfig = {
  workingDays: [1, 2, 3, 4, 5], // Lunes a Viernes abiertos; Sábado y Domingo cerrados por defecto
  timeSlots: ['10:00', '13:00', '17:00'],
  slotDurationMinutes: 150, // 2.5 horas
  minLeadHours: 3, // Mismo día permitido mínimo 3 horas antes
  bookingHorizonDays: 60, // Hasta 60 días hacia adelante
  timezone: 'America/Mexico_City',
};

export function formatTimeLabel(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

export function getMexicoCityNow(nowUtc: Date = new Date()): {
  dateStr: string;
  minutesFromMidnight: number;
  isoMs: number;
} {
  const isoMs = nowUtc.getTime();
  const cdmx = new Date(isoMs + CDMX_OFFSET_MS);
  const y = cdmx.getUTCFullYear();
  const m = (cdmx.getUTCMonth() + 1).toString().padStart(2, '0');
  const d = cdmx.getUTCDate().toString().padStart(2, '0');
  const minutesFromMidnight = cdmx.getUTCHours() * 60 + cdmx.getUTCMinutes();
  return {
    dateStr: `${y}-${m}-${d}`,
    minutesFromMidnight,
    isoMs,
  };
}

function parseDateParts(dateStr: string): { year: number; month0: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, month0: m - 1, day: d };
}

export function getCdmxDayOfWeek(dateStr: string): number {
  const { year, month0, day } = parseDateParts(dateStr);
  return new Date(Date.UTC(year, month0, day)).getUTCDay();
}

export function cdmxSlotStartUtcMs(dateStr: string, time24: string): number {
  const { year, month0, day } = parseDateParts(dateStr);
  const [hh, mm] = time24.split(':').map(Number);
  // UTC ms corresponding to CDMX local time (UTC = CDMX + 6h)
  return Date.UTC(year, month0, day, hh, mm, 0, 0) - CDMX_OFFSET_MS;
}

function daysBetweenDateStrings(fromDateStr: string, toDateStr: string): number {
  const a = parseDateParts(fromDateStr);
  const b = parseDateParts(toDateStr);
  const aUtc = Date.UTC(a.year, a.month0, a.day);
  const bUtc = Date.UTC(b.year, b.month0, b.day);
  return Math.round((bUtc - aUtc) / DAY_MS);
}

export function computeDayAvailability(
  dateStr: string,
  config: StudioScheduleConfig,
  busyIntervals: BusyInterval[] = [],
  blockedRules: BlockedRule[] = [],
  nowUtc: Date = new Date()
): DayAvailability {
  const dayOfWeek = getCdmxDayOfWeek(dateStr);
  const isWorkingDay = config.workingDays.includes(dayOfWeek);
  const cdmxNow = getMexicoCityNow(nowUtc);
  const dayDelta = daysBetweenDateStrings(cdmxNow.dateStr, dateStr);
  const inHorizon = dayDelta >= 0 && dayDelta <= config.bookingHorizonDays;
  const isDayBlocked = blockedRules.some(
    (r) => r.date === dateStr && (r.timeSlot === null || r.timeSlot === undefined)
  );

  const parsedBusy = busyIntervals.map((b) => ({
    startMs: new Date(b.startIso).getTime(),
    endMs: new Date(b.endIso).getTime(),
  }));

  const durationMs = config.slotDurationMinutes * 60 * 1000;
  const minLeadMs = config.minLeadHours * 60 * 60 * 1000;

  const slots: SlotAvailability[] = config.timeSlots.map((time) => {
    const label = formatTimeLabel(time);

    if (!inHorizon) {
      return { time, label, status: 'unavailable', reasonCode: 'out_of_range' };
    }
    if (!isWorkingDay) {
      return { time, label, status: 'unavailable', reasonCode: 'non_working_day' };
    }
    if (
      isDayBlocked ||
      blockedRules.some((r) => r.date === dateStr && r.timeSlot === time)
    ) {
      return { time, label, status: 'unavailable', reasonCode: 'blocked' };
    }

    const slotStartMs = cdmxSlotStartUtcMs(dateStr, time);
    const slotEndMs = slotStartMs + durationMs;

    if (slotStartMs - cdmxNow.isoMs < minLeadMs) {
      return { time, label, status: 'unavailable', reasonCode: 'lead_time' };
    }

    const overlapsBusy = parsedBusy.some(
      (b) => slotStartMs < b.endMs && slotEndMs > b.startMs
    );
    if (overlapsBusy) {
      return { time, label, status: 'unavailable', reasonCode: 'busy' };
    }

    return { time, label, status: 'available', reasonCode: null };
  });

  const isBookable =
    inHorizon && isWorkingDay && !isDayBlocked && slots.some((s) => s.status === 'available');

  return {
    date: dateStr,
    dayOfWeek,
    isWorkingDay,
    isBookable,
    slots,
  };
}

export function computeMonthAvailability(
  year: number,
  monthIndex0: number,
  config: StudioScheduleConfig,
  busyIntervals: BusyInterval[] = [],
  blockedRules: BlockedRule[] = [],
  nowUtc: Date = new Date()
): DayAvailability[] {
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  const monthStr = (monthIndex0 + 1).toString().padStart(2, '0');
  const results: DayAvailability[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = d.toString().padStart(2, '0');
    const dateStr = `${year}-${monthStr}-${dayStr}`;
    results.push(
      computeDayAvailability(dateStr, config, busyIntervals, blockedRules, nowUtc)
    );
  }
  return results;
}
