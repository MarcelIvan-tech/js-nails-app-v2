'use client';

import React from 'react';

interface CoffinCardProps {
  active?: boolean;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  className?: string;
  innerClassName?: string;
  as?: 'button' | 'div';
  ariaLabel?: string;
  children: React.ReactNode;
}

export function CoffinCard({
  active = false,
  onClick,
  className = '',
  innerClassName = '',
  as = 'button',
  ariaLabel,
  children,
}: CoffinCardProps) {
  if (as === 'div') {
    return (
      <div
        data-active={active ? 'true' : 'false'}
        onClick={onClick}
        className={`coffin-card-shell h-full w-full ${className}`}
      >
        <div data-active={active ? 'true' : 'false'} className="coffin-border h-full">
          <div
            className={`coffin-inner h-full flex flex-col items-center text-center justify-between px-4 py-5 ${innerClassName}`}
          >
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={ariaLabel}
      data-active={active ? 'true' : 'false'}
      onClick={onClick}
      className={`coffin-card-shell h-full w-full text-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-lilac-400 ${className}`}
    >
      <div data-active={active ? 'true' : 'false'} className="coffin-border h-full">
        <div
          className={`coffin-inner h-full flex flex-col items-center text-center justify-between px-4 py-5 ${innerClassName}`}
        >
          {children}
        </div>
      </div>
    </button>
  );
}
