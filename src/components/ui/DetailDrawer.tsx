"use client";

import React, { useEffect, useRef } from 'react';

interface DetailDrawerProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  /** Changes each time somebody opens a row: the details then come into view. 0: nobody did yet. */
  opened?: number;
}

export function DetailDrawer({ title, subtitle, children, actions, className, opened = 0 }: DetailDrawerProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!opened) return;
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [opened]);

  return (
    <div
      ref={box}
      tabIndex={-1}
      role="region"
      aria-label={[title, subtitle].filter(Boolean).join(" ")}
      className={`rounded-3xl bg-white/90 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-4 scroll-my-4 focus:outline-none ${className || ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
            รายละเอียด
          </p>
          <h3 className="font-display text-2xl text-ink">{title}</h3>
          {subtitle && <p className="text-sm text-ink/70">{subtitle}</p>}
        </div>
        {actions && actions}
      </div>
      {children}
    </div>
  );
}
