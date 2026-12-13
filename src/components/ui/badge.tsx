import React from 'react';
import { cn } from '@/core/utils/cn';

type BadgeTone = 'emerald' | 'amber' | 'stone' | 'danger';

const toneClasses: Record<BadgeTone, string> = {
  emerald: 'bg-[var(--brand-soft)] text-[var(--brand-primary)]',
  amber: 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]',
  stone: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
  danger: 'bg-[var(--danger-soft)] text-[var(--danger)]',
};

export function Badge({
  tone = 'stone',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
