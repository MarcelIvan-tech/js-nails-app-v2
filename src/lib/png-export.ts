import { toPng } from 'html-to-image';
import {
  computeDayAvailability,
  getCdmxDayOfWeek,
  getMexicoCityNow,
} from './availability';
import type {
  BlockedRule,
  BusyInterval,
  DayAvailability,
  StudioScheduleConfig,
} from './types';

function addDaysToDateStr(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d + offsetDays);
  const dt = new Date(utc);
  const yy = dt.getUTCFullYear();
  const mm = (dt.getUTCMonth() + 1).toString().padStart(2, '0');
  const dd = dt.getUTCDate().toString().padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Computes a Monday-to-Sunday 7-day availability window around selectedDate
 * (or around today's CDMX date if nothing is selected).
 */
export function getWeekDaysWindow(
  selectedDate: string | null,
  scheduleConfig: StudioScheduleConfig,
  busyIntervals: BusyInterval[] = [],
  blockedRules: BlockedRule[] = [],
  nowUtc: Date = new Date()
): DayAvailability[] {
  const anchor = selectedDate || getMexicoCityNow(nowUtc).dateStr;
  const dow = getCdmxDayOfWeek(anchor); // 0=Sun..6=Sat
  const daysFromMonday = (dow + 6) % 7;
  const mondayDate = addDaysToDateStr(anchor, -daysFromMonday);

  const week: DayAvailability[] = [];
  for (let i = 0; i < 7; i++) {
    const dStr = addDaysToDateStr(mondayDate, i);
    week.push(
      computeDayAvailability(
        dStr,
        scheduleConfig,
        busyIntervals,
        blockedRules,
        nowUtc
      )
    );
  }
  return week;
}

export async function exportElementToPngHd(
  element: HTMLElement,
  filename: string
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#09070f',
  });

  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
