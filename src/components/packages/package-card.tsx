import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { DestinationArt } from '@/components/brand/destination-art';
import { Badge } from '@/components/ui/badge';
import { durationLabel, formatDateOnly, formatInr } from '@/features/packages/package-math';

export function PackageCard({
  href,
  name,
  destination,
  days,
  nights,
  departureDate,
  returnDate,
  totalSeats,
  availableSeats,
  bookedSeats,
  price,
  financeStatus,
  onDelete,
}: {
  href: string;
  name: string;
  destination: string;
  days?: number;
  nights?: number;
  departureDate: string;
  returnDate?: string;
  totalSeats: number;
  availableSeats?: number;
  bookedSeats?: number;
  price: number;
  financeStatus?: 'OPEN' | 'IN_FINANCE' | 'SETTLED';
  onDelete?: () => void;
}) {
  const left = availableSeats ?? totalSeats;
  const booked = bookedSeats ?? Math.max(0, totalSeats - left);
  const occupancy = totalSeats > 0 ? Math.min(100, (booked / totalSeats) * 100) : 0;

  return (
    <div className="tz-pcard glass relative block">
      <Link href={href} className="block">
        <DestinationArt destination={destination} height={130} />
        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="tz-eyebrow">{destination}</span>
            <Badge tone={financeStatus === 'SETTLED' ? 'emerald' : financeStatus === 'IN_FINANCE' ? 'amber' : left === 0 ? 'danger' : 'stone'}>
              {financeStatus === 'SETTLED'
                ? 'Complete'
                : financeStatus === 'IN_FINANCE'
                  ? 'In finance'
                  : left === 0
                    ? 'Fully booked'
                    : 'Open'}
            </Badge>
          </div>
          <h3 className="font-display mt-2 text-lg text-[var(--text-primary)]">{name}</h3>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {formatDateOnly(departureDate)}
            {returnDate ? ` → ${formatDateOnly(returnDate)}` : ''}
            {days != null && nights != null ? ` · ${durationLabel(days, nights)}` : ''}
          </p>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-[var(--text-secondary)]">
              <b className="text-[var(--text-primary)]">{left}</b> of {totalSeats} seats left
            </span>
            <b>{formatInr(price)}</b>
          </div>
          <div className="tz-pbar mt-3">
            <i style={{ width: `${occupancy}%` }} />
          </div>
        </div>
      </Link>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="absolute right-3 top-3 inline-flex h-8 items-center gap-1 rounded-full bg-[var(--solid)]/90 px-2.5 text-xs font-medium text-[var(--danger)] shadow-sm"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </button>
      )}
    </div>
  );
}
