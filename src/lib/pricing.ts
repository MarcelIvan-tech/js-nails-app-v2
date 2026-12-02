import { formatTimeLabel } from './availability';
import {
  FIXED_DEPOSIT_MXN,
  SERVICES_DATABASE,
  SHAPES_DATABASE,
  STUDIO_WHATSAPP,
} from './catalog';
import type {
  ActiveDecorItem,
  AppointmentRecord,
  BookingSlotSelection,
  QuoteSelection,
  QuoteSummary,
  ServiceItem,
} from './types';
import { getOwnRecordValue, isBaseServiceStep } from './validation';

const MAX_DECOR_COUNT = 50;

export function calculateQuote(
  selection: QuoteSelection,
  catalog: Record<string, ServiceItem> = SERVICES_DATABASE,
  fixedDeposit: number = FIXED_DEPOSIT_MXN
): QuoteSummary {
  const rawBase = getOwnRecordValue(catalog, selection.baseId);
  const baseItem = rawBase && isBaseServiceStep(rawBase.step) ? rawBase : null;

  const shapeItem = getOwnRecordValue(SHAPES_DATABASE, selection.shapeId);

  const rawRetiro = getOwnRecordValue(catalog, selection.retiroId);
  const retiroItem =
    rawRetiro && rawRetiro.step === 'retiro' ? rawRetiro : null;

  const basePrice = baseItem ? baseItem.price : 0;
  const retiroPrice = retiroItem ? retiroItem.price : 0;

  let decorTotal = 0;
  let itemsCount = baseItem ? 1 : 0;
  const activeDecors: ActiveDecorItem[] = [];

  if (
    selection.decorations &&
    typeof selection.decorations === 'object' &&
    !Array.isArray(selection.decorations)
  ) {
    for (const [id, rawCount] of Object.entries(selection.decorations)) {
      const count = Math.min(
        MAX_DECOR_COUNT,
        Math.max(0, Math.floor(Number(rawCount) || 0))
      );
      const item = getOwnRecordValue(catalog, id);
      if (count > 0 && item && item.step === 'decor') {
        const subtotal = count * item.price;
        decorTotal += subtotal;
        itemsCount += count;
        activeDecors.push({
          ...item,
          count,
          subtotal,
        });
      }
    }
  }

  if (retiroPrice > 0) {
    itemsCount += 1;
  }

  const subtotal = basePrice + retiroPrice + decorTotal;
  const total = Math.max(0, subtotal);
  const safeDepositCap = Math.max(0, fixedDeposit);
  const deposit = total > 0 ? Math.min(safeDepositCap, total) : 0;
  const balance = Math.max(0, total - deposit);

  return {
    itemsCount,
    subtotal,
    total,
    deposit,
    balance,
    baseItem,
    shapeItem,
    retiroItem,
    activeDecors,
    decorTotal,
  };
}

export interface WhatsAppMessageOptions {
  catalog?: Record<string, ServiceItem>;
  depositAmount?: number;
  studioWhatsapp?: string;
  folio?: string | null;
}

export function generateWhatsAppMessage(
  selection: QuoteSelection,
  clientName: string,
  clientPhone: string,
  slot: BookingSlotSelection | null,
  options?: WhatsAppMessageOptions
): string {
  const catalog = options?.catalog ?? SERVICES_DATABASE;
  const depositCap = options?.depositAmount ?? FIXED_DEPOSIT_MXN;
  const summary = calculateQuote(selection, catalog, depositCap);
  const cleanName = clientName.trim() || 'Por confirmar';
  const cleanPhone = clientPhone.trim() || 'Por confirmar';
  const slotDisplay = slot
    ? `${slot.date} a las ${slot.label}`
    : 'A coordinar';
  const displayStudioPhone =
    options?.studioWhatsapp === '522711045293' || !options?.studioWhatsapp
      ? '+52 271 104 5293'
      : `+${options.studioWhatsapp.replace(/\D/g, '')}`;

  const decLines = summary.activeDecors.map(
    (d) => `• ${d.name}: ${d.count} (${d.unit}) = $${d.subtotal} MXN`
  );

  let msg = `🖤 *COTIZACIÓN OFICIAL — JS NAILS* 🖤\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━\n`;
  if (options?.folio) {
    msg += `🎟️ *Folio de solicitud:* #${options.folio}\n`;
  }
  msg += `✨ *Clienta:* ${cleanName}\n`;
  msg += `📱 *WhatsApp:* ${cleanPhone}\n`;
  msg += `📅 *Fecha y horario solicitado:* ${slotDisplay}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `💅 *FORMA DE PUNTA (Costo $0 MXN):*\n`;
  msg += `• ${summary.shapeItem ? summary.shapeItem.name : 'Por confirmar'} — Incluida ($0 MXN)\n\n`;
  msg += `💅 *SERVICIO PRINCIPAL:*\n`;
  msg += `• ${summary.baseItem ? summary.baseItem.name : 'Ningún servicio seleccionado'} ($${summary.baseItem ? summary.baseItem.price : 0} MXN)\n`;
  if (summary.baseItem && summary.baseItem.step !== 'base_presson') {
    msg += `  ↳ _Incluye manicura combinada rusa/híbrida profesional_\n`;
  }
  msg += `\n`;

  if (summary.retiroItem && summary.retiroItem.price > 0) {
    msg += `🔄 *RETIRO PREVIO:*\n`;
    msg += `• ${summary.retiroItem.name} (+$${summary.retiroItem.price} MXN)\n\n`;
  }

  if (decLines.length > 0) {
    msg += `🎨 *DECORACIONES & NAIL ART:*\n`;
    msg += `${decLines.join('\n')}\n\n`;
  } else {
    msg += `🎨 *DECORACIONES:* Sin decoraciones extra (Esmaltado liso)\n\n`;
  }

  msg += `━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `💵 *Subtotal:* $${summary.subtotal} MXN\n`;
  msg += `🔥 *TOTAL A PAGAR:* $${summary.total} MXN\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `📌 *Anticipo fijo reglamentario:* $${summary.deposit} MXN\n`;
  msg += `💳 *Saldo a liquidar en tu cita:* $${summary.balance} MXN\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `✨ _Para apartar tu cita oficial, envía esta solicitud a JS Nails (${displayStudioPhone}) y solicita los datos de transferencia para tu anticipo de $${summary.deposit} MXN. ¡Será un placer atenderte!_ 🖤💅`;

  return msg;
}

export function buildWhatsAppUrl(
  message: string,
  targetPhone: string = STUDIO_WHATSAPP
): string {
  const digits = targetPhone.replace(/[^0-9]/g, '') || STUDIO_WHATSAPP;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildAdminConfirmationWhatsAppMessage(
  appt: AppointmentRecord
): string {
  const timeLabel = formatTimeLabel(appt.time_slot);
  return (
    `🖤 *JS NAILS — CITA CONFIRMADA* 🖤\n` +
    `Hola *${appt.client_name}*, recibimos tu anticipo de $${appt.deposit_amount} MXN.\n\n` +
    `🎟️ *Folio:* #${appt.folio}\n` +
    `📅 *Fecha:* ${appt.appointment_date}\n` +
    `🕒 *Horario:* ${timeLabel}\n` +
    `💅 *Servicio:* ${appt.breakdown_json.baseName ?? 'Servicio personalizado'}\n` +
    `💳 *Saldo pendiente en tu cita:* $${appt.balance} MXN\n\n` +
    `✨ _Tu espacio oficial ya está apartado. Te esperamos puntualmente._ 🖤💅`
  );
}

export function buildAdminReminderWhatsAppMessage(
  appt: AppointmentRecord
): string {
  const timeLabel = formatTimeLabel(appt.time_slot);
  return (
    `🖤 *RECORDATORIO DE CITA — JS NAILS* 🖤\n` +
    `Hola *${appt.client_name}*, te recordamos tu cita próxima con folio *#${appt.folio}*:\n\n` +
    `📅 *Fecha:* ${appt.appointment_date}\n` +
    `🕒 *Horario:* ${timeLabel}\n` +
    `💳 *Saldo en cita:* $${appt.balance} MXN\n\n` +
    `Cualquier ajuste avísanos con anticipación. ¡Nos vemos pronto! 🖤💅`
  );
}
