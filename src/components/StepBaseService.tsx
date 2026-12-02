'use client';

import React from 'react';
import {
  CheckCircle2,
  Circle,
  Feather,
  Gem,
  Minus,
  Package,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  EXTENSION_CATEGORY_CONFIGS,
  NATURAL_SERVICE_IDS,
  PRESSON_SERVICE_IDS,
  SERVICES_DATABASE,
  SHAPES_DATABASE,
  getExtensionServiceId,
} from '@/lib/catalog';
import type { ExtensionCategory } from '@/lib/quote-reducer';
import type { BaseCategory, ServiceItem, ShapeId } from '@/lib/types';
import { CoffinCard } from './CoffinCard';

interface StepBaseServiceProps {
  activeTab: BaseCategory;
  selectedBaseId: string | null;
  selectedShape: ShapeId | null;
  categoryLengths: Record<ExtensionCategory, number>;
  catalog?: Record<string, ServiceItem>;
  onSwitchTab: (tab: BaseCategory) => void;
  onToggleBaseService: (
    serviceId: string,
    e: React.MouseEvent<HTMLElement>
  ) => void;
  onAdjustExtensionLength: (
    category: ExtensionCategory,
    delta: number,
    e: React.MouseEvent<HTMLElement>
  ) => void;
}

const TABS: {
  id: BaseCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'natural', label: 'Uña Natural', icon: Sparkles },
  { id: 'softgel', label: 'Soft Gel', icon: Feather },
  { id: 'acrilico', label: 'Acrílico', icon: Gem },
  { id: 'polygel', label: 'Polygel', icon: Wand2 },
  { id: 'presson', label: 'Press On Kits', icon: Package },
];

function getNailPathForShape(shapeId: ShapeId | null): string {
  switch (shapeId) {
    case 'cuadrada':
      return 'M 2 80 L 2 2 L 18 2 L 18 80 Z';
    case 'estilete':
      return 'M 2 80 L 2 28 C 2 16, 6 8, 10 0 C 14 8, 18 16, 18 28 L 18 80 Z';
    case 'coffin':
      return 'M 2 80 L 3 22 L 6 2 L 14 2 L 17 22 L 18 80 Z';
    case 'almendra':
    default:
      return 'M 2 80 L 2 24 C 2 8, 6 0, 10 0 C 14 0, 18 8, 18 24 L 18 80 Z';
  }
}

export function StepBaseService({
  activeTab,
  selectedBaseId,
  selectedShape,
  categoryLengths,
  catalog = SERVICES_DATABASE,
  onSwitchTab,
  onToggleBaseService,
  onAdjustExtensionLength,
}: StepBaseServiceProps) {
  const activeBaseItem = selectedBaseId ? catalog[selectedBaseId] ?? null : null;
  const naturalItems = Object.values(catalog).filter(
    (s) => s.step === 'base_natural' && s.isActive !== false
  );
  const displayNaturalItems =
    naturalItems.length > 0
      ? naturalItems
      : NATURAL_SERVICE_IDS.map((id) => SERVICES_DATABASE[id]);
  const pressonItems = Object.values(catalog).filter(
    (s) => s.step === 'base_presson' && s.isActive !== false
  );
  const displayPressonItems =
    pressonItems.length > 0
      ? pressonItems
      : PRESSON_SERVICE_IDS.map((id) => SERVICES_DATABASE[id]);
  const shapeLabel = selectedShape
    ? SHAPES_DATABASE[selectedShape].shortName
    : 'Almendra';

  const isExtensionTab =
    activeTab === 'softgel' || activeTab === 'acrilico' || activeTab === 'polygel';

  return (
    <section
      id="section-base-service"
      className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-goth-700/70">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-7 h-7 rounded-xl bg-lilac-600/20 text-lilac-300 text-xs font-bold font-mono border border-lilac-500/40">
              02
            </span>
            <h2 className="text-xl sm:text-2xl font-luxury font-bold text-white tracking-wide">
              Servicio Base{' '}
              <span className="text-xs font-sans font-normal text-lilac-300 tracking-normal ml-1.5">
                (Selección Única)
              </span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300/90 mt-1">
            Explora libremente las categorías y toca tu servicio ideal para activarlo o desmarcarlo. Incluye manicura combinada rusa/híbrida.
          </p>
        </div>

        <span
          data-testid="base-selected-badge"
          className={`rounded-full px-3 py-1 text-xs font-mono border ${
            activeBaseItem
              ? 'border-lilac-500/50 bg-lilac-950/60 text-lilac-200'
              : 'border-slate-700 bg-goth-900/70 text-slate-400'
          }`}
        >
          {activeBaseItem
            ? `${activeBaseItem.name} ($${activeBaseItem.price} MXN)`
            : 'Ningún servicio seleccionado'}
        </span>
      </div>

      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label="Categorías de servicio base"
        className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-6"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isCurrent = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => onSwitchTab(tab.id)}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold text-center border transition-[border-color,background-color,color,transform] duration-150 active:scale-95 cursor-pointer flex flex-col items-center gap-1 ${
                isCurrent
                  ? 'border-lilac-400 bg-lilac-600/25 text-white shadow-[0_0_16px_rgba(167,139,250,0.3)]'
                  : 'border-slate-800 bg-goth-850/85 text-slate-300 hover:text-white hover:border-lilac-500/40'
              } ${tab.id === 'presson' ? 'col-span-2 sm:col-span-1' : ''}`}
            >
              <Icon
                className={`w-4 h-4 ${isCurrent ? 'text-lilac-300' : 'text-slate-400'}`}
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Uña Natural Grid */}
      {activeTab === 'natural' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
          {displayNaturalItems.map((item) => {
            const id = item.id;
            const isActive = selectedBaseId === id;
            return (
              <CoffinCard
                key={id}
                active={isActive}
                ariaLabel={`${item.name} $${item.price} MXN`}
                onClick={(e) => onToggleBaseService(id, e)}
                className="min-h-[250px] sm:min-h-[270px]"
              >
                <div className="w-full flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-lilac-950/70 border border-lilac-500/35 flex items-center justify-center mb-2.5">
                    {isActive ? (
                      <CheckCircle2 className="w-4 h-4 text-lilac-300" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-white tracking-wide px-2">
                    {item.name}
                  </h3>
                  <p className="text-[11px] text-slate-300/80 leading-relaxed mt-2 px-2">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 w-full flex flex-col items-center">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-mono">
                    {item.unit}
                  </span>
                  <div className="text-xl font-extrabold text-white font-mono tabular-nums mt-0.5 flex items-baseline gap-1">
                    <span>${item.price}</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      MXN
                    </span>
                  </div>
                </div>
              </CoffinCard>
            );
          })}
        </div>
      )}

      {/* Unified Interactive Extension Length Card (#1 - #8) */}
      {isExtensionTab && (() => {
        const cat = activeTab as ExtensionCategory;
        const cfg = EXTENSION_CATEGORY_CONFIGS[cat];
        const currentLength = categoryLengths[cat] || 1;
        const serviceId = getExtensionServiceId(cat, currentLength);
        const item = catalog[serviceId] ?? SERVICES_DATABASE[serviceId];
        const isActive = selectedBaseId === serviceId;
        const nailScale = 0.36 + (currentLength / 8) * 0.64;
        const pathD = getNailPathForShape(selectedShape);

        return (
          <div className="max-w-[330px] sm:max-w-[360px] mx-auto">
            <CoffinCard
              as="div"
              active={isActive}
              className="min-h-[370px]"
              innerClassName="p-4 sm:p-5"
            >
              <button
                type="button"
                aria-pressed={isActive}
                aria-label={`${item.name} $${item.price} MXN`}
                onClick={(e) => onToggleBaseService(serviceId, e)}
                className="w-full flex flex-col items-center text-center cursor-pointer rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-lilac-400"
              >
                <div className="w-full flex flex-col items-center pb-2.5 border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    {isActive ? (
                      <CheckCircle2 className="w-4 h-4 text-lilac-300" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500" />
                    )}
                    <span className="text-sm font-bold text-white tracking-wide">
                      {cfg.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-1">
                    Punta:{' '}
                    <span className="text-lilac-300 font-semibold uppercase">
                      {shapeLabel}
                    </span>
                  </div>
                </div>

                {/* Dynamic Nail Silhouette SVG (GPU scaleY only) */}
                <div className="my-2 flex flex-col items-center justify-end h-24 w-full overflow-hidden">
                  <svg
                    viewBox="0 0 20 80"
                    preserveAspectRatio="none"
                    className="w-8 h-20 transition-transform duration-200 ease-out"
                    style={{
                      transform: `scaleY(${nailScale.toFixed(3)})`,
                      transformOrigin: 'bottom',
                    }}
                  >
                    <defs>
                      <linearGradient
                        id={`nailGrad-${cat}`}
                        x1="0%"
                        y1="100%"
                        x2="0%"
                        y2="0%"
                      >
                        <stop offset="0%" stopColor="#241442" />
                        <stop offset="50%" stopColor="#7c3aed" />
                        <stop offset="88%" stopColor="#a78bfa" />
                        <stop offset="100%" stopColor="#f5f3ff" />
                      </linearGradient>
                    </defs>
                    <path
                      d={pathD}
                      fill={`url(#nailGrad-${cat})`}
                      stroke="#c4b5fd"
                      strokeWidth="1.3"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* Hero Price */}
                <div className="w-full my-2 py-2.5 px-3 rounded-2xl bg-goth-950/90 border border-lilac-500/40 text-center">
                  <span className="text-[10px] uppercase tracking-widest text-slate-400 font-mono block">
                    Inversión del Set
                  </span>
                  <div className="text-3xl sm:text-4xl font-black font-mono tabular-nums text-metallic-lilac mt-0.5">
                    ${item.price}{' '}
                    <span className="text-xs font-normal text-slate-300">
                      MXN
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {isActive
                      ? 'Servicio activo en tu ticket (toca para desmarcar)'
                      : 'Toca aquí o usa (-)/(+) para seleccionar'}
                  </span>
                </div>
              </button>

              {/* Length Stepper Controls */}
              <div className="w-full pt-2.5 border-t border-slate-800/80 mt-auto">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label={`Disminuir largo de ${cfg.name}`}
                    disabled={currentLength <= 1}
                    onClick={(e) => onAdjustExtensionLength(cat, -1, e)}
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-[transform,background-color] duration-150 active:scale-90 ${
                      currentLength <= 1
                        ? 'opacity-35 cursor-not-allowed bg-goth-900 text-slate-600 border-slate-800'
                        : 'bg-goth-800 hover:bg-lilac-600 text-white border-slate-700 cursor-pointer'
                    }`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <div className="flex-1 text-center select-none">
                    <div className="text-sm font-extrabold font-mono text-white">
                      <span className="text-slate-400 font-normal text-xs mr-1">
                        Largo:
                      </span>
                      <span className="text-lilac-300 text-lg">
                        #{currentLength}
                      </span>
                    </div>
                    <div className="flex items-center justify-center gap-1 mt-1.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((lvl) => (
                        <span
                          key={lvl}
                          className={`h-1.5 w-2 rounded-full transition-colors duration-200 ${
                            lvl === currentLength
                              ? 'bg-lilac-300 scale-110'
                              : lvl < currentLength
                              ? 'bg-lilac-600/80'
                              : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label={`Aumentar largo de ${cfg.name}`}
                    disabled={currentLength >= 8}
                    onClick={(e) => onAdjustExtensionLength(cat, 1, e)}
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-[transform,background-color] duration-150 active:scale-90 ${
                      currentLength >= 8
                        ? 'opacity-35 cursor-not-allowed bg-goth-900 text-slate-600 border-slate-800'
                        : 'bg-lilac-600 hover:bg-lilac-500 text-white border-lilac-400/60 cursor-pointer'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </CoffinCard>
          </div>
        );
      })()}

      {/* Press On Kits Grid */}
      {activeTab === 'presson' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
          {displayPressonItems.map((item) => {
            const id = item.id;
            const isActive = selectedBaseId === id;
            return (
              <CoffinCard
                key={id}
                active={isActive}
                ariaLabel={`${item.name} $${item.price} MXN`}
                onClick={(e) => onToggleBaseService(id, e)}
                className="min-h-[250px] sm:min-h-[270px]"
              >
                <div className="w-full flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-lilac-950/70 border border-lilac-500/35 flex items-center justify-center mb-2.5">
                    {isActive ? (
                      <CheckCircle2 className="w-4 h-4 text-lilac-300" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-white tracking-wide px-2">
                    {item.name}
                  </h3>
                  <p className="text-[11px] text-slate-300/80 leading-relaxed mt-2 px-2">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 w-full flex flex-col items-center">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-mono">
                    {item.unit}
                  </span>
                  <div className="text-xl font-extrabold text-white font-mono tabular-nums mt-0.5 flex items-baseline gap-1">
                    <span>${item.price}</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      MXN
                    </span>
                  </div>
                </div>
              </CoffinCard>
            );
          })}
        </div>
      )}
    </section>
  );
}
