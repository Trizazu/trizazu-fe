'use client';

import { formatInr } from '@/features/packages/package-math';

const SERIES = {
  collected: 'var(--brand-primary)',
  expenses: 'var(--y)',
  profit: 'var(--g)',
  tax: 'var(--r)',
} as const;

export function GroupedTripChart({
  trips,
}: {
  trips: Array<{ name: string; revenueCollected: number; actualExpenses: number; netProfit: number }>;
}) {
  const max = Math.max(
    1,
    ...trips.flatMap((trip) => [trip.revenueCollected, trip.actualExpenses, Math.abs(trip.netProfit)]),
  );

  return (
    <div className="space-y-4">
      <Legend
        items={[
          { label: 'Collected', color: SERIES.collected },
          { label: 'Expenses', color: SERIES.expenses },
          { label: 'Net profit', color: SERIES.profit },
        ]}
      />
      <div className="space-y-4">
        {trips.map((trip) => (
          <div key={trip.name}>
            <p className="mb-2 truncate text-sm font-medium">{trip.name}</p>
            <BarRow label="Collected" value={trip.revenueCollected} max={max} color={SERIES.collected} />
            <BarRow label="Expenses" value={trip.actualExpenses} max={max} color={SERIES.expenses} />
            <BarRow
              label="Net profit"
              value={trip.netProfit}
              max={max}
              color={trip.netProfit < 0 ? SERIES.tax : SERIES.profit}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function HorizontalBars({
  items,
}: {
  items: Array<{ label: string; amount: number }>;
}) {
  const max = Math.max(1, ...items.map((item) => item.amount));
  if (items.length === 0) {
    return <p className="text-sm text-[var(--text-muted)]">No expenses recorded.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <BarRow key={item.label} label={item.label} value={item.amount} max={max} color={SERIES.expenses} />
      ))}
    </div>
  );
}

export function MoneySplitBar({
  collected,
  expenses,
  tax,
  profit,
}: {
  collected: number;
  expenses: number;
  tax: number;
  profit: number;
}) {
  const parts = [
    { label: 'Expenses', value: Math.max(expenses, 0), color: SERIES.expenses },
    { label: 'Tax', value: Math.max(tax, 0), color: SERIES.tax },
    { label: 'Net profit', value: Math.max(profit, 0), color: SERIES.profit },
  ];
  const total = parts.reduce((sum, part) => sum + part.value, 0) || 1;

  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
        {parts.map((part) => (
          <span
            key={part.label}
            title={`${part.label} ${formatInr(part.value)}`}
            style={{ width: `${(part.value / total) * 100}%`, background: part.color }}
          />
        ))}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {parts.map((part) => (
          <div key={part.label} className="text-sm">
            <p className="flex items-center gap-2 text-[var(--text-secondary)]">
              <i className="h-2.5 w-2.5 rounded-full" style={{ background: part.color }} />
              {part.label}
            </p>
            <p className="mt-1 font-medium">{formatInr(part.value)}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {collected > 0 ? `${Math.round((part.value / collected) * 1000) / 10}% of collected` : '—'}
            </p>
          </div>
        ))}
      </div>
      {profit < 0 && (
        <p className="mt-3 text-sm text-[var(--danger)]">This trip closed at a loss of {formatInr(Math.abs(profit))}.</p>
      )}
    </div>
  );
}

export function OccupancyBar({ booked, total }: { booked: number; total: number }) {
  const pct = total > 0 ? Math.min(100, (booked / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-[var(--text-secondary)]">
          <b className="text-[var(--text-primary)]">{booked}</b> of {total} seats filled
        </span>
        <b>{Math.round(pct)}%</b>
      </div>
      <div className="tz-pbar mt-2">
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function BarRow({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const width = Math.min(100, (Math.abs(value) / max) * 100);
  return (
    <div className="mb-1.5 grid grid-cols-[88px_1fr_auto] items-center gap-2 text-xs sm:grid-cols-[110px_1fr_auto]">
      <span className="truncate text-[var(--text-secondary)]">{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
        <span className="block h-full rounded-full" style={{ width: `${width}%`, background: color }} />
      </span>
      <span className="min-w-[72px] text-right font-medium text-[var(--text-primary)]">{formatInr(value)}</span>
    </div>
  );
}

function Legend({ items }: { items: Array<{ label: string; color: string }> }) {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-[var(--text-secondary)]">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}
