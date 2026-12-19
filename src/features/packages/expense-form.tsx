'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SupplierIdentityFields } from '@/features/suppliers/supplier-identity-fields';
import type { SupplierIdentityValues } from '@/features/suppliers/supplier-form';

export interface ExpenseFormValues extends SupplierIdentityValues {
  amount: string;
  date: string;
  bill: File | null;
}

export type ExpenseFormErrors = Partial<Record<keyof ExpenseFormValues, string>>;

export function ExpenseForm({
  values,
  errors,
  error,
  loading,
  onChange,
  onBill,
  onSubmit,
}: {
  values: ExpenseFormValues;
  errors: ExpenseFormErrors;
  error: string | null;
  loading: boolean;
  onChange: (key: keyof Omit<ExpenseFormValues, 'bill'>, value: string) => void;
  onBill: (file: File | null) => void;
  onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="grid gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:grid-cols-2"
    >
      {error && (
        <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)] sm:col-span-2">
          {error}
        </div>
      )}
      <SupplierIdentityFields
        values={values}
        errors={errors}
        onChange={(key, value) => onChange(key, value)}
      />
      <Input
        label="Price (₹)"
        type="number"
        inputMode="decimal"
        min={0.01}
        step={0.01}
        value={values.amount}
        error={errors.amount}
        onChange={(event) => onChange('amount', event.target.value)}
      />
      <Input
        label="Date"
        type="date"
        value={values.date}
        error={errors.date}
        onChange={(event) => onChange('date', event.target.value)}
      />
      <div className="space-y-1.5 sm:col-span-2">
        <label className="block text-xs font-medium text-[var(--text-secondary)]">Bill</label>
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
          onChange={(event) => onBill(event.target.files?.[0] ?? null)}
          className="block w-full text-sm text-[var(--text-secondary)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--bg-subtle)] file:px-3 file:py-2 file:text-sm file:font-medium file:text-[var(--text-primary)]"
        />
        {values.bill && <p className="text-xs text-[var(--text-muted)]">{values.bill.name}</p>}
        {errors.bill && <p className="text-xs text-[var(--danger)]">{errors.bill}</p>}
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" loading={loading}>
          Add expense
        </Button>
      </div>
    </form>
  );
}
