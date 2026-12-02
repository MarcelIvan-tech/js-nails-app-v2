import { SERVICES_DATABASE } from './catalog';
import type { ServiceItem, ValidationResult } from './types';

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
  const nameValid = trimmedName.length > 0 && hasLetters && !isDigitsOnly;

  const normalizedPhone = normalizePhone(input.clientPhone);
  const phoneValid = /^\d{10}$/.test(normalizedPhone);

  const baseValid = Boolean(input.baseId && catalog[input.baseId]);
  const slotValid = Boolean(input.selectedDate && input.selectedTime);

  let firstErrorField: ValidationResult['firstErrorField'] = null;
  let errorMsg = '';

  if (!baseValid) {
    firstErrorField = 'base';
    errorMsg = 'Selecciona un servicio base en el Paso 02 antes de enviar tu cotización.';
  } else if (!slotValid) {
    firstErrorField = 'slot';
    errorMsg = 'Elige una fecha y uno de los horarios disponibles en el calendario.';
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
