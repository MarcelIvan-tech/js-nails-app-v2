export type ShapeId = 'almendra' | 'cuadrada' | 'estilete' | 'coffin';

export type BaseCategory = 'natural' | 'softgel' | 'acrilico' | 'polygel' | 'presson';

export type DecorFilterCategory = 'all' | 'efectos' | 'charms' | 'stickers' | 'relieve' | 'art';

export type ServiceStep = 'base_natural' | 'base_extension' | 'base_presson' | 'retiro' | 'decor';

export interface ServiceItem {
  id: string;
  step: ServiceStep;
  cat?: BaseCategory;
  catType?: Exclude<DecorFilterCategory, 'all'>;
  name: string;
  price: number;
  unit: string;
  desc: string;
  iconKey: string;
}

export interface ShapeItem {
  id: ShapeId;
  name: string;
  shortName: string;
  desc: string;
  price: 0;
  imageSrc: string;
}

export interface QuoteSelection {
  shapeId: ShapeId | null;
  baseId: string | null;
  retiroId: string;
  decorations: Record<string, number>;
}

export interface ActiveDecorItem extends ServiceItem {
  count: number;
  subtotal: number;
}

export interface QuoteSummary {
  itemsCount: number;
  subtotal: number;
  total: number;
  deposit: number;
  balance: number;
  baseItem: ServiceItem | null;
  shapeItem: ShapeItem | null;
  retiroItem: ServiceItem | null;
  activeDecors: ActiveDecorItem[];
  decorTotal: number;
}

export interface BookingSlotSelection {
  date: string;
  time: string;
  label: string;
}

export interface ValidationResult {
  isValid: boolean;
  baseValid: boolean;
  slotValid: boolean;
  nameValid: boolean;
  phoneValid: boolean;
  normalizedPhone: string;
  firstErrorField: 'base' | 'slot' | 'name' | 'phone' | null;
  errorMsg: string;
}

export interface StudioScheduleConfig {
  workingDays: number[]; // 0 = Domingo ... 6 = Sábado
  timeSlots: string[]; // "10:00", "13:00", "17:00"
  slotDurationMinutes: number;
  minLeadHours: number;
  bookingHorizonDays: number;
  timezone: 'America/Mexico_City';
}

export interface BusyInterval {
  startIso: string;
  endIso: string;
}

export interface BlockedRule {
  date: string; // YYYY-MM-DD
  timeSlot?: string | null; // null/undefined = día completo bloqueado
}

export type SlotStatus = 'available' | 'unavailable';

export type SlotUnavailableReason =
  | 'non_working_day'
  | 'out_of_range'
  | 'lead_time'
  | 'blocked'
  | 'busy';

export interface SlotAvailability {
  time: string;
  label: string;
  status: SlotStatus;
  reasonCode: SlotUnavailableReason | null;
}

export interface DayAvailability {
  date: string; // YYYY-MM-DD
  dayOfWeek: number;
  isWorkingDay: boolean;
  isBookable: boolean;
  slots: SlotAvailability[];
}
