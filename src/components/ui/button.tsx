import React from 'react';
import { cn } from '@/core/utils/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'amber';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-[var(--btn)] text-[var(--bt)] shadow-[0_6px_16px_rgba(0,0,0,.18),inset_0_1px_0_rgba(255,255,255,.14)] hover:bg-[var(--btn2)]',
  secondary:
    'bg-[var(--in)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-[inset_0_1px_0_var(--hl)] hover:bg-[var(--bg-subtle)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
  danger:
    'bg-[#C0392B] text-white hover:opacity-90',
  amber:
    'bg-[var(--btn)] text-[var(--bt)] shadow-[0_6px_16px_rgba(0,0,0,.18),inset_0_1px_0_rgba(255,255,255,.14)] hover:bg-[var(--btn2)]',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs rounded-full gap-1.5',
  md: 'h-10 px-4 text-sm rounded-full gap-2',
  lg: 'h-11 px-5 text-sm rounded-full gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
