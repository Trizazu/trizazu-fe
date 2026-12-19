'use client';

import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SUPPLIER_CATEGORIES, SupplierIdentityValues } from './supplier-form';

export function SupplierIdentityFields({
  values,
  errors,
  onChange,
}: {
  values: SupplierIdentityValues;
  errors: Partial<Record<keyof SupplierIdentityValues, string>>;
  onChange: (key: keyof SupplierIdentityValues, value: string) => void;
}) {
  return (
    <>
      <Input
        label="Supplier name"
        value={values.name}
        error={errors.name}
        onChange={(event) => onChange('name', event.target.value)}
      />
      <Select
        label="Category"
        value={values.category}
        error={errors.category}
        onChange={(event) => onChange('category', event.target.value)}
      >
        <option value="">Select category...</option>
        {SUPPLIER_CATEGORIES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </Select>
      <Input
        label="Destination"
        value={values.destination}
        error={errors.destination}
        onChange={(event) => onChange('destination', event.target.value)}
      />
      <Input
        label="Contact number"
        inputMode="numeric"
        value={values.mobile}
        error={errors.mobile}
        onChange={(event) => onChange('mobile', event.target.value)}
      />
    </>
  );
}
