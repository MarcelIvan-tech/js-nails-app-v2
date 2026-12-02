export type ShapeId = 'almendra' | 'cuadrada' | 'estilete' | 'coffin';

export type BaseCategory = 'natural' | 'softgel' | 'acrilico' | 'polygel' | 'presson';

export type DecorFilterCategory = 'all' | 'efectos' | 'charms' | 'stickers' | 'relieve' | 'art';

export type ServiceStep = 'base_natural' | 'base_extension' | 'base_presson' | 'retiro' | 'decor';

export interface ServiceItem {
  id: string;
  step: ServiceStep;
  cat?: BaseCategory;
  catType?: Exclude<DecorFilterCategory, 'all'>;
  pricingMode?: 'fixed' | 'per_unit';
  name: string;
  price: number;
  unit: string;
  desc: string;
  iconKey: string;
  sortOrder?: number;
  isActive?: boolean;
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

export interface StudioSettings extends StudioScheduleConfig {
  depositAmount: number;
  whatsappPhone: string;
}

export interface GalleryPhoto {
  id: string;
  imageUrl: string;
  storagePath?: string | null;
  caption: string;
  sortOrder: number;
  isVisible: boolean;
}

export type AppointmentStatus =
  | 'pending_deposit'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export interface AppointmentBreakdown {
  shapeName: string | null;
  baseName: string | null;
  retiroName: string | null;
  decors: Array<{
    id: string;
    name: string;
    count: number;
    unit: string;
    subtotal: number;
  }>;
}

export interface AppointmentRecord {
  id: string;
  folio: string;
  client_name: string;
  client_phone: string;
  appointment_date: string;
  time_slot: string;
  duration_minutes: number;
  status: AppointmentStatus;
  breakdown_json: AppointmentBreakdown;
  subtotal: number;
  deposit_amount: number;
  total: number;
  balance: number;
  google_event_id: string | null;
  notes: string;
  created_at: string;
}
