'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { Badge } from '@/components/ui/badge';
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
import { ExpenseRecord, packagesService } from '@/features/packages/packages.service';
import { categoryLabel, trimSupplierIdentity, validateSupplierIdentity } from '@/features/suppliers/supplier-form';
import type { SupplierCategory } from '@/features/suppliers/supplier-form';

type TabId = 'details' | 'expenses';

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
  const [billInputKey, setBillInputKey] = useState(0);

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

  const trip = packageQuery.data;

  useEffect(() => {
    if (!trip) return;
    setForm((current) => (current.destination ? current : { ...current, destination: trip.destination }));
  }, [trip]);

  const addMutation = useMutation({
    mutationFn: () =>
      packagesService.addExpense(id, {
        supplierName: form.name.trim(),
        category: form.category as SupplierCategory,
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
      ]);
    },
  });

  const expenses = expensesQuery.data ?? [];
  const detailFigures = useMemo(() => (trip ? packageFigures(trip, []) : null), [trip]);
  const expenseFigures = useMemo(
    () => (trip && expensesQuery.isSuccess ? packageFigures(trip, expenses) : null),
    [trip, expenses, expensesQuery.isSuccess],
  );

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
            />

            <div className="flex gap-6 border-b border-[var(--border-subtle)]">
              {(
                [
                  ['details', 'Basic Details'],
                  ['expenses', 'Expenses'],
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

            {tab === 'details' ? (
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
                </section>

                <section className="grid gap-3 sm:grid-cols-3">
                  <Figure
                    label="Expected cost per seat"
                    value={formatInr(detailFigures.expectedCostPerSeat)}
                    hint="Expected total trip cost ÷ total seats"
                  />
                  <Figure
                    label="Potential total revenue"
                    value={formatInr(detailFigures.potentialTotalRevenue)}
                    hint="Selling price per seat × total seats"
                  />
                  <Figure
                    label="Expected profit"
                    value={formatInr(detailFigures.expectedProfit)}
                    hint="Potential total revenue − expected total trip cost"
                  />
                </section>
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
                    <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                          Remaining budget
                        </p>
                        {expenseFigures.remainingBudget < 0 && <Badge tone="danger">Over budget</Badge>}
                      </div>
                      <p className={cn('font-display mt-3 text-2xl', expenseFigures.remainingBudget < 0 && 'text-[var(--danger)]')}>
                        {formatInr(expenseFigures.remainingBudget)}
                      </p>
                      <p className="mt-2 text-xs text-[var(--text-muted)]">Expected total trip cost − total actual expenses</p>
                    </div>
                    <Figure label="Potential total revenue" value={formatInr(expenseFigures.potentialTotalRevenue)} hint="Selling price per seat × total seats" />
                  </div>
                  <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-amber-strong)]">
                      Revenue after expenses
                    </p>
                    <p
                      className={cn(
                        'font-display mt-3 text-4xl tracking-tight',
                        expenseFigures.revenueAfterExpenses < 0 ? 'text-[var(--danger)]' : 'text-[var(--brand-primary)]',
                      )}
                    >
                      {formatInr(expenseFigures.revenueAfterExpenses)}
                    </p>
                    <p className="mt-3 text-sm text-[var(--text-secondary)]">
                      Potential total revenue minus the expenses recorded so far.
                    </p>
                  </div>
                </section>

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
                                <td className="whitespace-nowrap px-4 py-3.5">{categoryLabel(expense.category)}</td>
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
                                {categoryLabel(expense.category)} · {expense.destination || 'No destination'}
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
                            <Can module="manage_packages" action="delete">
                              <Button type="button" variant="danger" size="sm" onClick={() => setPendingDelete(expense)}>
                                Delete
                              </Button>
                            </Can>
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
          open={Boolean(pendingDelete)}
          title="Delete expense"
          description={`${pendingDelete?.supplierName || pendingDelete?.description || 'This expense'} will be removed and the totals will update.`}
          confirmLabel="Delete expense"
          loading={deleteMutation.isPending}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => deleteMutation.mutate()}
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

function Figure({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">{label}</p>
      <p className="font-display mt-3 text-2xl">{value}</p>
      <p className="mt-2 text-xs text-[var(--text-muted)]">{hint}</p>
    </div>
  );
}
