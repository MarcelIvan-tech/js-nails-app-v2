'use client';

import React, { useEffect, useState } from 'react';

interface GothicFrameProps {
  children: React.ReactNode;
}

function UpperWingPairSVG({ compact }: { compact: boolean }) {
  return (
    <svg
      viewBox="0 0 960 112"
      preserveAspectRatio="xMidYMin meet"
      aria-hidden="true"
      className={`w-full max-w-5xl mx-auto transition-transform duration-300 ease-out pointer-events-none select-none ${
        compact ? 'scale-y-90' : 'scale-y-100'
      }`}
    >
      <defs>
        <linearGradient id="silverOrnament" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.65" />
          <stop offset="30%" stopColor="#e2e8f0" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#c4b5fd" stopOpacity="1" />
          <stop offset="70%" stopColor="#e2e8f0" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="wingMembraneLeft" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#09070f" />
          <stop offset="65%" stopColor="#171126" />
          <stop offset="100%" stopColor="#2e214d" />
        </linearGradient>
        <linearGradient id="wingMembraneRight" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#09070f" />
          <stop offset="65%" stopColor="#171126" />
          <stop offset="100%" stopColor="#2e214d" />
        </linearGradient>
      </defs>

      {/* Left Animated Bat Wing */}
      <g className="wing-group-left">
        <path
          d="M 412 36 C 350 8, 225 6, 48 16 C 95 40, 118 68, 130 96 C 175 68, 225 70, 260 92 C 292 64, 345 64, 386 80 C 398 62, 408 48, 412 36 Z"
          fill="url(#wingMembraneLeft)"
          stroke="url(#silverOrnament)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Wing bone ribs & web accent */}
        <path
          d="M 404 38 C 320 26, 220 34, 130 94 M 392 46 C 330 42, 290 56, 260 90 M 384 54 C 365 56, 355 66, 348 72"
          fill="none"
          stroke="#cbd5e1"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M 48 16 C 32 34, 22 64, 18 106"
          fill="none"
          stroke="url(#silverOrnament)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Right Animated Bat Wing (Mirrored Orientation) */}
      <g className="wing-group-right">
        <path
          d="M 548 36 C 610 8, 735 6, 912 16 C 865 40, 842 68, 830 96 C 785 68, 735 70, 700 92 C 668 64, 615 64, 574 80 C 562 62, 552 48, 548 36 Z"
          fill="url(#wingMembraneRight)"
          stroke="url(#silverOrnament)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M 556 38 C 640 26, 740 34, 830 94 M 568 46 C 630 42, 670 56, 700 90 M 576 54 C 595 56, 605 66, 612 72"
          fill="none"
          stroke="#cbd5e1"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M 912 16 C 928 34, 938 64, 942 106"
          fill="none"
          stroke="url(#silverOrnament)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Center Bat Crest Medallion behind JS Nails */}
      <path
        d="M 402 18 C 430 6, 456 12, 480 4 C 504 12, 530 6, 558 18 L 548 56 C 520 66, 496 72, 480 78 C 464 72, 440 66, 412 56 Z"
        fill="#0d0a17"
        stroke="url(#silverOrnament)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BottomWingPairSVG() {
  return (
    <svg
      viewBox="0 0 960 92"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className="w-full max-w-5xl mx-auto pointer-events-none select-none opacity-90"
    >
      <defs>
        <linearGradient id="silverOrnamentBot" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.6" />
          <stop offset="50%" stopColor="#c4b5fd" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.6" />
        </linearGradient>
      </defs>

      {/* Bottom Left Mirrored Bat Wing */}
      <g className="wing-group-bottom-left">
        <path
          d="M 416 62 C 345 84, 215 86, 48 76 C 95 54, 118 28, 130 6 C 175 30, 225 28, 260 10 C 292 34, 345 34, 388 22 C 400 38, 410 50, 416 62 Z"
          fill="#0b0813"
          stroke="url(#silverOrnamentBot)"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </g>

      {/* Bottom Right Mirrored Bat Wing */}
      <g className="wing-group-bottom-right">
        <path
          d="M 544 62 C 615 84, 745 86, 912 76 C 865 54, 842 28, 830 6 C 785 30, 735 28, 700 10 C 668 34, 615 34, 572 22 C 560 38, 550 50, 544 62 Z"
          fill="#0b0813"
          stroke="url(#silverOrnamentBot)"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </g>

      {/* Center Crest */}
      <path
        d="M 416 64 C 446 74, 466 78, 480 86 C 494 78, 514 74, 544 64 L 534 46 C 510 54, 492 56, 480 60 C 468 56, 450 54, 426 46 Z"
        fill="#0d0a17"
        stroke="url(#silverOrnamentBot)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SideFiligreeRail({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-y-0 ${
        side === 'left' ? 'left-0' : 'right-0 scale-x-[-1]'
      } z-30 w-2.5 sm:w-5 lg:w-8 flex flex-col items-center justify-between py-16 opacity-80`}
    >
      <svg
        viewBox="0 0 36 800"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id={`railGrad-${side}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#e2e8f0" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        {/* Outer thorny border spine */}
        <path
          d="M 8 0 L 8 800 M 14 20 C 26 60, 4 100, 14 140 C 26 180, 4 220, 14 260 C 26 300, 4 340, 14 380 C 26 420, 4 460, 14 500 C 26 540, 4 580, 14 620 C 26 660, 4 700, 14 740 L 14 800"
          fill="none"
          stroke={`url(#railGrad-${side})`}
          strokeWidth="1.8"
        />
        {/* Mid-rail gothic skull / crest medallion */}
        <g transform="translate(4, 380)">
          <path
            d="M 12 2 C 20 2, 24 9, 24 17 C 24 23, 20 26, 18 29 L 18 35 L 6 35 L 6 29 C 4 26, 0 23, 0 17 C 0 9, 4 2, 12 2 Z"
            fill="#0d0a17"
            stroke="#e2e8f0"
            strokeWidth="1.5"
          />
          <circle cx="8" cy="17" r="2.2" fill="#c4b5fd" />
          <circle cx="16" cy="17" r="2.2" fill="#c4b5fd" />
          <path d="M 12 22 L 10.5 26 L 13.5 26 Z" fill="#94a3b8" />
        </g>
      </svg>
    </div>
  );
}

export function GothicFrame({ children }: GothicFrameProps) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setCompact(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* Dark Victorian Damask Background with subtle lilac obsidian veil (no background-attachment: fixed) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-goth-950"
      >
        <div
          className="absolute inset-0 bg-repeat opacity-[0.46]"
          style={{
            backgroundImage: "url('/assets/bg-damask.webp')",
            backgroundSize: '360px auto',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 12%, rgba(167, 139, 250, 0.14) 0%, rgba(9, 7, 15, 0.72) 55%, rgba(9, 7, 15, 0.94) 100%)',
          }}
        />
      </div>

      {/* Left & Right Ornamental Gothic Frame Rails */}
      <SideFiligreeRail side="left" />
      <SideFiligreeRail side="right" />

      {/* Sticky Top Frame with JS Nails Logo Centered Between Animated HD Wings */}
      <header
        className={`sticky top-0 z-40 w-full border-b border-lilac-500/25 bg-goth-950/92 backdrop-blur-md transition-[padding] duration-200 ease-out ${
          compact ? 'py-1.5 sm:py-2' : 'py-2.5 sm:py-3.5'
        }`}
      >
        <div className="relative max-w-5xl mx-auto px-4 sm:px-8 flex flex-col items-center justify-center">
          <div className="relative w-full flex items-center justify-center">
            <UpperWingPairSVG compact={compact} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span
                className={`font-gothic text-metallic-lilac tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] transition-transform duration-200 ${
                  compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl'
                }`}
              >
                JS Nails
              </span>
              {!compact && (
                <span className="hidden sm:inline-block text-[10px] font-luxury tracking-[0.26em] text-slate-300/90 uppercase mt-0.5">
                  Cotizador Digital & Agenda Oficial
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Well inside the Frame */}
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-8 lg:px-10 pt-5 pb-36 lg:pb-24">
        {children}
      </div>

      {/* Bottom Ornamental Animated Bat Wings (Desktop & above Mobile Floating Bar cleanly) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-[66px] lg:bottom-0 z-30 px-2 sm:px-8"
      >
        <BottomWingPairSVG />
      </div>
    </div>
  );
}
