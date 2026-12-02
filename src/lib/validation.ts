import { SERVICES_DATABASE } from './catalog';
import type { ServiceItem, ServiceStep, ValidationResult } from './types';

export function isBaseServiceStep(step: ServiceStep): boolean {
  return (
    step === 'base_natural' ||
    step === 'base_extension' ||
    step === 'base_presson'
  );
}

export function getOwnRecordValue<T>(
  record: Record<string, T> | undefined | null,
  key: string | null | undefined
): T | null {
  if (!record || typeof key !== 'string' || !key) return null;
  if (!Object.prototype.hasOwnProperty.call(record, key)) return null;
  return record[key] ?? null;
}

export function isValidCalendarDate(dateStr: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function isValidTime24(timeStr: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr);
}

/**
 * Normalizes a Mexican phone input by stripping non-digits and optional leading "52"
 * (or "521" mobile prefix) only when the remaining local number is 10 digits.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('52')) {
    return digits.slice(2);
  }
  if (digits.length === 13 && digits.startsWith('521')) {
    return digits.slice(3);
  }
  return digits;
}

export function validateClientForm(
  input: {
    baseId: string | null;
    clientName: string;
    clientPhone: string;
    selectedDate: string | null;
    selectedTime: string | null;
  },
  catalog: Record<string, ServiceItem> = SERVICES_DATABASE
): ValidationResult {
  const trimmedName = input.clientName.trim();
  const hasLetters = /\p{L}/u.test(trimmedName);
  const isDigitsOnly =
    trimmedName.length > 0 && /^\d+$/.test(trimmedName.replace(/\s+/g, ''));
  const nameValid =
    trimmedName.length > 0 &&
    trimmedName.length <= 120 &&
    hasLetters &&
    !isDigitsOnly;

  const normalizedPhone = normalizePhone(input.clientPhone);
  const phoneValid = /^\d{10}$/.test(normalizedPhone);

  const matchedBase = getOwnRecordValue(catalog, input.baseId);
  const baseValid = Boolean(matchedBase && isBaseServiceStep(matchedBase.step));
  const slotValid = Boolean(input.selectedDate && input.selectedTime);

  let firstErrorField: ValidationResult['firstErrorField'] = null;
  let errorMsg = '';

  if (!baseValid) {
    firstErrorField = 'base';
    errorMsg =
      'Selecciona un servicio base en el Paso 02 antes de enviar tu cotización.';
  } else if (!slotValid) {
    firstErrorField = 'slot';
    errorMsg =
      'Elige una fecha y uno de los horarios disponibles en el calendario.';
  } else if (!nameValid) {
    firstErrorField = 'name';
    errorMsg =
      trimmedName.length === 0
        ? 'Ingresa tu nombre (obligatorio para agendar tu cita).'
        : 'El nombre debe incluir letras válidas (no solo números o símbolos).';
  } else if (!phoneValid) {
    firstErrorField = 'phone';
    errorMsg = 'Ingresa tu WhatsApp a 10 dígitos para confirmar tu cita.';
  }

  return {
    isValid: baseValid && slotValid && nameValid && phoneValid,
    baseValid,
    slotValid,
    nameValid,
    phoneValid,
    normalizedPhone,
    firstErrorField,
    errorMsg,
  };
}
