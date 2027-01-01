'use client';

import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SupplierIdentityValues } from './supplier-form';
import { useSupplierCategories } from './use-supplier-categories';

export function SupplierIdentityFields({
  values,
  errors,
  onChange,
}: {
  values: SupplierIdentityValues;
  errors: Partial<Record<keyof SupplierIdentityValues, string>>;
  onChange: (key: keyof SupplierIdentityValues, value: string) => void;
}) {
  const categoriesQuery = useSupplierCategories();
  const categories = categoriesQuery.data ?? [];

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
        <option value="">{categoriesQuery.isLoading ? 'Loading categories...' : 'Select category...'}</option>
        {categories.map((item) => (
          <option key={item._id} value={item.code}>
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
