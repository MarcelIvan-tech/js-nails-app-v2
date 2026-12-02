import { describe, it, expect } from 'vitest';
import { SERVICES_DATABASE, SHAPES_DATABASE, STUDIO_WHATSAPP } from '@/lib/catalog';
import {
  calculateQuote,
  generateWhatsAppMessage,
  buildWhatsAppUrl,
} from '@/lib/pricing';
import { normalizePhone, validateClientForm } from '@/lib/validation';

describe('Catálogo oficial de 54 servicios y 4 formas de punta', () => {
  it('contiene exactamente 54 registros distribuidos por categoría con tarifas oficiales', () => {
    const keys = Object.keys(SERVICES_DATABASE);
    expect(keys).toHaveLength(54);
    expect(keys.filter((k) => k.startsWith('APL-'))).toHaveLength(3);
    expect(keys.filter((k) => k.startsWith('EXT-'))).toHaveLength(27);
    expect(keys.filter((k) => k.startsWith('RET-'))).toHaveLength(3);
    expect(keys.filter((k) => k.startsWith('DEC-'))).toHaveLength(21);

    expect(SERVICES_DATABASE['APL-001'].price).toBe(150);
    expect(SERVICES_DATABASE['APL-002'].price).toBe(200);
    expect(SERVICES_DATABASE['APL-003'].price).toBe(230);
    expect(SERVICES_DATABASE['EXT-001'].price).toBe(200);
    expect(SERVICES_DATABASE['EXT-003'].price).toBe(300);
    expect(SERVICES_DATABASE['EXT-008'].price).toBe(550);
    expect(SERVICES_DATABASE['EXT-009'].price).toBe(280);
    expect(SERVICES_DATABASE['EXT-016'].price).toBe(630);
    expect(SERVICES_DATABASE['EXT-017'].price).toBe(250);
    expect(SERVICES_DATABASE['EXT-024'].price).toBe(600);
    expect(SERVICES_DATABASE['EXT-025'].price).toBe(250);
    expect(SERVICES_DATABASE['EXT-026'].price).toBe(350);
    expect(SERVICES_DATABASE['EXT-027'].price).toBe(450);
    expect(SERVICES_DATABASE['RET-000'].price).toBe(0);
    expect(SERVICES_DATABASE['RET-001'].price).toBe(50);
    expect(SERVICES_DATABASE['RET-002'].price).toBe(100);
    expect(SERVICES_DATABASE['DEC-001'].price).toBe(5);
    expect(SERVICES_DATABASE['DEC-002'].price).toBe(5);
    expect(SERVICES_DATABASE['DEC-008'].price).toBe(25);
    expect(SERVICES_DATABASE['DEC-020'].price).toBe(25);
    expect(SERVICES_DATABASE['DEC-021'].price).toBe(70);
  });

  it('mantiene las 4 formas de punta incluidas a $0 MXN', () => {
    expect(Object.keys(SHAPES_DATABASE)).toEqual([
      'almendra',
      'cuadrada',
      'estilete',
      'coffin',
    ]);
    for (const shape of Object.values(SHAPES_DATABASE)) {
      expect(shape.price).toBe(0);
    }
  });
});

describe('Motor de cálculo financiero (calculateQuote)', () => {
  it('inicia en $0 MXN limpio cuando no hay servicio base ni decoraciones', () => {
    const q = calculateQuote({
      shapeId: null,
      baseId: null,
      retiroId: 'RET-000',
      decorations: {},
    });
    expect(q.subtotal).toBe(0);
    expect(q.total).toBe(0);
    expect(q.deposit).toBe(0);
    expect(q.balance).toBe(0);
    expect(q.itemsCount).toBe(0);
  });

  it('calcula correctamente el caso de verificación ($495 total, $50 anticipo, $445 saldo)', () => {
    const q = calculateQuote({
      shapeId: 'almendra',
      baseId: 'EXT-003',
      retiroId: 'RET-002',
      decorations: {
        'DEC-002': 4,
        'DEC-008': 1,
        'DEC-020': 2,
      },
    });
    expect(q.subtotal).toBe(495);
    expect(q.total).toBe(495);
    expect(q.deposit).toBe(50);
    expect(q.balance).toBe(445);
    expect(q.activeDecors).toHaveLength(3);
  });

  it('nunca produce saldo negativo cuando el total es menor a $50 MXN', () => {
    const q = calculateQuote({
      shapeId: 'almendra',
      baseId: null,
      retiroId: 'RET-000',
      decorations: {
        'DEC-008': 1,
      },
    });
    expect(q.subtotal).toBe(25);
    expect(q.total).toBe(25);
    expect(q.deposit).toBe(25);
    expect(q.balance).toBe(0);
  });
});

describe('Normalización de WhatsApp y validación antispam', () => {
  it('normaliza formatos válidos de 10 dígitos en México', () => {
    expect(normalizePhone('271 104 5293')).toBe('2711045293');
    expect(normalizePhone('+52 271-104-5293')).toBe('2711045293');
    expect(normalizePhone('522711045293')).toBe('2711045293');
  });

  it('rechaza teléfonos de 9 dígitos u 11 dígitos sin prefijo válido', () => {
    const shortRes = validateClientForm({
      baseId: 'APL-001',
      clientName: 'Sofía Núñez',
      clientPhone: '271104529',
      selectedDate: '2026-12-07',
      selectedTime: '10:00',
    });
    expect(shortRes.isValid).toBe(false);
    expect(shortRes.phoneValid).toBe(false);

    const longRes = validateClientForm({
      baseId: 'APL-001',
      clientName: 'Sofía Núñez',
      clientPhone: '27110452930',
      selectedDate: '2026-12-07',
      selectedTime: '10:00',
    });
    expect(longRes.isValid).toBe(false);
    expect(longRes.phoneValid).toBe(false);
  });

  it('acepta nombres con acentos y rechaza nombres vacíos, solo números o solo símbolos', () => {
    const ok = validateClientForm({
      baseId: 'APL-001',
      clientName: 'Sofía Núñez',
      clientPhone: '271 104 5293',
      selectedDate: '2026-12-07',
      selectedTime: '10:00',
    });
    expect(ok.isValid).toBe(true);
    expect(ok.normalizedPhone).toBe('2711045293');

    for (const badName of ['', '   ', '12345', '---']) {
      const bad = validateClientForm({
        baseId: 'APL-001',
        clientName: badName,
        clientPhone: '2711045293',
        selectedDate: '2026-12-07',
        selectedTime: '10:00',
      });
      expect(bad.isValid).toBe(false);
      expect(bad.nameValid).toBe(false);
    }
  });

  it('exige fecha y turno también para Kits Press On (EXT-025..027)', () => {
    const missingSlot = validateClientForm({
      baseId: 'EXT-025',
      clientName: 'Mariana López',
      clientPhone: '2711045293',
      selectedDate: null,
      selectedTime: null,
    });
    expect(missingSlot.isValid).toBe(false);
    expect(missingSlot.slotValid).toBe(false);
  });

  it('genera mensaje WhatsApp sin la palabra Studio y URL codificada correctamente', () => {
    const msg = generateWhatsAppMessage(
      {
        shapeId: 'almendra',
        baseId: 'EXT-003',
        retiroId: 'RET-002',
        decorations: { 'DEC-002': 4, 'DEC-008': 1, 'DEC-020': 2 },
      },
      'Mariana López',
      '2711045293',
      { date: '2026-12-07', time: '10:00', label: '10:00 AM' }
    );
    expect(msg).not.toContain('Studio');
    expect(msg).not.toContain('STUDIO');
    expect(msg).toContain('Mariana López');
    expect(msg).toContain('2711045293');
    expect(msg).toContain('10:00 AM');
    expect(msg).toContain('$495 MXN');
    expect(msg).toContain('$50 MXN');
    expect(msg).toContain('$445 MXN');

    const url = buildWhatsAppUrl(msg);
    expect(url.startsWith(`https://wa.me/${STUDIO_WHATSAPP}?text=`)).toBe(true);
    const parsed = new URL(url);
    expect(parsed.searchParams.get('text')).toBe(msg);
  });
});
