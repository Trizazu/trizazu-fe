'use client';

import { cn } from '@/core/utils/cn';
import type { SeatView } from './bookings.service';

const LEGEND = [
  { key: 'available', label: 'Available', className: 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)]' },
  { key: 'held', label: 'Held', className: 'border border-dashed border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]' },
  { key: 'pending', label: 'Payment Pending', className: 'bg-[var(--accent-amber-soft)]' },
  { key: 'confirmed', label: 'Confirmed', className: 'bg-[var(--brand-soft)]' },
  { key: 'selected', label: 'Selected', className: 'bg-[var(--text-primary)]' },
] as const;

export function SeatMap({
  seats,
  selected,
  onToggle,
  onOccupied,
}: {
  seats: SeatView[];
  selected: number[];
  onToggle: (seatNumber: number) => void;
  onOccupied: (seat: SeatView) => void;
}) {
  const selectedSet = new Set(selected);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {LEGEND.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className={cn('h-3.5 w-3.5 rounded-md', item.className)} />
            {item.label}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
        {seats.map((seat) => {
          const isSelected = selectedSet.has(seat.seatNumber);
          const occupied = seat.state !== 'AVAILABLE';
          return (
            <button
              key={seat.seatNumber}
              type="button"
              title={occupied && seat.customerName ? seat.customerName : undefined}
              aria-pressed={isSelected}
              aria-label={
                occupied
                  ? `Seat ${seat.seatNumber}, ${seat.customerName ?? 'occupied'}`
                  : `Seat ${seat.seatNumber}${isSelected ? ', selected' : ''}`
              }
              onClick={() => {
                if (occupied) {
                  onOccupied(seat);
                  return;
                }
                onToggle(seat.seatNumber);
              }}
              className={cn(
                'flex h-12 items-center justify-center rounded-xl text-sm font-medium transition',
                !occupied && !isSelected &&
                  'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--brand-primary)]',
                seat.state === 'HELD' &&
                  'cursor-default border border-dashed border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]',
                seat.state === 'PAYMENT_PENDING' &&
                  'cursor-default bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]',
                seat.state === 'CONFIRMED' &&
                  'cursor-default bg-[var(--brand-soft)] text-[var(--brand-primary)]',
                isSelected && 'bg-[var(--text-primary)] text-[var(--bg-surface)]',
              )}
            >
              {seat.seatNumber}
            </button>
          );
        })}
      </div>
    </div>
  );
}
