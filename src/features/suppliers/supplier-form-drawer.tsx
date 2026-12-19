'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { SupplierIdentityFields } from './supplier-identity-fields';
import {
  emptySupplierIdentity,
  SupplierIdentityValues,
  trimSupplierIdentity,
  validateSupplierIdentity,
} from './supplier-form';
import type { SupplierRecord } from './suppliers.service';

export function SupplierFormDrawer({
  open,
  supplier,
  loading,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  supplier: SupplierRecord | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (values: SupplierIdentityValues) => void;
}) {
  const [form, setForm] = useState<SupplierIdentityValues>(emptySupplierIdentity);
  const [errors, setErrors] = useState<Partial<Record<keyof SupplierIdentityValues, string>>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      supplier
        ? {
            name: supplier.name,
            category: supplier.category,
            destination: supplier.destination,
            mobile: supplier.mobile,
          }
        : emptySupplierIdentity,
    );
  }, [open, supplier]);

  const update = (key: keyof SupplierIdentityValues, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = trimSupplierIdentity(form);
    const next = validateSupplierIdentity(trimmed);
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit(trimmed);
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={supplier ? 'Edit supplier' : 'Add supplier'}
      subtitle="Name, category, destination and contact number"
      widthClass="max-w-xl"
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">{error}</div>
        )}
        <SupplierIdentityFields values={form} errors={errors} onChange={update} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {supplier ? 'Save changes' : 'Add supplier'}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
