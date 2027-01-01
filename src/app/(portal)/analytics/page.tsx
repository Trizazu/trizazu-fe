'use client';

import { useQuery } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { analyticsService } from '@/features/analytics/analytics.service';
import { GroupedTripChart, HorizontalBars, MoneySplitBar, OccupancyBar } from '@/features/analytics/charts';
import { formatDateOnly, formatInr } from '@/features/packages/package-math';
import { categoryLabel } from '@/features/suppliers/supplier-form';
import { categoryLabelMap } from '@/features/suppliers/use-supplier-categories';
import { cn } from '@/core/utils/cn';

function messageFrom(error: unknown, fallback: string) {
  return error instanceof ApiClientError ? error.message : fallback;
}

export default function AnalyticsPage() {
  const { isSuperAdmin, user, can } = useAuth();
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const overviewQuery = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => analyticsService.overview(),
    enabled: !isSuperAdmin && can('manage_analytics', 'read'),
  });

  const overview = overviewQuery.data;
  const trips = overview?.trips ?? [];

  useEffect(() => {
    if (!trips.length) {
      setSelectedId(null);
      return;
    }
    setSelectedId((current) => (current && trips.some((trip) => trip._id === current) ? current : trips[0]._id));
  }, [trips]);

  const tripQuery = useQuery({
    queryKey: ['analytics-trip', selectedId],
    queryFn: () => analyticsService.trip(selectedId!),
    enabled: Boolean(selectedId) && !isSuperAdmin && can('manage_analytics', 'read'),
  });

  const labels = useMemo(
    () => categoryLabelMap(overview?.categories ?? tripQuery.data?.categories),
    [overview?.categories, tripQuery.data?.categories],
  );

  if (isSuperAdmin) return null;

  const selected = tripQuery.data;
  const totals = overview?.totals;

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow={user?.agency?.agencyName ?? 'Workspace'}
          title="Analytics"
          description="See how closed trips performed. Only trips marked complete in Finance appear here."
        />

        {!can('manage_analytics', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to analytics.</p>
        ) : overviewQuery.isLoading ? (
          <div className="h-40 animate-pulse rounded-3xl bg-[var(--bg-subtle)]" />
        ) : overviewQuery.isError ? (
          <p className="text-sm text-[var(--danger)]">{messageFrom(overviewQuery.error, 'Could not load analytics.')}</p>
        ) : !totals || trips.length === 0 ? (
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-14 text-center shadow-[var(--shadow-soft)]">
            <BarChart3 className="mx-auto h-6 w-6 text-[var(--brand-primary)]" />
            <p className="mt-3 text-sm font-medium">No completed trips yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Finish the books in Finance, then mark the trip complete. Analytics opens after that.
            </p>
            {can('manage_finance', 'read') && (
              <Link href="/finance" className="mt-4 inline-flex text-sm font-medium text-[var(--brand-primary)]">
                Go to Finance
              </Link>
            )}
          </div>
        ) : (
          <>
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Trips closed" value={String(totals.trips)} hint={`${totals.travellers} travellers`} />
              <Stat label="Collected" value={formatInr(totals.revenueCollected)} hint="Payments received" />
              <Stat label="Expenses" value={formatInr(totals.actualExpenses)} hint="Supplier payments" />
              <Stat
                label="Net profit"
                value={formatInr(totals.netProfit)}
                hint={totals.profitMargin == null ? 'After tax' : `${totals.profitMargin}% margin after tax`}
                danger={totals.netProfit < 0}
              />
            </section>

            <section className="grid gap-4 xl:grid-cols-2">
              <Card title="How each trip performed" copy="Collected, expenses and net profit after tax.">
                <GroupedTripChart trips={trips} />
              </Card>
              <Card title="Where the money went" copy="Share of collected money across all closed trips.">
                <MoneySplitBar
                  collected={totals.revenueCollected}
                  expenses={overview.moneySplit.expenses}
                  tax={overview.moneySplit.tax}
                  profit={overview.moneySplit.profit}
                />
                <div className="mt-5">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">Expenses by category</p>
                  <HorizontalBars
                    items={overview.expensesByCategory.map((item) => ({
                      label: categoryLabel(item.category, labels),
                      amount: item.amount,
                    }))}
                  />
                </div>
              </Card>
            </section>

            <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">One trip</p>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">Pick a trip to see its own numbers on this page.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {trips.map((trip) => (
                  <button
                    key={trip._id}
                    type="button"
                    onClick={() => setSelectedId(trip._id)}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-sm',
                      selectedId === trip._id
                        ? 'bg-[var(--btn)] text-[var(--bt)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
                    )}
                  >
                    {trip.name}
                  </button>
                ))}
              </div>

              {tripQuery.isLoading || !selected ? (
                <div className="mt-5 h-32 animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
              ) : tripQuery.isError ? (
                <p className="mt-5 text-sm text-[var(--danger)]">{messageFrom(tripQuery.error, 'Could not load this trip.')}</p>
              ) : (
                <div className="mt-5 space-y-5">
                  <div>
                    <p className="tz-eyebrow">{selected.destination}</p>
                    <h2 className="font-display mt-1 text-2xl">{selected.name}</h2>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {formatDateOnly(selected.departureDate)} → {formatDateOnly(selected.returnDate)}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Stat label="Collected" value={formatInr(selected.revenueCollected)} hint="Payments received" />
                    <Stat label="Expenses" value={formatInr(selected.actualExpenses)} hint="What the trip cost" />
                    <Stat label="Tax" value={formatInr(selected.totalTax)} hint="Tax to account for" />
                    <Stat
                      label="Net profit"
                      value={formatInr(selected.netProfit)}
                      hint={selected.profitMargin == null ? 'After tax' : `${selected.profitMargin}% margin`}
                      danger={selected.netProfit < 0}
                    />
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div>
                      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">Seats</p>
                      <OccupancyBar booked={selected.bookedSeats} total={selected.totalSeats} />
                      <p className="mt-3 text-sm text-[var(--text-secondary)]">
                        {selected.bookingsCount} bookings · {formatInr(selected.confirmedRevenue)} confirmed
                        {selected.pendingCollection > 0 ? ` · ${formatInr(selected.pendingCollection)} still pending` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">Money on this trip</p>
                      <MoneySplitBar
                        collected={selected.revenueCollected}
                        expenses={selected.actualExpenses}
                        tax={selected.totalTax}
                        profit={selected.netProfit}
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">Expenses by category</p>
                    <HorizontalBars
                      items={selected.expensesByCategory.map((item) => ({
                        label: categoryLabel(item.category, labels),
                        amount: item.amount,
                      }))}
                    />
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </PageTransition>
  );
}

function Card({ title, copy, children }: { title: string; copy: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">{title}</p>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">{copy}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Stat({
  label,
  value,
  hint,
  danger,
}: {
  label: string;
  value: string;
  hint: string;
  danger?: boolean;
}) {
  return (
    <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">{label}</p>
      <p className={cn('font-display mt-3 text-2xl', danger && 'text-[var(--danger)]')}>{value}</p>
      <p className="mt-2 text-xs text-[var(--text-muted)]">{hint}</p>
    </div>
  );
}
