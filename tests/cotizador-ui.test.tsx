import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CotizadorApp } from '@/components/CotizadorApp';

describe('CotizadorApp — Integración completa de 5 pasos y corrección de bugs v1', () => {
  const fixedNowUtc = new Date('2026-12-01T15:00:00.000Z'); // Martes 1 Dic 2026, 09:00 AM CDMX

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('arranca limpio en $0 MXN en Ticket y barra móvil sin preseleccionar Gel semipermanente', () => {
    render(<CotizadorApp nowUtc={fixedNowUtc} />);

    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$0 MXN');
    expect(screen.getByTestId('ticket-deposit')).toHaveTextContent('$0 MXN');
    expect(screen.getByTestId('ticket-balance')).toHaveTextContent('$0 MXN');
    expect(screen.getByTestId('mobile-bottom-total')).toHaveTextContent('$0 MXN');
    expect(screen.getByTestId('mobile-bottom-deposit')).toHaveTextContent('(Anticipo: $0)');
    expect(screen.getByTestId('base-selected-badge')).toHaveTextContent(
      'Ningún servicio seleccionado'
    );
  });

  it('soporta toggle en Uña Natural conservando decoraciones activas y calcula anticipo/saldo correctamente', async () => {
    const user = userEvent.setup();
    render(<CotizadorApp nowUtc={fixedNowUtc} />);

    // Agregar 1 Par de charms chicos ($25)
    const addCharms = screen.getByRole('button', {
      name: /Aumentar Par de charms chicos/i,
    });
    await user.click(addCharms);
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$25 MXN');
    expect(screen.getByTestId('ticket-deposit')).toHaveTextContent('$25 MXN');
    expect(screen.getByTestId('ticket-balance')).toHaveTextContent('$0 MXN');

    // Seleccionar Gel semipermanente ($150) -> Total $175
    const gelBtn = screen.getByRole('button', { name: /Gel semipermanente/i });
    await user.click(gelBtn);
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$175 MXN');
    expect(screen.getByTestId('ticket-deposit')).toHaveTextContent('$50 MXN');
    expect(screen.getByTestId('ticket-balance')).toHaveTextContent('$125 MXN');

    // Toggle: volver a hacer clic en Gel semipermanente deselecciona la base pero conserva charms ($25)
    await user.click(gelBtn);
    expect(screen.getByTestId('base-selected-badge')).toHaveTextContent(
      'Ningún servicio seleccionado'
    );
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$25 MXN');
    expect(screen.getByTestId('ticket-deposit')).toHaveTextContent('$25 MXN');
    expect(screen.getByTestId('ticket-balance')).toHaveTextContent('$0 MXN');
  });

  it('permite explorar pestañas Soft Gel, Acrílico y Polygel sin auto-seleccionar servicio', async () => {
    const user = userEvent.setup();
    render(<CotizadorApp nowUtc={fixedNowUtc} />);

    await user.click(screen.getByRole('tab', { name: /^Soft Gel$/i }));
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$0 MXN');

    await user.click(screen.getByRole('tab', { name: /^Acrílico$/i }));
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$0 MXN');

    await user.click(screen.getByRole('tab', { name: /^Polygel$/i }));
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$0 MXN');

    // Al pulsar (+) en Largo sí selecciona y actualiza precio ($250 -> Largo #2 $300)
    await user.click(
      screen.getByRole('button', { name: /Aumentar largo de Polygel/i })
    );
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$300 MXN');
  });

  it('reinicia todo el estado a $0 MXN incluyendo Ticket, barra móvil, fecha y formulario', async () => {
    const user = userEvent.setup();
    render(<CotizadorApp nowUtc={fixedNowUtc} />);

    await user.click(screen.getByRole('button', { name: /Gel semipermanente/i }));
    await user.click(
      screen.getByRole('button', { name: /Aumentar Par de charms chicos/i })
    );
    await user.type(screen.getByLabelText(/Nombre de la clienta/i), 'Sofía Núñez');

    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$175 MXN');

    await user.click(screen.getByRole('button', { name: /Reiniciar/i }));

    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$0 MXN');
    expect(screen.getByTestId('ticket-deposit')).toHaveTextContent('$0 MXN');
    expect(screen.getByTestId('ticket-balance')).toHaveTextContent('$0 MXN');
    expect(screen.getByTestId('mobile-bottom-total')).toHaveTextContent('$0 MXN');
    expect(screen.getByTestId('mobile-bottom-deposit')).toHaveTextContent('(Anticipo: $0)');
    expect(screen.getByLabelText(/Nombre de la clienta/i)).toHaveValue('');
  });

  it('muestra turno ocupado en rojo (No disponible) y permite seleccionar los turnos libres', async () => {
    const user = userEvent.setup();
    const busy = [
      {
        startIso: '2026-12-07T17:00:00.000Z', // 11:00 AM CDMX (choca con 10:00 AM)
        endIso: '2026-12-07T18:00:00.000Z',
      },
    ];
    render(<CotizadorApp nowUtc={fixedNowUtc} initialBusyIntervals={busy} />);

    // Seleccionar Lunes 7 de Diciembre 2026
    const day7 = screen.getByRole('button', { name: /2026-12-07/i });
    await user.click(day7);

    const slot10 = screen.getByRole('button', { name: /10:00 AM/i });
    const slot13 = screen.getByRole('button', { name: /1:00 PM/i });
    expect(slot10).toBeDisabled();
    expect(slot10).toHaveTextContent(/No disponible/i);
    expect(slot13).toBeEnabled();
  });

  it('cierra el Drawer móvil si se intenta enviar sin datos y permite envío válido de Press On con calendario obligatorio', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(<CotizadorApp nowUtc={fixedNowUtc} />);

    // Abrir Drawer móvil e intentar enviar vacío -> debe cerrar el drawer y NO llamar window.open
    await user.click(screen.getByRole('button', { name: /Ver Ticket/i }));
    const drawer = screen.getByTestId('mobile-drawer');
    expect(drawer).toHaveAttribute('aria-hidden', 'false');

    const drawerSendBtn = within(drawer).getByRole('button', {
      name: /Enviar cotización a WhatsApp/i,
    });
    await user.click(drawerSendBtn);

    expect(drawer).toHaveAttribute('aria-hidden', 'true');
    expect(openSpy).not.toHaveBeenCalled();

    // Elegir Press On Cortas ($250), fecha, turno, nombre y WhatsApp válidos
    await user.click(screen.getByRole('tab', { name: /Press On Kits/i }));
    await user.click(screen.getByRole('button', { name: /Kits de Press On - Cortas/i }));
    await user.click(screen.getByRole('button', { name: /2026-12-07/i }));
    await user.click(screen.getByRole('button', { name: /1:00 PM/i }));
    await user.type(screen.getByLabelText(/Nombre de la clienta/i), 'Sofía Núñez');
    await user.type(screen.getByLabelText(/Tu WhatsApp/i), '271 104 5293');

    await user.click(screen.getByTestId('btn-whatsapp-send'));

    expect(openSpy).toHaveBeenCalledTimes(1);
    const calledUrl = openSpy.mock.calls[0][0] as string;
    expect(calledUrl.startsWith('https://wa.me/522711045293?text=')).toBe(true);
    const decoded = new URL(calledUrl).searchParams.get('text') || '';
    expect(decoded).toContain('Kits de Press On - Cortas');
    expect(decoded).toContain('2026-12-07');
    expect(decoded).toContain('1:00 PM');
    expect(decoded).toContain('$250 MXN');
  });

  it('permite seleccionar y deseleccionar tarjeta de extensión con botón accesible (aria-pressed)', async () => {
    const user = userEvent.setup();
    render(<CotizadorApp nowUtc={fixedNowUtc} />);

    await user.click(screen.getByRole('tab', { name: /^Soft Gel$/i }));

    const extToggleBtn = screen.getByRole('button', {
      name: /Soft Gel con Refuerzo - Largo #1/i,
    });
    expect(extToggleBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(extToggleBtn);
    expect(extToggleBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$200 MXN');

    await user.click(extToggleBtn);
    expect(extToggleBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('ticket-total')).toHaveTextContent('$0 MXN');
  });

  it('mantiene inert en el Mobile Drawer cerrado y lo retira al abrirlo', async () => {
    const user = userEvent.setup();
    render(<CotizadorApp nowUtc={fixedNowUtc} />);

    const drawer = screen.getByTestId('mobile-drawer');
    expect(drawer).toHaveAttribute('aria-hidden', 'true');
    expect(drawer).toHaveAttribute('inert');

    await user.click(screen.getByRole('button', { name: /Ver Ticket/i }));
    expect(drawer).toHaveAttribute('aria-hidden', 'false');
    expect(drawer).not.toHaveAttribute('inert');
  });

  it('mantiene cabecera sticky sin transición de padding que provoque saltos de scroll', () => {
    render(<CotizadorApp nowUtc={fixedNowUtc} />);
    const header = screen.getByRole('banner');
    expect(header.className).not.toContain('transition-[padding]');
  });

  it('bloquea envío si el turno seleccionado dejó de estar disponible al cruzar el límite de 3 horas', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    // 07:00:00 CDMX -> 10:00 AM disponible inicialmente
    const { rerender } = render(
      <CotizadorApp nowUtc={new Date('2026-12-07T13:00:00.000Z')} />
    );

    await user.click(screen.getByRole('button', { name: /Gel semipermanente/i }));
    await user.click(screen.getByRole('button', { name: /2026-12-07/i }));
    await user.click(screen.getByRole('button', { name: /10:00 AM/i }));
    await user.type(screen.getByLabelText(/Nombre de la clienta/i), 'Mariana López');
    await user.type(screen.getByLabelText(/Tu WhatsApp/i), '2711045293');

    // Avanza el reloj a 07:05:00 CDMX -> 10:00 AM ya no cumple las 3h mínimas
    rerender(<CotizadorApp nowUtc={new Date('2026-12-07T13:05:00.000Z')} />);
    await user.click(screen.getByTestId('btn-whatsapp-send'));

    expect(openSpy).not.toHaveBeenCalled();
  });
});
