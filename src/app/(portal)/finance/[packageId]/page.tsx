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
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { Can } from '@/core/auth/can.component';
import { cn } from '@/core/utils/cn';
import { financeService, type TripTaxBase, type TripTaxRecord } from '@/features/finance/finance.service';
import { ExpenseForm, type ExpenseFormErrors, type ExpenseFormValues } from '@/features/packages/expense-form';
import { formatDateOnly, formatInr, todayDateInput, validateExpensePayment } from '@/features/packages/package-math';
import type { ExpenseRecord } from '@/features/packages/packages.service';
import { categoryLabel, trimSupplierIdentity, validateSupplierIdentity } from '@/features/suppliers/supplier-form';
import { categoryLabelMap } from '@/features/suppliers/use-supplier-categories';

const BASE_LABELS: Record<TripTaxBase, string> = {
  REVENUE: 'Collected revenue',
  PROFIT: 'Gross profit',
  ALL_EXPENSES: 'All expenses',
  CATEGORY: 'One category',
  EXPENSE: 'One expense',
};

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

function messageFrom(error: unknown, fallback: string) {
  return error instanceof ApiClientError ? error.message : fallback;
}

export default function FinanceTripPage() {
  const params = useParams<{ packageId: string }>();
  const packageId = Array.isArray(params.packageId) ? params.packageId[0] : params.packageId;
  const { isSuperAdmin, can } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ExpenseFormValues>(emptyExpenseForm(''));
  const [expenseErrors, setExpenseErrors] = useState<ExpenseFormErrors>({});
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [billInputKey, setBillInputKey] = useState(0);
  const [pendingExpense, setPendingExpense] = useState<ExpenseRecord | null>(null);
  const [pendingTax, setPendingTax] = useState<TripTaxRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [taxRateId, setTaxRateId] = useState('');
  const [taxName, setTaxName] = useState('');
  const [taxPercent, setTaxPercent] = useState('');
  const [baseType, setBaseType] = useState<TripTaxBase>('REVENUE');
  const [taxCategory, setTaxCategory] = useState('');
  const [taxExpenseId, setTaxExpenseId] = useState('');
  const [taxError, setTaxError] = useState<string | null>(null);
  const [editingTax, setEditingTax] = useState<TripTaxRecord | null>(null);
  const [editPercent, setEditPercent] = useState('');
  const [confirmSettle, setConfirmSettle] = useState(false);
  const [confirmReopen, setConfirmReopen] = useState(false);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const tripQuery = useQuery({
    queryKey: ['finance-trip', packageId],
    queryFn: () => financeService.getTrip(packageId),
    enabled: Boolean(packageId) && !isSuperAdmin && can('manage_finance', 'read'),
  });

  const ratesQuery = useQuery({
    queryKey: ['finance-tax-rates'],
    queryFn: () => financeService.listTaxRates(),
    enabled: !isSuperAdmin && can('manage_finance', 'read'),
  });

  const trip = tripQuery.data;
  const editable = trip?.financeStatus === 'IN_FINANCE';
  const labels = categoryLabelMap(trip?.categories);

  useEffect(() => {
    if (!trip) return;
    setForm((current) => (current.destination ? current : { ...current, destination: trip.destination }));
  }, [trip]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['finance-trip', packageId] }),
      queryClient.invalidateQueries({ queryKey: ['finance-trips'] }),
      queryClient.invalidateQueries({ queryKey: ['packages'] }),
      queryClient.invalidateQueries({ queryKey: ['package', packageId] }),
      queryClient.invalidateQueries({ queryKey: ['analytics-overview'] }),
      queryClient.invalidateQueries({ queryKey: ['analytics-trip', packageId] }),
    ]);
  };

  const addExpense = useMutation({
    mutationFn: () =>
      financeService.addExpense(packageId, {
        supplierName: form.name.trim(),
        category: form.category,
        destination: form.destination.trim(),
        mobile: form.mobile.trim(),
        amount: Number(form.amount),
        date: form.date,
        bill: form.bill,
      }),
    onSuccess: async () => {
      setForm(emptyExpenseForm(trip?.destination ?? ''));
      setExpenseErrors({});
      setExpenseError(null);
      setBillInputKey((current) => current + 1);
      await refresh();
    },
    onError: (error) => setExpenseError(messageFrom(error, 'Could not add the expense.')),
  });

  const deleteExpense = useMutation({
    mutationFn: () => financeService.removeExpense(packageId, pendingExpense!._id),
    onSuccess: async () => {
      setPendingExpense(null);
      await refresh();
    },
  });

  const addTax = useMutation({
    mutationFn: () =>
      financeService.addTax(packageId, {
        taxRateId: taxRateId || undefined,
        name: taxName.trim(),
        percent: Number(taxPercent),
        baseType,
        category: baseType === 'CATEGORY' ? taxCategory : undefined,
        expenseId: baseType === 'EXPENSE' ? taxExpenseId : undefined,
      }),
    onSuccess: async () => {
      setTaxRateId('');
      setTaxName('');
      setTaxPercent('');
      setBaseType('REVENUE');
      setTaxCategory('');
      setTaxExpenseId('');
      setTaxError(null);
      await refresh();
    },
    onError: (error) => setTaxError(messageFrom(error, 'Could not add the tax.')),
  });

  const updateTax = useMutation({
    mutationFn: () => financeService.updateTax(packageId, editingTax!._id, { percent: Number(editPercent) }),
    onSuccess: async () => {
      setEditingTax(null);
      await refresh();
    },
    onError: (error) => setActionError(messageFrom(error, 'Could not update the tax.')),
  });

  const deleteTax = useMutation({
    mutationFn: () => financeService.removeTax(packageId, pendingTax!._id),
    onSuccess: async () => {
      setPendingTax(null);
      await refresh();
    },
  });

  const settle = useMutation({
    mutationFn: () => financeService.settle(packageId),
    onSuccess: async () => {
      setConfirmSettle(false);
      setNotice('Trip marked complete. Analytics is ready. Books stay locked until you reopen them.');
      await refresh();
    },
    onError: (error) => setActionError(messageFrom(error, 'Could not mark the books complete.')),
  });

  const reopen = useMutation({
    mutationFn: () => financeService.reopen(packageId),
    onSuccess: async (result) => {
      setConfirmReopen(false);
      if ('returnedToPackages' in result && result.returnedToPackages) {
        await refresh();
        router.push(`/packages/${packageId}`);
        return;
      }
      setNotice('Edits are open again. Mark the trip complete when the books are ready.');
      await refresh();
    },
    onError: (error) => setActionError(messageFrom(error, 'Could not reopen this trip.')),
  });

  const rates = ratesQuery.data ?? [];
  const selectedRate = useMemo(() => rates.find((rate) => rate._id === taxRateId), [rates, taxRateId]);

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
    addExpense.mutate();
  };

  const submitTax = (event: React.FormEvent) => {
    event.preventDefault();
    if (!taxName.trim()) {
      setTaxError('Enter a tax name');
      return;
    }
    const value = Number(taxPercent);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      setTaxError('Enter a percent between 0 and 100');
      return;
    }
    if (baseType === 'CATEGORY' && !taxCategory) {
      setTaxError('Choose a category');
      return;
    }
    if (baseType === 'EXPENSE' && !taxExpenseId) {
      setTaxError('Choose an expense');
      return;
    }
    addTax.mutate();
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <Link href="/finance" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowLeft className="h-4 w-4" /> Finance
        </Link>

        {!can('manage_finance', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to finance.</p>
        ) : tripQuery.isLoading ? (
          <p className="text-sm text-[var(--text-secondary)]">Loading trip books...</p>
        ) : tripQuery.isError || !trip ? (
          <p className="text-sm text-[var(--danger)]">{messageFrom(tripQuery.error, 'This trip is not in Finance yet.')}</p>
        ) : (
          <>
            <PageHeader
              eyebrow={trip.destination}
              title={trip.name}
              description={`${formatDateOnly(trip.departureDate)} – ${formatDateOnly(trip.returnDate)}`}
              actions={
                <>
                  <Badge tone={trip.financeStatus === 'SETTLED' ? 'emerald' : 'amber'}>
                    {trip.financeStatus === 'SETTLED' ? 'Complete' : 'In finance'}
                  </Badge>
                  {editable && can('manage_finance', 'edit') && (
                    <Button type="button" onClick={() => setConfirmSettle(true)}>Mark trip complete</Button>
                  )}
                  {trip.financeStatus === 'SETTLED' && can('manage_analytics', 'read') && (
                    <Link href="/analytics">
                      <Button type="button" variant="secondary">Open analytics</Button>
                    </Link>
                  )}
                  {can('manage_finance', 'edit') && (
                    <Button type="button" variant="secondary" onClick={() => setConfirmReopen(true)}>
                      {trip.financeStatus === 'SETTLED' ? 'Allow edits' : 'Return to Packages'}
                    </Button>
                  )}
                </>
              }
            />

            {notice && <div className="rounded-2xl bg-[var(--brand-soft)] px-4 py-3 text-sm text-[var(--brand-primary)]">{notice}</div>}
            {actionError && <p className="text-sm text-[var(--danger)]">{actionError}</p>}
            {!editable && (
              <div className="rounded-2xl bg-[var(--bg-subtle)] px-4 py-3 text-sm text-[var(--text-secondary)]">
                This trip is complete and showing in Analytics. Allow edits if you need to add an expense or change a tax.
              </div>
            )}

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Figure label="Revenue collected" value={formatInr(trip.balanceSheet.revenueCollected)} hint="Payments received on this trip" />
              <Figure label="Actual expenses" value={formatInr(trip.balanceSheet.actualExpenses)} hint="Every supplier payment on this trip" />
              <Figure label="Gross profit" value={formatInr(trip.balanceSheet.grossProfit)} hint="Collected revenue − actual expenses" />
              <Figure
                label="Net profit"
                value={formatInr(trip.balanceSheet.netProfit)}
                hint="Gross profit − tax to account for"
                danger={trip.balanceSheet.netProfit < 0}
              />
            </section>

            <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">Balance sheet</p>
              <dl className="mt-4 space-y-2 text-sm">
                <Row label="Revenue collected" value={formatInr(trip.balanceSheet.revenueCollected)} />
                <Row label="Actual expenses" value={formatInr(trip.balanceSheet.actualExpenses)} />
                {trip.balanceSheet.expensesByCategory.map((item) => (
                  <Row key={item.category} label={categoryLabel(item.category, labels)} value={formatInr(item.amount)} muted />
                ))}
                <Row label="Gross profit" value={formatInr(trip.balanceSheet.grossProfit)} />
                {trip.balanceSheet.taxes.map((tax) => (
                  <Row
                    key={tax._id}
                    label={`${tax.name} ${tax.percent}% on ${BASE_LABELS[tax.baseType].toLowerCase()}`}
                    value={formatInr(tax.amount)}
                    muted
                  />
                ))}
                <Row label="Tax to account for" value={formatInr(trip.balanceSheet.totalTax)} />
                <Row label="Net profit after tax" value={formatInr(trip.balanceSheet.netProfit)} />
                <Row
                  label="Profit margin"
                  value={trip.balanceSheet.profitMargin == null ? '—' : `${trip.balanceSheet.profitMargin}%`}
                />
              </dl>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-xl">Taxes</h2>
              {editable && (
                <Can module="manage_finance" action="add">
                  <form onSubmit={submitTax} className="grid gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:grid-cols-2">
                    {taxError && <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)] sm:col-span-2">{taxError}</div>}
                    <Select
                      label="Saved tax rate"
                      value={taxRateId}
                      onChange={(event) => {
                        const next = event.target.value;
                        setTaxRateId(next);
                        const rate = rates.find((item) => item._id === next);
                        if (rate) {
                          setTaxName(rate.name);
                          setTaxPercent(String(rate.percent));
                        }
                      }}
                    >
                      <option value="">Custom tax</option>
                      {rates.map((rate) => (
                        <option key={rate._id} value={rate._id}>{rate.name} · {rate.percent}%</option>
                      ))}
                    </Select>
                    <Input label="Tax name" value={taxName} onChange={(event) => setTaxName(event.target.value)} />
                    <Input label="Percent" type="number" min={0} max={100} step={0.01} value={taxPercent} onChange={(event) => setTaxPercent(event.target.value)} />
                    <Select label="Apply to" value={baseType} onChange={(event) => setBaseType(event.target.value as TripTaxBase)}>
                      {Object.entries(BASE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </Select>
                    {baseType === 'CATEGORY' && (
                      <Select label="Category" value={taxCategory} onChange={(event) => setTaxCategory(event.target.value)}>
                        <option value="">Select category...</option>
                        {trip.categories.map((item) => (
                          <option key={item._id} value={item.code}>{item.label}</option>
                        ))}
                      </Select>
                    )}
                    {baseType === 'EXPENSE' && (
                      <Select label="Expense" value={taxExpenseId} onChange={(event) => setTaxExpenseId(event.target.value)}>
                        <option value="">Select expense...</option>
                        {trip.expenses.map((expense) => (
                          <option key={expense._id} value={expense._id}>
                            {expense.supplierName} · {formatInr(expense.amount)}
                          </option>
                        ))}
                      </Select>
                    )}
                    <div className="sm:col-span-2">
                      <Button type="submit" loading={addTax.isPending}>Add tax</Button>
                      {selectedRate && (
                        <p className="mt-2 text-xs text-[var(--text-muted)]">
                          You can still change the percent on this trip without changing the saved rate.
                        </p>
                      )}
                    </div>
                  </form>
                </Can>
              )}

              {trip.taxes.length === 0 ? (
                <p className="rounded-3xl border border-dashed border-[var(--border-subtle)] px-5 py-8 text-center text-sm text-[var(--text-muted)]">
                  No tax added yet. Add a rate, choose what it applies to, then the balance sheet updates.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)]">
                  {trip.taxes.map((tax) => (
                    <li key={tax._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
                      <div>
                        <p className="font-medium">{tax.name} · {tax.percent}%</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {BASE_LABELS[tax.baseType]}
                          {tax.category ? ` · ${categoryLabel(tax.category, labels)}` : ''}
                          {' · '}base {formatInr(tax.baseAmount)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{formatInr(tax.amount)}</span>
                        {editable && can('manage_finance', 'edit') && (
                          <Button type="button" size="sm" variant="secondary" onClick={() => { setEditingTax(tax); setEditPercent(String(tax.percent)); }}>
                            Change %
                          </Button>
                        )}
                        {editable && can('manage_finance', 'delete') && (
                          <Button type="button" size="sm" variant="danger" onClick={() => setPendingTax(tax)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-xl">Expenses</h2>
              {editable && (
                <Can module="manage_finance" action="add">
                  <ExpenseForm
                    key={billInputKey}
                    values={form}
                    errors={expenseErrors}
                    error={expenseError}
                    loading={addExpense.isPending}
                    onChange={updateForm}
                    onBill={(file) => {
                      setForm((current) => ({ ...current, bill: file }));
                      setExpenseErrors((current) => ({ ...current, bill: undefined }));
                    }}
                    onSubmit={submitExpense}
                  />
                </Can>
              )}
              {trip.expenses.length === 0 ? (
                <p className="rounded-3xl border border-dashed border-[var(--border-subtle)] px-5 py-8 text-center text-sm text-[var(--text-muted)]">No expenses on this trip.</p>
              ) : (
                <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)]">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                          {['Supplier', 'Category', 'Price', 'Date', 'Bill', ''].map((header) => (
                            <th key={header || 'actions'} className="whitespace-nowrap px-4 py-3">{header}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {trip.expenses.map((expense) => (
                          <tr key={expense._id}>
                            <td className="px-4 py-3.5 font-medium">{expense.supplierName}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">{categoryLabel(expense.category, labels)}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">{formatInr(expense.amount)}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">{formatDateOnly(expense.date)}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              {expense.hasBill ? (
                                <a href={financeService.billHref(packageId, expense._id)} target="_blank" rel="noreferrer" className="font-medium text-[var(--brand-primary)] underline">
                                  View bill
                                </a>
                              ) : '—'}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              {editable && can('manage_finance', 'delete') && (
                                <Button type="button" variant="danger" size="sm" onClick={() => setPendingExpense(expense)}>Delete</Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {editingTax && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <button type="button" className="absolute inset-0 bg-black/45" onClick={() => setEditingTax(null)} aria-label="Close" />
            <form
              className="relative z-10 w-full max-w-md space-y-4 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--solid)] p-6"
              onSubmit={(event) => {
                event.preventDefault();
                updateTax.mutate();
              }}
            >
              <h2 className="font-display text-2xl">Change {editingTax.name}</h2>
              <Input label="Percent" type="number" min={0} max={100} step={0.01} value={editPercent} onChange={(event) => setEditPercent(event.target.value)} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setEditingTax(null)}>Cancel</Button>
                <Button type="submit" loading={updateTax.isPending}>Save percent</Button>
              </div>
            </form>
          </div>
        )}

        <ConfirmDialog
          open={confirmSettle}
          title="Mark trip complete"
          description="This closes the books and opens Analytics. Expenses and taxes lock until you allow edits."
          confirmLabel="Mark trip complete"
          tone="amber"
          loading={settle.isPending}
          onClose={() => setConfirmSettle(false)}
          onConfirm={() => settle.mutate()}
        />
        <ConfirmDialog
          open={confirmReopen}
          title={trip?.financeStatus === 'SETTLED' ? 'Allow edits' : 'Return to Packages'}
          description={
            trip?.financeStatus === 'SETTLED'
              ? 'The books will open again so you can change expenses and taxes. Analytics will hide this trip until you mark it complete again.'
              : 'This trip will leave Finance. Packages and bookings can be changed again.'
          }
          confirmLabel={trip?.financeStatus === 'SETTLED' ? 'Allow edits' : 'Return to Packages'}
          tone="amber"
          loading={reopen.isPending}
          onClose={() => setConfirmReopen(false)}
          onConfirm={() => reopen.mutate()}
        />
        <ConfirmDialog
          open={Boolean(pendingExpense)}
          title="Delete expense"
          description={`${pendingExpense?.supplierName ?? 'This expense'} will be removed and the balance sheet will update.`}
          confirmLabel="Delete expense"
          loading={deleteExpense.isPending}
          onClose={() => setPendingExpense(null)}
          onConfirm={() => deleteExpense.mutate()}
        />
        <ConfirmDialog
          open={Boolean(pendingTax)}
          title="Delete tax"
          description={`${pendingTax?.name ?? 'This tax'} will be removed from the balance sheet.`}
          confirmLabel="Delete tax"
          loading={deleteTax.isPending}
          onClose={() => setPendingTax(null)}
          onConfirm={() => deleteTax.mutate()}
        />
      </div>
    </PageTransition>
  );
}

function Figure({ label, value, hint, danger }: { label: string; value: string; hint: string; danger?: boolean }) {
  return (
    <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">{label}</p>
      <p className={cn('font-display mt-3 text-2xl', danger && 'text-[var(--danger)]')}>{value}</p>
      <p className="mt-2 text-xs text-[var(--text-muted)]">{hint}</p>
    </div>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className={cn('flex justify-between gap-3', muted && 'pl-4 text-[var(--text-secondary)]')}>
      <dt>{label}</dt>
      <dd className="font-medium text-[var(--text-primary)]">{value}</dd>
    </div>
  );
}
