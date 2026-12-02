'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface BatParticle {
  id: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  rotStart: number;
  rotEnd: number;
  size: number;
  durationSec: number;
}

export function useBatParticles() {
  const [particles, setParticles] = useState<BatParticle[]>([]);
  const timersRef = useRef<number[]>([]);
  const seqRef = useRef(0);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, []);

  const spawnBats = useCallback((x: number, y: number) => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const burstId = ++seqRef.current;
    const batch: BatParticle[] = Array.from({ length: 4 }, (_, idx) => {
      const spread = -36 + idx * 24 + ((burstId + idx * 7) % 11) - 5;
      const angleRad = ((-90 + spread) * Math.PI) / 180;
      const dist = 70 + ((burstId * 17 + idx * 23) % 55);
      return {
        id: `${burstId}-${idx}`,
        x,
        y,
        tx: Math.round(Math.cos(angleRad) * dist),
        ty: Math.round(Math.sin(angleRad) * dist),
        rotStart: ((idx * 11) % 24) - 12,
        rotEnd: ((burstId + idx * 13) % 40) - 20,
        size: 20 + (idx % 3) * 3,
        durationSec: 0.78 + (idx % 3) * 0.08,
      };
    });

    const ids = new Set(batch.map((p) => p.id));
    setParticles((prev) => [...prev.slice(-12), ...batch]);

    const timer = window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      timersRef.current = timersRef.current.filter((t) => t !== timer);
    }, 1100);
    timersRef.current.push(timer);
  }, []);

  return { particles, spawnBats };
}

export function BatParticles({ particles }: { particles: BatParticle[] }) {
  if (particles.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {particles.map((p) => (
        <div
          key={p.id}
          className="fixed bat-particle-anim pointer-events-none"
          style={
            {
              left: `${p.x}px`,
              top: `${p.y}px`,
              '--tx': `${p.tx}px`,
              '--ty': `${p.ty}px`,
              '--rot-start': `${p.rotStart}deg`,
              '--rot-end': `${p.rotEnd}deg`,
              '--dur': `${p.durationSec}s`,
            } as React.CSSProperties
          }
        >
          <svg
            viewBox="0 0 40 26"
            width={p.size}
            height={Math.round(p.size * 0.65)}
          >
            <path
              d="M 20 9 C 19 6, 17 2, 17 0 C 18 3, 19 5, 20 6 C 21 5, 22 3, 23 0 C 23 2, 21 6, 20 9 C 17 7, 12 3, 4 1 C 6 7, 8 11, 2 14 C 6 16, 10 17, 7 23 C 11 20, 15 18, 17 20 C 18 23, 19 25, 20 26 C 21 25, 22 23, 23 20 C 25 18, 29 20, 33 23 C 30 17, 34 16, 38 14 C 32 11, 34 7, 36 1 C 28 3, 23 7, 20 9 Z"
              fill="#07050c"
              stroke="#c4b5fd"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}
