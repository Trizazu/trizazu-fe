export const SUPPLIER_CATEGORIES = [
  { value: 'HOTELS', label: 'Hotels' },
  { value: 'HOMESTAYS', label: 'Homestays' },
  { value: 'BUS_AND_TRANSPORT', label: 'Bus and Transport' },
  { value: 'DRIVERS', label: 'Drivers' },
  { value: 'FOOD_AND_RESTAURANTS', label: 'Food and Restaurants' },
  { value: 'FUEL_AND_PETROL_PUMPS', label: 'Fuel and Petrol Pumps' },
  { value: 'ADVENTURE_GEAR', label: 'Adventure Gear' },
  { value: 'ACTIVITIES_AND_EXPERIENCES', label: 'Activities and Experiences' },
  { value: 'OTHER_SERVICES', label: 'Other Services' },
] as const;

export type SupplierCategory = string;

const LABELS = Object.fromEntries(SUPPLIER_CATEGORIES.map((item) => [item.value, item.label]));

export function categoryLabel(value?: string | null, labels?: Record<string, string>): string {
  if (!value) return '—';
  if (labels?.[value]) return labels[value];
  if (LABELS[value]) return LABELS[value];
  return value
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export interface SupplierIdentityValues {
  name: string;
  category: string;
  destination: string;
  mobile: string;
}

export const emptySupplierIdentity: SupplierIdentityValues = {
  name: '',
  category: '',
  destination: '',
  mobile: '',
};

export function validateSupplierIdentity(
  values: SupplierIdentityValues,
): Partial<Record<keyof SupplierIdentityValues, string>> {
  const errors: Partial<Record<keyof SupplierIdentityValues, string>> = {};
  if (!values.name.trim()) errors.name = 'Supplier name is required';
  if (!values.category) errors.category = 'Choose a category';
  if (!values.destination.trim()) errors.destination = 'Destination is required';
  if (!/^[6-9]\d{9}$/.test(values.mobile.trim())) {
    errors.mobile = 'Enter a 10-digit Indian mobile number';
  }
  return errors;
}

export function trimSupplierIdentity(values: SupplierIdentityValues): SupplierIdentityValues {
  return {
    name: values.name.trim(),
    category: values.category,
    destination: values.destination.trim(),
    mobile: values.mobile.trim(),
  };
}
