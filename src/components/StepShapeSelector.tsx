'use client';

import React from 'react';
import Image from 'next/image';
import { CheckCircle2, Circle } from 'lucide-react';
import { SHAPES_DATABASE } from '@/lib/catalog';
import type { ShapeId } from '@/lib/types';
import { CoffinCard } from './CoffinCard';

interface StepShapeSelectorProps {
  selectedShape: ShapeId | null;
  onSelectShape: (shapeId: ShapeId, e: React.MouseEvent<HTMLElement>) => void;
}

const SHAPE_ORDER: ShapeId[] = ['almendra', 'cuadrada', 'estilete', 'coffin'];

export function StepShapeSelector({
  selectedShape,
  onSelectShape,
}: StepShapeSelectorProps) {
  const activeShapeItem = selectedShape ? SHAPES_DATABASE[selectedShape] : null;

  return (
    <section
      id="section-shape"
      className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-goth-700/70">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-7 h-7 rounded-xl bg-lilac-600/20 text-lilac-300 text-xs font-bold font-mono border border-lilac-500/40">
              01
            </span>
            <h2 className="text-xl sm:text-2xl font-luxury font-bold text-white tracking-wide">
              Forma de Punta{' '}
              <span className="text-xs font-sans font-normal text-emerald-400 tracking-normal ml-1.5">
                ($0 MXN Incluida)
              </span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300/90 mt-1">
            Elige primero la silueta de tus uñas. Las figuras del siguiente paso se adaptarán en tiempo real a tu elección.
          </p>
        </div>

        <span
          data-testid="shape-selected-badge"
          className={`rounded-full px-3 py-1 text-xs font-mono border ${
            activeShapeItem
              ? 'border-lilac-500/50 bg-lilac-950/60 text-lilac-200'
              : 'border-slate-700 bg-goth-900/70 text-slate-400'
          }`}
        >
          {activeShapeItem ? activeShapeItem.name : 'Sin punta elegida'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-2xl mx-auto">
        {SHAPE_ORDER.map((shapeId) => {
          const item = SHAPES_DATABASE[shapeId];
          const isActive = selectedShape === shapeId;

          return (
            <CoffinCard
              key={shapeId}
              active={isActive}
              ariaLabel={`Forma de punta ${item.name}`}
              onClick={(e) => onSelectShape(shapeId, e)}
              className="min-h-[210px] sm:min-h-[225px]"
              innerClassName="px-3 py-4 gap-2"
            >
              <div className="w-full flex justify-center">
                {isActive ? (
                  <CheckCircle2 className="w-5 h-5 text-lilac-300" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-500" />
                )}
              </div>

              <div className="w-16 h-20 rounded-2xl bg-goth-950/80 border border-lilac-500/20 flex items-center justify-center p-1.5 overflow-hidden">
                <Image
                  src={item.imageSrc}
                  alt={item.name}
                  width={64}
                  height={80}
                  className="w-full h-full object-contain"
                />
              </div>

              <div>
                <h3 className="text-xs sm:text-sm font-bold text-white leading-tight">
                  {item.shortName}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                  Incluida ($0)
                </p>
              </div>
            </CoffinCard>
          );
        })}
      </div>
    </section>
  );
}
