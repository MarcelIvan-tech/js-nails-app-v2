'use client';

import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { RETIRO_SERVICE_IDS, SERVICES_DATABASE } from '@/lib/catalog';
import type { ServiceItem } from '@/lib/types';
import { CoffinCard } from './CoffinCard';
import { ServiceIcon } from './ServiceIcon';

interface StepRetiroProps {
  selectedRetiroId: string;
  catalog?: Record<string, ServiceItem>;
  onSelectRetiro: (retiroId: string, e: React.MouseEvent<HTMLElement>) => void;
}

export function StepRetiro({
  selectedRetiroId,
  catalog = SERVICES_DATABASE,
  onSelectRetiro,
}: StepRetiroProps) {
  const retiroItems = Object.values(catalog).filter(
    (s) => s.step === 'retiro' && s.isActive !== false
  );
  const displayItems =
    retiroItems.length > 0
      ? retiroItems
      : RETIRO_SERVICE_IDS.map((id) => SERVICES_DATABASE[id]);

  return (
    <section
      id="section-retiro"
      className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-goth-700/70">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-7 h-7 rounded-xl bg-lilac-600/20 text-lilac-300 text-xs font-bold font-mono border border-lilac-500/40">
              03
            </span>
            <h2 className="text-xl sm:text-2xl font-luxury font-bold text-white tracking-wide">
              Retiro Previo
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300/90 mt-1">
            ¿Traes aplicación previa de gel, acrílico o polygel que necesite retirarse antes de tu set?
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
        {displayItems.map((item) => {
          const id = item.id;
          const isActive = selectedRetiroId === id;
          return (
            <CoffinCard
              key={id}
              active={isActive}
              ariaLabel={`${item.name} $${item.price} MXN`}
              onClick={(e) => onSelectRetiro(id, e)}
              className="min-h-[235px] sm:min-h-[250px]"
            >
              <div className="w-full flex flex-col items-center">
                <div className="flex items-center justify-center gap-2 mb-2.5">
                  {isActive ? (
                    <CheckCircle2 className="w-4 h-4 text-lilac-300" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-500" />
                  )}
                  <span className="w-7 h-7 rounded-xl bg-lilac-950/70 border border-lilac-500/30 flex items-center justify-center text-lilac-300">
                    <ServiceIcon iconKey={item.iconKey} className="w-3.5 h-3.5" />
                  </span>
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-white leading-snug px-2">
                  {item.name}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-2 px-2">
                  {item.desc}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 w-full flex flex-col items-center">
                <span className="text-base sm:text-lg font-extrabold text-white font-mono tabular-nums">
                  {item.price === 0 ? '$0' : `+$${item.price}`}{' '}
                  <span className="text-[10px] text-slate-400 font-normal">
                    MXN
                  </span>
                </span>
              </div>
            </CoffinCard>
          );
        })}
      </div>
    </section>
  );
}
