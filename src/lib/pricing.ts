import {
  FIXED_DEPOSIT_MXN,
  SERVICES_DATABASE,
  SHAPES_DATABASE,
  STUDIO_WHATSAPP,
} from './catalog';
import type {
  ActiveDecorItem,
  BookingSlotSelection,
  QuoteSelection,
  QuoteSummary,
} from './types';

export function calculateQuote(selection: QuoteSelection): QuoteSummary {
  const baseItem = selection.baseId
    ? SERVICES_DATABASE[selection.baseId] ?? null
    : null;
  const shapeItem = selection.shapeId
    ? SHAPES_DATABASE[selection.shapeId] ?? null
    : null;
  const retiroItem = selection.retiroId
    ? SERVICES_DATABASE[selection.retiroId] ?? null
    : null;

  const basePrice = baseItem ? baseItem.price : 0;
  const retiroPrice = retiroItem ? retiroItem.price : 0;

  let decorTotal = 0;
  let itemsCount = baseItem ? 1 : 0;
  const activeDecors: ActiveDecorItem[] = [];

  for (const [id, rawCount] of Object.entries(selection.decorations)) {
    const count = Math.max(0, Math.floor(rawCount || 0));
    const item = SERVICES_DATABASE[id];
    if (count > 0 && item) {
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

  if (retiroPrice > 0) {
    itemsCount += 1;
  }

  const subtotal = basePrice + retiroPrice + decorTotal;
  const total = Math.max(0, subtotal);
  const deposit = total > 0 ? Math.min(FIXED_DEPOSIT_MXN, total) : 0;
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

export function generateWhatsAppMessage(
  selection: QuoteSelection,
  clientName: string,
  clientPhone: string,
  slot: BookingSlotSelection | null
): string {
  const summary = calculateQuote(selection);
  const cleanName = clientName.trim() || 'Por confirmar';
  const cleanPhone = clientPhone.trim() || 'Por confirmar';
  const slotDisplay = slot
    ? `${slot.date} a las ${slot.label}`
    : 'A coordinar';

  const decLines = summary.activeDecors.map(
    (d) => `• ${d.name}: ${d.count} (${d.unit}) = $${d.subtotal} MXN`
  );

  let msg = `🖤 *COTIZACIÓN OFICIAL — JS NAILS* 🖤\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `✨ *Clienta:* ${cleanName}\n`;
  msg += `📱 *WhatsApp:* ${cleanPhone}\n`;
  msg += `📅 *Fecha y horario solicitado:* ${slotDisplay}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `💅 *FORMA DE PUNTA (Costo $0 MXN):*\n`;
  msg += `• ${summary.shapeItem ? summary.shapeItem.name : 'Por confirmar'} — Incluida ($0 MXN)\n\n`;
  msg += `💅 *SERVICIO PRINCIPAL:*\n`;
  msg += `• ${summary.baseItem ? summary.baseItem.name : 'Ningún servicio seleccionado'} ($${summary.baseItem ? summary.baseItem.price : 0} MXN)\n`;
  msg += `  ↳ _Incluye manicura combinada rusa/híbrida profesional_\n\n`;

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
  msg += `✨ _Para apartar tu cita oficial, envía esta solicitud a JS Nails (+52 271 104 5293) y solicita los datos de transferencia para tu anticipo de $${summary.deposit} MXN. ¡Será un placer atenderte!_ 🖤💅`;

  return msg;
}

export function buildWhatsAppUrl(
  message: string,
  targetPhone: string = STUDIO_WHATSAPP
): string {
  const digits = targetPhone.replace(/[^0-9]/g, '') || STUDIO_WHATSAPP;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
