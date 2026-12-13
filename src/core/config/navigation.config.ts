import {
  Building2,
  LayoutDashboard,
  ShieldCheck,
  Users,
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
];

export const PAGE_META: Record<string, { title: string; crumb: string }> = {
  '/dashboard': { title: 'Overview', crumb: 'Home' },
  '/agencies': { title: 'Agencies', crumb: 'Platform' },
  '/agencies/new': { title: 'Onboard agency', crumb: 'Agencies' },
  '/roles': { title: 'Roles & Access', crumb: 'Platform' },
  '/users': { title: 'Team', crumb: 'Workspace' },
};
