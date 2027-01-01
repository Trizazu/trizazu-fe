'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { Can } from '@/core/auth/can.component';
import { cn } from '@/core/utils/cn';
import { ExpenseForm, type ExpenseFormErrors, type ExpenseFormValues } from '@/features/packages/expense-form';
import {
  durationLabel,
  formatDateOnly,
  formatInr,
  packageFigures,
  todayDateInput,
  validateExpensePayment,
} from '@/features/packages/package-math';
import { PaymentPathEditor } from '@/features/packages/payment-path-editor';
import { ExpenseRecord, packagesService } from '@/features/packages/packages.service';
import { categoryLabel, trimSupplierIdentity, validateSupplierIdentity } from '@/features/suppliers/supplier-form';
import { categoryLabelMap, useSupplierCategories } from '@/features/suppliers/use-supplier-categories';

type TabId = 'details' | 'expenses' | 'payment-path';

function emptyExpenseForm(destination: string): ExpenseFormValues {
  return {
    name: '',
    category: '',
    destination,
    mobile: '',
    amount: '',
    date: todayDateInput(),
    bill: null,
  };
}

export default function PackageDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { isSuperAdmin, can } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabId>('details');
  const [form, setForm] = useState<ExpenseFormValues>(emptyExpenseForm(''));
  const [expenseErrors, setExpenseErrors] = useState<ExpenseFormErrors>({});
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ExpenseRecord | null>(null);
  const [pendingPackageDelete, setPendingPackageDelete] = useState(false);
  const [packageDeleteError, setPackageDeleteError] = useState<string | null>(null);
  const [billInputKey, setBillInputKey] = useState(0);
  const [pendingComplete, setPendingComplete] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const categoriesQuery = useSupplierCategories();
  const labels = categoryLabelMap(categoriesQuery.data);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const packageQuery = useQuery({
    queryKey: ['package', id],
    queryFn: () => packagesService.get(id),
    enabled: Boolean(id) && !isSuperAdmin && can('manage_packages', 'read'),
  });

  const expensesQuery = useQuery({
    queryKey: ['package-expenses', id],
    queryFn: () => packagesService.listExpenses(id),
    enabled: Boolean(id) && !isSuperAdmin && can('manage_packages', 'read') && Boolean(packageQuery.data),
  });

  const profitabilityQuery = useQuery({
    queryKey: ['package-profitability', id],
    queryFn: () => packagesService.profitability(id),
    enabled: Boolean(id) && !isSuperAdmin && can('manage_packages', 'read') && Boolean(packageQuery.data),
  });

  const trip = packageQuery.data;

  useEffect(() => {
    if (!trip) return;
    setForm((current) => (current.destination ? current : { ...current, destination: trip.destination }));
  }, [trip]);

  const addMutation = useMutation({
    mutationFn: () =>
      packagesService.addExpense(id, {
        supplierName: form.name.trim(),
        category: form.category,
        destination: form.destination.trim(),
        mobile: form.mobile.trim(),
        amount: Number(form.amount),
        date: form.date,
        bill: form.bill,
      }),
    onSuccess: async (created) => {
      queryClient.setQueryData<ExpenseRecord[]>(['package-expenses', id], (current) => {
        const next = [created, ...(current ?? []).filter((item) => item._id !== created._id)];
        return next.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
      });
      setForm(emptyExpenseForm(trip?.destination ?? ''));
      setExpenseErrors({});
      setExpenseError(null);
      setBillInputKey((current) => current + 1);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
        queryClient.invalidateQueries({ queryKey: ['supplier'] }),
        queryClient.invalidateQueries({ queryKey: ['package-profitability', id] }),
      ]);
    },
    onError: (err) => {
      setExpenseError(err instanceof ApiClientError ? err.message : 'Could not add the expense.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => packagesService.removeExpense(id, pendingDelete!._id),
    onSuccess: async () => {
      const removedId = pendingDelete?._id;
      queryClient.setQueryData<ExpenseRecord[]>(['package-expenses', id], (current) =>
        (current ?? []).filter((item) => item._id !== removedId),
      );
      setPendingDelete(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
        queryClient.invalidateQueries({ queryKey: ['supplier'] }),
        queryClient.invalidateQueries({ queryKey: ['package-profitability', id] }),
      ]);
    },
  });

  const completeMutation = useMutation({
    mutationFn: () => packagesService.markComplete(id),
    onSuccess: async () => {
      setPendingComplete(false);
      setCompleteError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['package', id] }),
        queryClient.invalidateQueries({ queryKey: ['packages'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-trips'] }),
      ]);
    },
    onError: (err) => {
      setCompleteError(err instanceof ApiClientError ? err.message : 'Could not move this trip to Finance.');
    },
  });

  const deletePackageMutation = useMutation({
    mutationFn: () => packagesService.remove(id),
    onSuccess: async () => {
      setPendingPackageDelete(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['packages'] }),
        queryClient.invalidateQueries({ queryKey: ['bookings-overview'] }),
      ]);
      router.push('/packages');
    },
    onError: (err) => {
      setPackageDeleteError(err instanceof ApiClientError ? err.message : 'Could not delete the package.');
    },
  });

  const expenses = expensesQuery.data ?? [];
  const detailFigures = useMemo(() => (trip ? packageFigures(trip, []) : null), [trip]);
  const expenseFigures = useMemo(
    () => (trip && expensesQuery.isSuccess ? packageFigures(trip, expenses) : null),
    [trip, expenses, expensesQuery.isSuccess],
  );
  const confirmedRevenue = profitabilityQuery.data?.confirmedRevenue;
  const expectedRevenue =
    profitabilityQuery.data?.maximumPotentialRevenue ??
    (trip ? trip.sellingPricePerSeat * trip.totalSeats : 0);
  const currentProfit =
    confirmedRevenue == null || !expenseFigures
      ? null
      : confirmedRevenue - expenseFigures.totalActualExpenses;
  const currentMargin =
    confirmedRevenue && confirmedRevenue > 0 && currentProfit != null
      ? Math.round((currentProfit / confirmedRevenue) * 10000) / 100
      : null;
  const locked = trip?.financeStatus === 'IN_FINANCE' || trip?.financeStatus === 'SETTLED';

  if (isSuperAdmin) return null;

  const updateForm = (key: keyof Omit<ExpenseFormValues, 'bill'>, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setExpenseErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submitExpense = (event: React.FormEvent) => {
    event.preventDefault();
    const identity = trimSupplierIdentity(form);
    const nextErrors = {
      ...validateSupplierIdentity(identity),
      ...validateExpensePayment({ amount: form.amount, date: form.date, bill: form.bill }),
    };
    setExpenseErrors(nextErrors);
    setExpenseError(null);
    if (Object.keys(nextErrors).length > 0) return;
    addMutation.mutate();
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <Link
          href="/packages"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" /> Packages
        </Link>

        {!can('manage_packages', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to packages.</p>
        ) : packageQuery.isLoading ? (
          <p className="text-sm text-[var(--text-secondary)]">Loading package...</p>
        ) : packageQuery.isError || !trip || !detailFigures ? (
          <p className="text-sm text-[var(--danger)]">
            {packageQuery.error instanceof ApiClientError
              ? packageQuery.error.message
              : 'Package not found.'}
          </p>
        ) : (
          <>
            <PageHeader
              eyebrow={trip.destination}
              title={trip.name}
              description={`${durationLabel(trip.days, trip.nights)} · ${formatDateOnly(trip.departureDate)} – ${formatDateOnly(trip.returnDate)}`}
              actions={
                <>
                  {!locked && (
                    <Can module="manage_packages" action="edit">
                      <Button
                        type="button"
                        onClick={() => {
                          setCompleteError(null);
                          setPendingComplete(true);
                        }}
                      >
                        Mark trip complete
                      </Button>
                    </Can>
                  )}
                  {locked && can('manage_finance', 'read') && (
                    <Link href={`/finance/${id}`}>
                      <Button type="button" variant="secondary">Open in Finance</Button>
                    </Link>
                  )}
                  {trip.financeStatus === 'SETTLED' && can('manage_analytics', 'read') && (
                    <Link href="/analytics">
                      <Button type="button" variant="secondary">Open analytics</Button>
                    </Link>
                  )}
                  {!locked && (
                    <Can module="manage_packages" action="delete">
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => {
                          setPackageDeleteError(null);
                          setPendingPackageDelete(true);
                        }}
                      >
                        Delete package
                      </Button>
                    </Can>
                  )}
                </>
              }
            />
            {packageDeleteError && (
              <p className="text-sm text-[var(--danger)]">{packageDeleteError}</p>
            )}
            {completeError && <p className="text-sm text-[var(--danger)]">{completeError}</p>}
            {locked && (
              <div className="rounded-2xl bg-[var(--accent-amber-soft)] px-4 py-3 text-sm text-[var(--accent-amber)]">
                {trip.financeStatus === 'SETTLED'
                  ? 'This trip is complete. Package expenses, bookings and payments stay locked until Finance reopens the books.'
                  : 'This trip is in Finance. Package expenses, bookings and payments are locked. Reopen it from Finance if you need to change them.'}
              </div>
            )}

            <section className="grid gap-3 sm:grid-cols-3">
              <Figure
                label="Confirmed revenue"
                value={
                  profitabilityQuery.data
                    ? formatInr(profitabilityQuery.data.confirmedRevenue ?? 0)
                    : '—'
                }
                hint="Total amount of confirmed bookings"
              />
              <Figure
                label="Collected revenue"
                value={
                  profitabilityQuery.data
                    ? formatInr(profitabilityQuery.data.actualCollectedRevenue)
                    : '—'
                }
                hint="Payments received so far"
              />
              <Figure
                label="Actual profit"
                value={
                  profitabilityQuery.data ? formatInr(profitabilityQuery.data.actualProfit) : '—'
                }
                hint="Collected revenue − actual expenses"
              />
            </section>

            <div className="flex gap-6 border-b border-[var(--border-subtle)]">
              {(
                [
                  ['details', 'Basic Details'],
                  ['expenses', 'Expenses'],
                  ['payment-path', 'Payment Path'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={cn(
                    '-mb-px border-b-2 px-1 pb-3 text-sm font-medium',
                    tab === key
                      ? 'border-[var(--brand-primary)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'payment-path' ? (
              <PaymentPathEditor packageId={id} packageName={trip.name} locked={Boolean(locked)} />
            ) : tab === 'details' ? (
              <div className="space-y-5">
                <section className="grid gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:grid-cols-2 sm:p-6">
                  <Detail label="Package name" value={trip.name} />
                  <Detail label="Destination" value={trip.destination} />
                  <Detail label="Number of days" value={String(trip.days)} />
                  <Detail label="Number of nights" value={String(trip.nights)} />
                  <Detail label="Departure date" value={formatDateOnly(trip.departureDate)} />
                  <Detail label="Return date" value={formatDateOnly(trip.returnDate)} />
                  <Detail label="Total number of seats" value={String(trip.totalSeats)} />
                  <Detail label="Expected total trip cost" value={formatInr(trip.expectedTotalCost)} />
                  <Detail label="Selling price per seat" value={formatInr(trip.sellingPricePerSeat)} />
                  <Detail
                    label="Minimum selling price per seat"
                    value={formatInr(trip.minimumSellingPricePerSeat || trip.sellingPricePerSeat)}
                  />
                </section>

                <section className="grid gap-3 sm:grid-cols-3">
                  <Figure
                    label="Expected cost per seat"
                    value={formatInr(detailFigures.expectedCostPerSeat)}
                    hint="Expected total trip cost ÷ total seats"
                  />
                  <Figure
                    label="Maximum potential revenue"
                    value={formatInr(profitabilityQuery.data?.maximumPotentialRevenue ?? detailFigures.potentialTotalRevenue)}
                    hint="Best booking combination at the configured prices"
                  />
                  <Figure
                    label="Expected profit"
                    value={formatInr(profitabilityQuery.data?.expectedProfit ?? detailFigures.expectedProfit)}
                    hint="Maximum potential revenue − expected total trip cost"
                  />
                  <Figure
                    label="Expected profit margin"
                    value={
                      profitabilityQuery.data
                        ? `${profitabilityQuery.data.expectedProfitMargin}%`
                        : '—'
                    }
                    hint="Expected profit ÷ maximum potential revenue"
                  />
                  <Figure
                    label="Break-even seats"
                    value={profitabilityQuery.data ? String(profitabilityQuery.data.breakEvenSeats) : '—'}
                    hint="Seats needed to recover expected expenses at the base price"
                  />
                  <Figure
                    label="Best revenue scenario"
                    value={profitabilityQuery.data?.bestRevenueScenario.label ?? '—'}
                    hint={
                      profitabilityQuery.data
                        ? formatInr(profitabilityQuery.data.bestRevenueScenario.revenue)
                        : 'Waiting for profitability figures'
                    }
                  />
                </section>
                {profitabilityQuery.data && (
                  <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      Revenue scenarios
                    </p>
                    <ul className="mt-3 space-y-2 text-sm">
                      {profitabilityQuery.data.scenarios.map((scenario) => (
                        <li key={scenario.label} className="flex justify-between gap-3">
                          <span>{scenario.label}</span>
                          <span className="font-medium">
                            {scenario.seats} seats · {formatInr(scenario.revenue)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            ) : !expenseFigures ? (
              <p className={cn('text-sm', expensesQuery.isError ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]')}>
                {expensesQuery.isError ? 'Could not load expenses.' : 'Loading expenses...'}
              </p>
            ) : (
              <div className="space-y-5">
                <section className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Figure label="Expected total trip cost" value={formatInr(trip.expectedTotalCost)} hint="Budget entered when this package was created" />
                    <Figure label="Total actual expenses" value={formatInr(expenseFigures.totalActualExpenses)} hint="Sum of every expense below" />
                    <Figure
                      label="Revenue collected"
                      value={confirmedRevenue == null ? '—' : formatInr(confirmedRevenue)}
                      hint={`Expected total revenue ${formatInr(expectedRevenue)}`}
                    />
                    <Figure
                      label="Profit margin"
                      value={currentMargin == null ? '—' : `${currentMargin}%`}
                      hint="Current profit ÷ revenue collected"
                      danger={currentMargin != null && currentMargin < 0}
                    />
                  </div>
                  <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-amber-strong)]">
                      Current profit
                    </p>
                    <p
                      className={cn(
                        'font-display mt-3 text-4xl tracking-tight',
                        currentProfit != null && currentProfit < 0
                          ? 'text-[var(--danger)]'
                          : 'text-[var(--brand-primary)]',
                      )}
                    >
                      {currentProfit == null ? '—' : formatInr(currentProfit)}
                    </p>
                    <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                      Revenue collected − total actual expenses
                    </p>
                  </div>
                </section>

                {!locked && (
                <Can module="manage_packages" action="add">
                  <ExpenseForm
                    key={billInputKey}
                    values={form}
                    errors={expenseErrors}
                    error={expenseError}
                    loading={addMutation.isPending}
                    onChange={updateForm}
                    onBill={(file) => {
                      setForm((current) => ({ ...current, bill: file }));
                      setExpenseErrors((current) => ({ ...current, bill: undefined }));
                    }}
                    onSubmit={submitExpense}
                  />
                </Can>
                )}

                {expenses.length === 0 ? (
                  <p className="rounded-3xl border border-dashed border-[var(--border-subtle)] px-5 py-8 text-center text-sm text-[var(--text-muted)]">
                    No expenses yet.
                  </p>
                ) : (
                  <>
                    <div className="hidden overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)] md:block">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[880px] text-left text-sm">
                          <thead>
                            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                              {['Supplier', 'Category', 'Destination', 'Contact', 'Price', 'Date', 'Bill', ''].map((header) => (
                                <th key={header || 'actions'} className="whitespace-nowrap px-4 py-3">
                                  {header}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            {expenses.map((expense) => (
                              <tr key={expense._id}>
                                <td className="px-4 py-3.5 font-medium">{expense.supplierName || expense.description}</td>
                                <td className="whitespace-nowrap px-4 py-3.5">{categoryLabel(expense.category, labels)}</td>
                                <td className="whitespace-nowrap px-4 py-3.5">{expense.destination || '—'}</td>
                                <td className="whitespace-nowrap px-4 py-3.5">{expense.mobile || '—'}</td>
                                <td className="whitespace-nowrap px-4 py-3.5">{formatInr(expense.amount)}</td>
                                <td className="whitespace-nowrap px-4 py-3.5">{formatDateOnly(expense.date)}</td>
                                <td className="whitespace-nowrap px-4 py-3.5">
                                  {expense.hasBill ? (
                                    <a
                                      href={packagesService.billHref(id, expense._id)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="font-medium text-[var(--brand-primary)] underline"
                                    >
                                      View bill
                                    </a>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-right">
                                  {!locked && (
                                  <Can module="manage_packages" action="delete">
                                    <Button
                                      type="button"
                                      variant="danger"
                                      size="sm"
                                      onClick={() => setPendingDelete(expense)}
                                      aria-label={`Delete ${expense.supplierName || expense.description}`}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      <span className="hidden sm:inline">Delete</span>
                                    </Button>
                                  </Can>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="space-y-3 md:hidden">
                      {expenses.map((expense) => (
                        <div
                          key={expense._id}
                          className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)]"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-medium">{expense.supplierName || expense.description}</p>
                              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                {categoryLabel(expense.category, labels)} · {expense.destination || 'No destination'}
                              </p>
                            </div>
                            <p className="text-sm font-medium">{formatInr(expense.amount)}</p>
                          </div>
                          <p className="mt-3 text-sm">{expense.mobile || 'No contact number'}</p>
                          <p className="mt-1 text-xs text-[var(--text-secondary)]">{formatDateOnly(expense.date)}</p>
                          <div className="mt-3 flex items-center justify-between gap-3">
                            {expense.hasBill ? (
                              <a
                                href={packagesService.billHref(id, expense._id)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-medium text-[var(--brand-primary)] underline"
                              >
                                View bill
                              </a>
                            ) : (
                              <span className="text-xs text-[var(--text-muted)]">No bill</span>
                            )}
                            {!locked && (
                            <Can module="manage_packages" action="delete">
                              <Button type="button" variant="danger" size="sm" onClick={() => setPendingDelete(expense)}>
                                Delete
                              </Button>
                            </Can>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}

        <ConfirmDialog
          open={pendingComplete}
          title="Mark trip complete"
          description="This moves the trip to Finance. Bookings, payments and package expenses will lock until Finance reopens the trip."
          confirmLabel="Move to Finance"
          tone="amber"
          loading={completeMutation.isPending}
          onClose={() => setPendingComplete(false)}
          onConfirm={() => completeMutation.mutate()}
        />
        <ConfirmDialog
          open={Boolean(pendingDelete)}
          title="Delete expense"
          description={`${pendingDelete?.supplierName || pendingDelete?.description || 'This expense'} will be removed and the totals will update.`}
          confirmLabel="Delete expense"
          loading={deleteMutation.isPending}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => deleteMutation.mutate()}
        />
        <ConfirmDialog
          open={pendingPackageDelete}
          title="Delete package"
          description={
            packageDeleteError
              ? packageDeleteError
              : `${trip?.name ?? 'This package'} and any bookings on it will be removed.`
          }
          confirmLabel="Delete package"
          loading={deletePackageMutation.isPending}
          onClose={() => {
            setPendingPackageDelete(false);
            setPackageDeleteError(null);
          }}
          onConfirm={() => deletePackageMutation.mutate()}
        />
      </div>
    </PageTransition>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{label}</dt>
      <dd className="mt-1 text-sm text-[var(--text-primary)]">{value}</dd>
    </div>
  );
}

function Figure({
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
