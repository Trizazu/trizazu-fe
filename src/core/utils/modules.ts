export const MODULE_LABELS: Record<string, string> = {
  manage_home: 'Dashboard',
  manage_packages: 'Packages',
  manage_bookings: 'Bookings',
  manage_suppliers: 'Suppliers',
  manage_finance: 'Finance',
  manage_analytics: 'Analytics',
  manage_settings: 'Agency settings',
  manage_users: 'Team',
  manage_agencies: 'Agencies',
  manage_roles: 'Roles & access',
};

export function moduleLabel(key: string): string {
  return MODULE_LABELS[key] ?? key.replace('manage_', '').replaceAll('_', ' ');
}

export function roleLabel(code?: string): string {
  if (!code) return 'Member';
  return code
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function businessTypeLabel(value?: string): string {
  if (!value) return 'Travel agency';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
