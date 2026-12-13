export function greetingForNow(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDate(value?: string): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function displayFirstName(fullName?: string): string {
  if (!fullName?.trim()) return 'there';
  const parts = fullName.trim().split(/\s+/);
  if (parts[0]?.toLowerCase() === 'trizazu') return 'Super Admin';
  return parts[0];
}

export function initials(name?: string): string {
  if (!name) return 'TZ';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}
