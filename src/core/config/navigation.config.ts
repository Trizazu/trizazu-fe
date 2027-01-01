import {
  Building2,
  LayoutDashboard,
  Package,
  ShieldCheck,
  Store,
  Ticket,
  Users,
  Wallet,
  BarChart3,
  CreditCard,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  module: string;
  section: 'platform' | 'workspace';
  superAdminOnly?: boolean;
  agencyOnly?: boolean;
  respectAccess?: boolean;
}

export const PORTAL_NAV_ITEMS: NavItem[] = [
  {
    key: 'dashboard',
    label: 'Overview',
    href: '/dashboard',
    icon: LayoutDashboard,
    module: 'manage_home',
    section: 'platform',
  },
  {
    key: 'agencies',
    label: 'Agencies',
    href: '/agencies',
    icon: Building2,
    module: 'manage_agencies',
    section: 'platform',
    superAdminOnly: true,
  },
  {
    key: 'roles',
    label: 'Roles & Access',
    href: '/roles',
    icon: ShieldCheck,
    module: 'manage_roles',
    section: 'platform',
    superAdminOnly: true,
  },
  {
    key: 'users',
    label: 'Team',
    href: '/users',
    icon: Users,
    module: 'manage_users',
    section: 'workspace',
    agencyOnly: true,
  },
  {
    key: 'packages',
    label: 'Packages',
    href: '/packages',
    icon: Package,
    module: 'manage_packages',
    section: 'workspace',
    agencyOnly: true,
    respectAccess: true,
  },
  {
    key: 'bookings',
    label: 'Bookings',
    href: '/bookings',
    icon: Ticket,
    module: 'manage_bookings',
    section: 'workspace',
    agencyOnly: true,
    respectAccess: true,
  },
  {
    key: 'suppliers',
    label: 'Suppliers',
    href: '/suppliers',
    icon: Store,
    module: 'manage_suppliers',
    section: 'workspace',
    agencyOnly: true,
    respectAccess: true,
  },
  {
    key: 'finance',
    label: 'Finance',
    href: '/finance',
    icon: Wallet,
    module: 'manage_finance',
    section: 'workspace',
    agencyOnly: true,
    respectAccess: true,
  },
  {
    key: 'analytics',
    label: 'Analytics',
    href: '/analytics',
    icon: BarChart3,
    module: 'manage_analytics',
    section: 'workspace',
    agencyOnly: true,
    respectAccess: true,
  },
  {
    key: 'payments',
    label: 'Payments',
    href: '/settings/payments',
    icon: CreditCard,
    module: 'manage_settings',
    section: 'workspace',
    agencyOnly: true,
    respectAccess: true,
  },
];

export const PAGE_META: Record<string, { title: string; crumb: string }> = {
  '/dashboard': { title: 'Overview', crumb: 'Home' },
  '/agencies': { title: 'Agencies', crumb: 'Platform' },
  '/agencies/new': { title: 'Onboard agency', crumb: 'Agencies' },
  '/roles': { title: 'Roles & Access', crumb: 'Platform' },
  '/users': { title: 'Team', crumb: 'Workspace' },
  '/packages': { title: 'Packages', crumb: 'Workspace' },
  '/packages/new': { title: 'Create package', crumb: 'Packages' },
  '/bookings': { title: 'Bookings', crumb: 'Workspace' },
  '/suppliers': { title: 'Suppliers', crumb: 'Workspace' },
  '/finance': { title: 'Finance', crumb: 'Workspace' },
  '/analytics': { title: 'Analytics', crumb: 'Workspace' },
  '/settings/payments': { title: 'Payments', crumb: 'Settings' },
};
