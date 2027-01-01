'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { financeService, type FinanceTripCard, type TaxRateRecord } from '@/features/finance/finance.service';
import { formatDateOnly, formatInr } from '@/features/packages/package-math';

function messageFrom(error: unknown, fallback: string) {
  return error instanceof ApiClientError ? error.message : fallback;
}

export default function FinancePage() {
  const { isSuperAdmin, user, can } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [percent, setPercent] = useState('');
  const [editing, setEditing] = useState<TaxRateRecord | null>(null);
  const [rateError, setRateError] = useState<string | null>(null);
  const [deleteRate, setDeleteRate] = useState<TaxRateRecord | null>(null);
  const [pendingComplete, setPendingComplete] = useState<FinanceTripCard | null>(null);
  const [completeError, setCompleteError] = useState<string | null>(null);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const openTripsQuery = useQuery({
    queryKey: ['finance-open-trips'],
    queryFn: () => financeService.listOpenTrips(),
    enabled: !isSuperAdmin && can('manage_finance', 'read'),
  });

  const tripsQuery = useQuery({
    queryKey: ['finance-trips'],
    queryFn: () => financeService.listTrips(),
    enabled: !isSuperAdmin && can('manage_finance', 'read'),
  });

  const ratesQuery = useQuery({
    queryKey: ['finance-tax-rates'],
    queryFn: () => financeService.listTaxRates(),
    enabled: !isSuperAdmin && can('manage_finance', 'read'),
  });

  const saveRate = useMutation({
    mutationFn: () => {
      const payload = { name: name.trim(), percent: Number(percent) };
      return editing ? financeService.updateTaxRate(editing._id, payload) : financeService.createTaxRate(payload);
    },
    onSuccess: async () => {
      setName('');
      setPercent('');
      setEditing(null);
      setRateError(null);
      await queryClient.invalidateQueries({ queryKey: ['finance-tax-rates'] });
    },
    onError: (error) => setRateError(messageFrom(error, 'Could not save the tax rate.')),
  });

  const deleteRateMutation = useMutation({
    mutationFn: () => financeService.removeTaxRate(deleteRate!._id),
    onSuccess: async () => {
      setDeleteRate(null);
      await queryClient.invalidateQueries({ queryKey: ['finance-tax-rates'] });
    },
  });

  const markComplete = useMutation({
    mutationFn: () => financeService.markComplete(pendingComplete!._id),
    onSuccess: async (trip) => {
      setPendingComplete(null);
      setCompleteError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['finance-open-trips'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-trips'] }),
        queryClient.invalidateQueries({ queryKey: ['packages'] }),
      ]);
      router.push(`/finance/${trip._id}`);
    },
    onError: (error) => setCompleteError(messageFrom(error, 'Could not mark this trip complete.')),
  });

  if (isSuperAdmin) return null;

  const openTrips = openTripsQuery.data ?? [];
  const trips = tripsQuery.data ?? [];
  const rates = ratesQuery.data ?? [];

  const submitRate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setRateError('Enter a tax name');
      return;
    }
    const value = Number(percent);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      setRateError('Enter a percent between 0 and 100');
      return;
    }
    saveRate.mutate();
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow={user?.agency?.agencyName ?? 'Workspace'}
          title="Finance"
          description="Mark a trip complete, close the books, then send it to Analytics. Reopen the books later if something still needs a change."
        />

        {!can('manage_finance', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to finance.</p>
        ) : (
          <>
            <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">Tax rates</p>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Save the taxes you actually use. GST, VAT, a local levy, any name and any percent. Change the percent whenever the rule changes.
              </p>
              {can('manage_finance', rates.length && editing ? 'edit' : 'add') && (
                <form onSubmit={submitRate} className="mt-4 grid gap-3 sm:grid-cols-[1fr_140px_auto]">
                  <Input label="Tax name" value={name} onChange={(event) => setName(event.target.value)} placeholder="GST, VAT, city tax" />
                  <Input label="Percent" type="number" min={0} max={100} step={0.01} value={percent} onChange={(event) => setPercent(event.target.value)} />
                  <div className="flex items-end gap-2">
                    <Button type="submit" loading={saveRate.isPending}>
                      <Plus className="h-4 w-4" /> {editing ? 'Save rate' : 'Add rate'}
                    </Button>
                    {editing && (
                      <Button type="button" variant="secondary" onClick={() => { setEditing(null); setName(''); setPercent(''); }}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              )}
              {rateError && <p className="mt-2 text-sm text-[var(--danger)]">{rateError}</p>}
              {rates.length === 0 ? (
                <p className="mt-4 text-sm text-[var(--text-muted)]">No tax rates yet. Add the first one above.</p>
              ) : (
                <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                  {rates.map((rate) => (
                    <li key={rate._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                      <span className="font-medium">{rate.name} · {rate.percent}%</span>
                      <span className="flex gap-2">
                        {can('manage_finance', 'edit') && (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setEditing(rate);
                              setName(rate.name);
                              setPercent(String(rate.percent));
                              setRateError(null);
                            }}
                          >
                            Edit
                          </Button>
                        )}
                        {can('manage_finance', 'delete') && (
                          <Button type="button" size="sm" variant="danger" onClick={() => setDeleteRate(rate)}>
                            Delete
                          </Button>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {completeError && <p className="text-sm text-[var(--danger)]">{completeError}</p>}

            {openTripsQuery.isLoading || tripsQuery.isLoading ? (
              <div className="h-40 animate-pulse rounded-3xl bg-[var(--bg-subtle)]" />
            ) : openTripsQuery.isError || tripsQuery.isError ? (
              <p className="text-sm text-[var(--danger)]">
                {messageFrom(openTripsQuery.error ?? tripsQuery.error, 'Could not load finance trips.')}
              </p>
            ) : (
              <>
                {openTrips.length > 0 && (
                  <section className="space-y-3">
                    <div>
                      <h2 className="font-display text-xl">Ready to close</h2>
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">
                        Mark a trip complete here after bookings, payments and expenses are done.
                      </p>
                    </div>
                    <div className="grid gap-4 lg:grid-cols-2">
                      {openTrips.map((trip) => (
                        <TripCard
                          key={trip._id}
                          trip={trip}
                          badge="Open"
                          action={
                            can('manage_finance', 'edit') ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  setCompleteError(null);
                                  setPendingComplete(trip);
                                }}
                              >
                                Mark trip complete
                              </Button>
                            ) : null
                          }
                        />
                      ))}
                    </div>
                  </section>
                )}

                {trips.length === 0 && openTrips.length === 0 ? (
                  <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-14 text-center shadow-[var(--shadow-soft)]">
                    <Wallet className="mx-auto h-6 w-6 text-[var(--brand-primary)]" />
                    <p className="mt-3 text-sm font-medium">No trips yet</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Create a package, take bookings and record expenses, then mark the trip complete here.
                    </p>
                    <Link href="/packages" className="mt-4 inline-flex text-sm font-medium text-[var(--brand-primary)]">
                      Go to Packages
                    </Link>
                  </div>
                ) : trips.length > 0 ? (
                  <section className="space-y-3">
                    <div>
                      <h2 className="font-display text-xl">Trip books</h2>
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">
                        Add leftover expenses and taxes, then mark the trip complete to open Analytics.
                      </p>
                    </div>
                    <div className="grid gap-4 lg:grid-cols-2">
                      {trips.map((trip) => (
                        <TripCard
                          key={trip._id}
                          trip={trip}
                          href={`/finance/${trip._id}`}
                          badge={trip.financeStatus === 'SETTLED' ? 'Complete' : 'In finance'}
                          badgeTone={trip.financeStatus === 'SETTLED' ? 'emerald' : 'amber'}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}
              </>
            )}
          </>
        )}

        <ConfirmDialog
          open={Boolean(deleteRate)}
          title="Delete tax rate"
          description={`${deleteRate?.name ?? 'This tax rate'} will be removed from the saved list. Trip books that already used it keep their own percent.`}
          confirmLabel="Delete tax rate"
          loading={deleteRateMutation.isPending}
          onClose={() => setDeleteRate(null)}
          onConfirm={() => deleteRateMutation.mutate()}
        />
        <ConfirmDialog
          open={Boolean(pendingComplete)}
          title="Mark trip complete"
          description={`${pendingComplete?.name ?? 'This trip'} will move to Finance. Package expenses, bookings and payments lock until you return it to Packages.`}
          confirmLabel="Mark trip complete"
          tone="amber"
          loading={markComplete.isPending}
          onClose={() => setPendingComplete(null)}
          onConfirm={() => markComplete.mutate()}
        />
      </div>
    </PageTransition>
  );
}

function TripCard({
  trip,
  href,
  badge,
  badgeTone = 'stone',
  action,
}: {
  trip: FinanceTripCard;
  href?: string;
  badge: string;
  badgeTone?: 'emerald' | 'amber' | 'stone';
  action?: ReactNode;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="tz-eyebrow">{trip.destination}</p>
          <p className="font-display mt-1 text-lg">{trip.name}</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {formatDateOnly(trip.departureDate)} → {formatDateOnly(trip.returnDate)}
          </p>
        </div>
        <Badge tone={badgeTone}>{badge}</Badge>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">Collected</dt>
          <dd className="mt-1">{formatInr(trip.revenueCollected)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">Expenses</dt>
          <dd className="mt-1">{formatInr(trip.actualExpenses)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">Tax</dt>
          <dd className="mt-1">{formatInr(trip.totalTax)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">Net profit</dt>
          <dd className="mt-1 font-medium">{formatInr(trip.netProfit)}</dd>
        </div>
      </dl>
      {action && <div className="mt-4">{action}</div>}
    </>
  );

  const className = 'rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]';
  if (href) {
    return (
      <Link href={href} className={className}>
        {body}
      </Link>
    );
  }
  return <div className={className}>{body}</div>;
}
