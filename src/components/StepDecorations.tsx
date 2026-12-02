'use client';

import React from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { DECOR_SERVICE_IDS, SERVICES_DATABASE } from '@/lib/catalog';
import type { DecorFilterCategory, ServiceItem } from '@/lib/types';
import { CoffinCard } from './CoffinCard';
import { ServiceIcon } from './ServiceIcon';

interface StepDecorationsProps {
  decorations: Record<string, number>;
  activeFilter: DecorFilterCategory;
  catalog?: Record<string, ServiceItem>;
  onSetFilter: (filter: DecorFilterCategory) => void;
  onChangeDecorCount: (
    decorId: string,
    delta: number,
    e: React.MouseEvent<HTMLElement>
  ) => void;
  onClearDecorations: () => void;
}

export function StepDecorations({
  decorations,
  activeFilter,
  catalog = SERVICES_DATABASE,
  onSetFilter,
  onChangeDecorCount,
  onClearDecorations,
}: StepDecorationsProps) {
  const allDecorItems = Object.values(catalog).filter(
    (s) => s.step === 'decor' && s.isActive !== false
  );
  const displayPool =
    allDecorItems.length > 0
      ? allDecorItems
      : DECOR_SERVICE_IDS.map((id) => SERVICES_DATABASE[id]);

  const filters: { id: DecorFilterCategory; label: string }[] = [
    { id: 'all', label: `Todos (${displayPool.length})` },
    { id: 'efectos', label: 'Efectos' },
    { id: 'charms', label: 'Charms & Pedrería' },
    { id: 'stickers', label: 'Stickers' },
    { id: 'relieve', label: 'Relieve 3D' },
    { id: 'art', label: 'Hand-Painted' },
  ];

  const visibleItems = displayPool.filter((item) => {
    if (activeFilter === 'all') return true;
    return item.catType === activeFilter;
  });

  const hasAnyDecor = Object.values(decorations).some((c) => c > 0);

  return (
    <section
      id="section-decorations"
      className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4 border-b border-goth-700/70">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-7 h-7 rounded-xl bg-lilac-600/20 text-lilac-300 text-xs font-bold font-mono border border-lilac-500/40">
              04
            </span>
            <h2 className="text-xl sm:text-2xl font-luxury font-bold text-white tracking-wide">
              Decoración, Efectos & Nail Art
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300/90 mt-1">
            Elige tus decoraciones favoritas tocando los botones{' '}
            <strong className="text-lilac-300">(+)</strong> para sumar o{' '}
            <strong className="text-lilac-300">(-)</strong> para quitar uñas o piezas.
          </p>
        </div>

        {hasAnyDecor && (
          <button
            type="button"
            onClick={onClearDecorations}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-goth-850 hover:bg-goth-800 text-xs font-semibold text-lilac-300 border border-lilac-500/30 transition-[background-color,border-color] duration-150 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpiar extras
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {filters.map((f) => {
          const isSelected = activeFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onSetFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-[background-color,border-color,color,transform] duration-150 active:scale-95 cursor-pointer ${
                isSelected
                  ? 'bg-lilac-600 text-white border-lilac-400 shadow-[0_0_14px_rgba(167,139,250,0.35)]'
                  : 'bg-goth-850 text-slate-300 border-slate-700 hover:text-white hover:border-lilac-500/40'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* 21 Coffin Cards Grid (full titles up to 3 lines, no ellipsis clipping) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {visibleItems.map((item) => {
          const id = item.id;
          const count = decorations[id] || 0;
          const subtotal = count * item.price;
          const isActive = count > 0;

          return (
            <CoffinCard
              key={id}
              as="div"
              active={isActive}
              className="min-h-[290px] sm:min-h-[305px]"
              innerClassName="px-4 py-4 sm:p-4 gap-1.5 justify-center"
            >
              <span className="w-10 h-10 rounded-2xl bg-lilac-950/85 border border-lilac-500/40 flex items-center justify-center text-lilac-300 flex-shrink-0">
                <ServiceIcon iconKey={item.iconKey} className="w-4 h-4" />
              </span>

              <div className="w-full px-1 min-h-[48px] flex items-center justify-center">
                <h3 className="text-xs sm:text-[13px] font-bold text-white leading-snug text-center break-words">
                  {item.name}
                </h3>
              </div>

              <div className="flex flex-col items-center">
                <span className="text-sm sm:text-base font-extrabold text-lilac-300 font-mono tabular-nums leading-tight">
                  ${item.price}{' '}
                  <span className="text-[10px] text-slate-400 font-normal">
                    MXN
                  </span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {item.unit}
                </span>
              </div>

              <div className="w-full flex flex-col items-center pt-2 border-t border-slate-800/80 mt-auto">
                <div className="flex items-center justify-center gap-1.5 bg-goth-900 border border-slate-800 rounded-xl p-1">
                  <button
                    type="button"
                    aria-label={`Disminuir ${item.name}`}
                    disabled={count <= 0}
                    onClick={(e) => onChangeDecorCount(id, -1, e)}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center border transition-[background-color,transform] duration-150 active:scale-90 ${
                      count <= 0
                        ? 'opacity-35 cursor-not-allowed bg-goth-900 text-slate-600 border-slate-800'
                        : 'bg-goth-800 hover:bg-lilac-600 text-slate-100 border-slate-700 cursor-pointer'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <span className="w-6 sm:w-7 text-center text-sm font-black font-mono tabular-nums text-white">
                    {count}
                  </span>

                  <button
                    type="button"
                    aria-label={`Aumentar ${item.name}`}
                    onClick={(e) => onChangeDecorCount(id, 1, e)}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-goth-800 hover:bg-lilac-600 text-slate-100 border border-slate-700 flex items-center justify-center transition-[background-color,transform] duration-150 active:scale-90 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span
                  className={`mt-1 text-xs sm:text-sm font-mono tabular-nums font-bold ${
                    isActive ? 'text-lilac-300' : 'text-slate-500'
                  }`}
                >
                  ${subtotal} MXN
                </span>
              </div>
            </CoffinCard>
          );
        })}
      </div>
    </section>
  );
}
