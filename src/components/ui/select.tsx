import React from 'react';
import { cn } from '@/core/utils/cn';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, className, children, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            {label}
          </label>
        )}
        <select
          ref={ref}
          className={cn(
            'h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--in)] px-3.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[#A9A7B6] focus:shadow-[0_0_0_3px_rgba(169,167,182,.25)]',
            error && 'border-[var(--danger)]',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
      </div>
    );
  },
);
Select.displayName = 'Select';
