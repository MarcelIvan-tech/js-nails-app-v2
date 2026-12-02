'use client';

import React, { useEffect } from 'react';
import { MessageCircle, Receipt, X } from 'lucide-react';
import type { BookingSlotSelection, QuoteSummary } from '@/lib/types';

interface MobileFloatingBarProps {
  summary: QuoteSummary;
  depositAmount?: number;
  selectedSlot?: BookingSlotSelection | null;
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
  onSendWhatsAppFromDrawer: () => void;
}

export function MobileFloatingBar({
  summary,
  depositAmount = 50,
  selectedSlot = null,
  drawerOpen,
  onOpenDrawer,
  onCloseDrawer,
  onSendWhatsAppFromDrawer,
}: MobileFloatingBarProps) {
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, onCloseDrawer]);

  return (
    <>
      {/* Mobile Bottom Floating Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 py-2.5 bg-goth-900/95 backdrop-blur-md border-t border-lilac-500/30 shadow-2xl">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase font-semibold text-slate-400 font-mono">
              Total Estimado <span className="text-lilac-300">• Ant. fijo ${depositAmount}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span
                data-testid="mobile-bottom-total"
                className="text-xl font-black text-metallic-lilac font-mono tabular-nums"
              >
                ${summary.total} MXN
              </span>
              <span
                data-testid="mobile-bottom-deposit"
                className="text-[11px] text-slate-300 font-mono tabular-nums"
              >
                (Anticipo: ${summary.deposit})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenDrawer}
              className="px-3.5 py-2 rounded-xl bg-lilac-600 hover:bg-lilac-500 text-white font-bold text-xs tracking-wide flex items-center gap-1.5 transition-[background-color,transform] duration-150 active:scale-95 cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Ver Ticket</span>
            </button>

            <button
              type="button"
              aria-label="Enviar por WhatsApp"
              onClick={onSendWhatsAppFromDrawer}
              className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center transition-[background-color,transform] duration-150 active:scale-95 cursor-pointer"
            >
              <MessageCircle className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Ticket Drawer */}
      <div
        data-testid="mobile-drawer"
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) onCloseDrawer();
        }}
        className={`lg:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm transition-opacity duration-200 ${
          drawerOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className={`absolute bottom-0 inset-x-0 max-h-[85vh] overflow-y-auto bg-goth-900 border-t border-lilac-500/35 rounded-t-3xl p-5 shadow-2xl transition-transform duration-200 ease-out ${
            drawerOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-lilac-300" />
              <h3 className="font-gothic text-2xl text-metallic-lilac">
                JS Nails — Ticket
              </h3>
            </div>
            <button
              type="button"
              aria-label="Cerrar resumen"
              onClick={onCloseDrawer}
              className="text-slate-400 hover:text-white p-1.5 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between text-slate-300 pb-2 border-b border-slate-800">
              <span>Fecha y Horario:</span>
              <span className="font-mono font-semibold text-lilac-200">
                {selectedSlot
                  ? `${selectedSlot.date} • ${selectedSlot.label}`
                  : 'Por seleccionar'}
              </span>
            </div>
            <div className="flex justify-between text-slate-300 pb-2 border-b border-slate-800">
              <span>Servicio Base:</span>
              <span className="font-bold text-white">
                {summary.baseItem ? summary.baseItem.name : 'Ninguno'} ($
                {summary.baseItem ? summary.baseItem.price : 0} MXN)
              </span>
            </div>
            <div className="flex justify-between text-slate-300 pb-2 border-b border-slate-800">
              <span>Forma de Punta:</span>
              <span className="font-semibold text-emerald-400">
                {summary.shapeItem ? summary.shapeItem.name : 'Por seleccionar'} ($0 MXN)
              </span>
            </div>
            {summary.retiroItem && summary.retiroItem.price > 0 && (
              <div className="flex justify-between text-slate-300 pb-2 border-b border-slate-800">
                <span>Retiro Previo:</span>
                <span className="font-bold text-amber-300">
                  {summary.retiroItem.name} (+${summary.retiroItem.price} MXN)
                </span>
              </div>
            )}
            {summary.activeDecors.map((d) => (
              <div
                key={d.id}
                className="flex justify-between text-slate-300 text-[11px]"
              >
                <span>
                  • {d.name} ({d.count}x)
                </span>
                <span className="font-mono text-lilac-300">
                  +${d.subtotal} MXN
                </span>
              </div>
            ))}

            <div className="mt-3 p-4 rounded-2xl bg-goth-850 border border-lilac-500/25 space-y-2">
              <div className="flex justify-between text-base font-black text-white">
                <span className="text-lilac-300">TOTAL:</span>
                <span className="font-mono text-xl text-metallic-lilac tabular-nums">
                  ${summary.total} MXN
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-300">
                <span>Anticipo Reglamentario:</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  ${summary.deposit} MXN
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Saldo en cita:</span>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  ${summary.balance} MXN
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onSendWhatsAppFromDrawer}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar cotización a WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={onCloseDrawer}
              className="w-full py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
