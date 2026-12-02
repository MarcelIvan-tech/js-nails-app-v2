import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CotizadorApp } from '@/components/CotizadorApp';
import {
  CalendarMonthlyPngTemplate,
  CalendarWeeklyPngTemplate,
} from '@/components/AdminPngExporter';
import { computeMonthAvailability, DEFAULT_SCHEDULE_CONFIG } from '@/lib/availability';
import { getWeekDaysWindow } from '@/lib/png-export';

describe('Admin Session UI, Admin-only HD PNG Exports & Booking Persistence', () => {
  const fixedNowUtc = new Date('2026-12-01T15:00:00.000Z');

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('hides Admin bar and BOTH HD PNG download buttons from normal public visitors and shows Iniciar sesión link', () => {
    render(<CotizadorApp nowUtc={fixedNowUtc} initialIsAdmin={false} />);

    expect(screen.queryByText(/Modo Admin activo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Ir al Panel/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Descargar Ticket \(PNG HD\)/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Descargar Calendario \(PNG HD\)/i })
    ).not.toBeInTheDocument();

    const loginLink = screen.getByRole('link', { name: /Iniciar sesión/i });
    expect(loginLink).toHaveAttribute('href', '/admin/login');
  });

  it('shows Admin bar (Modo Admin activo, Ir al Panel, Salir) and BOTH Weekly/Monthly PNG export buttons when initialIsAdmin=true', async () => {
    const user = userEvent.setup();
    render(
      <CotizadorApp
        nowUtc={fixedNowUtc}
        initialIsAdmin={true}
        adminEmail="novia@jsnails.com"
      />
    );

    expect(screen.getByText(/Modo Admin activo/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ir al Panel/i })).toHaveAttribute(
      'href',
      '/admin'
    );
    expect(screen.getByRole('button', { name: /^Salir$/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Descargar Ticket \(PNG HD\)/i })
    ).toBeInTheDocument();

    const calBtn = screen.getByRole('button', {
      name: /Descargar Calendario \(PNG HD\)/i,
    });
    expect(calBtn).toBeInTheDocument();

    const weeklyBtn = screen.getByRole('button', { name: /Vista Semanal/i });
    const monthlyBtn = screen.getByRole('button', { name: /Vista Mensual/i });
    expect(weeklyBtn).toBeInTheDocument();
    expect(monthlyBtn).toBeInTheDocument();
    await user.click(monthlyBtn);
    expect(monthlyBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('Calendar PNG templates (Weekly & Monthly) render Disponible / No disponible / Descanso with 0 client PII', () => {
    const busy = [
      {
        startIso: '2026-12-07T16:00:00.000Z', // 10:00 AM CDMX
        endIso: '2026-12-07T18:30:00.000Z',
      },
    ];
    const weekDays = getWeekDaysWindow(
      '2026-12-07',
      DEFAULT_SCHEDULE_CONFIG,
      busy,
      [],
      fixedNowUtc
    );
    expect(weekDays).toHaveLength(7);

    const monthDays = computeMonthAvailability(
      2026,
      11,
      DEFAULT_SCHEDULE_CONFIG,
      busy,
      [],
      fixedNowUtc
    );

    const { container: weeklyContainer } = render(
      <CalendarWeeklyPngTemplate
        weekDays={weekDays}
        slotDurationMinutes={150}
      />
    );
    expect(weeklyContainer.textContent).toContain('JS Nails');
    expect(weeklyContainer.textContent).toContain('10:00 AM');
    expect(weeklyContainer.textContent).toContain('No disponible');
    expect(weeklyContainer.textContent).toContain('Disponible');
    expect(weeklyContainer.textContent).not.toMatch(/studio/i);

    const { container: monthlyContainer } = render(
      <CalendarMonthlyPngTemplate
        monthTitle="Diciembre 2026"
        monthDays={monthDays}
        slotDurationMinutes={150}
      />
    );
    expect(monthlyContainer.textContent).toContain('Diciembre 2026');
    expect(monthlyContainer.textContent).toContain('Descanso');
    expect(monthlyContainer.textContent).not.toMatch(/studio/i);
  });

  it('when persistAppointments=true, POSTs to /api/appointments, appends folio #JSN-042 to WhatsApp, and blocks on 409 conflict', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          mode: 'persisted',
          appointment: { id: 'a-42', folio: 'JSN-042' },
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({ error: 'Ese horario ya fue ocupado.' }),
      });

    vi.stubGlobal('fetch', fetchMock);

    render(<CotizadorApp nowUtc={fixedNowUtc} persistAppointments={true} />);

    await user.click(screen.getByRole('button', { name: /Gel semipermanente/i }));
    await user.click(screen.getByRole('button', { name: /2026-12-07/i }));
    await user.click(screen.getByRole('button', { name: /1:00 PM/i }));
    await user.type(screen.getByLabelText(/Nombre de la clienta/i), 'Sofía Núñez');
    await user.type(screen.getByLabelText(/Tu WhatsApp/i), '2711045293');

    await user.click(screen.getByTestId('btn-whatsapp-send'));

    await waitFor(() => expect(openSpy).toHaveBeenCalledTimes(1));
    const url = openSpy.mock.calls[0][0] as string;
    const text = new URL(url).searchParams.get('text') || '';
    expect(text).toContain('#JSN-042');

    // Renders inline fallback button so blocked popups never leave the user stuck
    const fallbackLink = screen.getByRole('link', {
      name: /Abrir WhatsApp ahora/i,
    });
    expect(fallbackLink).toHaveAttribute('href', url);

    // Second submission receives 409 conflict -> should NOT open WhatsApp again and shows inline error
    await user.click(screen.getByTestId('btn-whatsapp-send'));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('booking-feedback-error')).toHaveTextContent(
      /Ese horario ya fue ocupado/i
    );

    vi.unstubAllGlobals();
  });
});
