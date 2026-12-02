import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { DEFAULT_STUDIO_SETTINGS, DEFAULT_GALLERY_PHOTOS } from '@/lib/studio-data';
import { SERVICES_DATABASE } from '@/lib/catalog';
import type { AppointmentRecord } from '@/lib/types';

describe('Admin Login & 4-Module Dashboard UI', () => {
  const sampleAppointments: AppointmentRecord[] = [
    {
      id: 'appt-1',
      folio: 'JSN-001',
      client_name: 'Mariana López',
      client_phone: '2711045293',
      appointment_date: '2026-12-07',
      time_slot: '10:00',
      duration_minutes: 150,
      status: 'pending_deposit',
      breakdown_json: {
        shapeName: 'Almendra (Almond)',
        baseName: 'Soft Gel con Refuerzo - Largo #3',
        retiroName: null,
        decors: [],
      },
      subtotal: 300,
      deposit_amount: 50,
      total: 300,
      balance: 250,
      google_event_id: null,
      notes: '',
      created_at: '2026-12-01T15:00:00.000Z',
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('AdminLoginForm renders email + password without public registration and displays server error on 403', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        error: 'Acceso denegado: este correo no tiene permisos de administrador.',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminLoginForm supabaseReady={true} />);

    expect(screen.queryByText(/registrarse/i)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/Correo electrónico/i), 'curiosa@gmail.com');
    await user.type(screen.getByLabelText(/Contraseña/i), 'password123');
    await user.click(screen.getByRole('button', { name: /Entrar al Panel/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(/Acceso denegado/i)
    );

    vi.unstubAllGlobals();
  });

  it('AdminDashboard renders all 4 modules and triggers Confirmar anticipo, WhatsApp link, Service edit, and Schedule save', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        appointment: { ...sampleAppointments[0], status: 'confirmed' },
        service: { ...SERVICES_DATABASE['APL-001'], price: 180 },
        settings: DEFAULT_STUDIO_SETTINGS,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <AdminDashboard
        adminEmail="novia@jsnails.com"
        initialAppointments={sampleAppointments}
        initialServices={Object.values(SERVICES_DATABASE)}
        initialSettings={DEFAULT_STUDIO_SETTINGS}
        initialBlockedDates={[]}
        initialGalleryPhotos={DEFAULT_GALLERY_PHOTOS}
      />
    );

    // Module 1: Appointments
    expect(screen.getByText(/#JSN-001/i)).toBeInTheDocument();
    expect(screen.getByText(/Mariana López/i)).toBeInTheDocument();

    const waLink = screen.getByRole('link', { name: /Confirmar por WhatsApp/i });
    expect(waLink.getAttribute('href')).toContain('https://wa.me/522711045293');

    await user.click(screen.getByRole('button', { name: /Confirmar anticipo/i }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/admin/appointments/appt-1',
        expect.objectContaining({ method: 'PATCH' })
      )
    );

    // Module 2: Catalog
    await user.click(screen.getByRole('tab', { name: /Catálogo y Precios/i }));
    const priceInput = screen.getByLabelText(/Precio de Gel semipermanente/i);
    await user.clear(priceInput);
    await user.type(priceInput, '180');
    await user.click(screen.getByRole('button', { name: /Guardar Gel semipermanente/i }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/admin/services/APL-001',
        expect.objectContaining({ method: 'PATCH' })
      )
    );

    // Module 3: Schedule
    await user.click(screen.getByRole('tab', { name: /Horarios y Días/i }));
    const satSwitch = screen.getByRole('button', { name: /Sáb/i });
    await user.click(satSwitch);
    await user.click(screen.getByRole('button', { name: /Guardar Horarios/i }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/admin/schedule',
        expect.objectContaining({ method: 'PUT' })
      )
    );

    // Module 4: Gallery & Config
    await user.click(screen.getByRole('tab', { name: /Galería y Config/i }));
    expect(screen.getByText(/Subir Foto al Portafolio/i)).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
