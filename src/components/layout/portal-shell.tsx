'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  LogOut,
  Menu,
  Moon,
  Sun,
  Ticket,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { useAuth } from '@/core/auth/auth.provider';
import { PAGE_META, PORTAL_NAV_ITEMS } from '@/core/config/navigation.config';
import { useTheme } from '@/core/theme/theme.provider';
import { initials } from '@/core/utils/greeting';
import { roleLabel } from '@/core/utils/modules';
import { Button } from '../ui/button';
import { Modal } from '../ui/modal';

export function PortalShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    isLoading,
    isAuthenticated,
    isSuperAdmin,
    isImpersonating,
    can,
    logout,
    switchBack,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [switchBackOpen, setSwitchBackOpen] = useState(false);
  const [switchingBack, setSwitchingBack] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  const pageMeta = useMemo(() => {
    if (pathname.startsWith('/agencies/') && pathname !== '/agencies/new') {
      return { title: 'Agency details', crumb: 'Agencies' };
    }
    if (pathname === '/packages/new') {
      return { title: 'Create package', crumb: 'Packages' };
    }
    if (pathname.startsWith('/packages/')) {
      return { title: 'Package', crumb: 'Packages' };
    }
    if (pathname.startsWith('/bookings/')) {
      return { title: 'Bookings', crumb: 'Bookings' };
    }
    if (pathname.startsWith('/finance/')) {
      return { title: 'Trip books', crumb: 'Finance' };
    }
    return PAGE_META[pathname] ?? { title: 'Workspace', crumb: 'Trizazu' };
  }, [pathname]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--brand-primary)] border-t-transparent" />
          Opening your workspace...
        </div>
      </div>
    );
  }

  const visibleNav = PORTAL_NAV_ITEMS.filter((item) => {
    if (item.superAdminOnly) return isSuperAdmin;
    if (item.agencyOnly) {
      if (isSuperAdmin) return false;
      return item.respectAccess ? can(item.module, 'read') : true;
    }
    return can(item.module, 'read');
  });

  const grouped = {
    platform: isSuperAdmin ? visibleNav.filter((item) => item.section === 'platform') : [],
    workspace: isSuperAdmin
      ? visibleNav.filter((item) => item.section === 'workspace')
      : visibleNav,
  };

  const handleSwitchBack = async () => {
    setSwitchingBack(true);
    try {
      await switchBack();
      setSwitchBackOpen(false);
    } finally {
      setSwitchingBack(false);
    }
  };

  const sidebar = (opts: { mobile?: boolean }) => (
    <>
      <div className="relative z-10 flex items-center gap-3 px-3 pb-5 pt-1 text-[#F2F2F2]">
        <Logo height={26} />
        <div className="min-w-0 leading-[1.1]">
          <p className="text-[19px] font-semibold tracking-[-0.025em]">Trizazu</p>
          <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#92929A]">
            Operator
          </p>
        </div>
        {opts.mobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto rounded-full p-2 text-[#92929A] hover:bg-white/10"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="relative z-10 flex-1 space-y-5 overflow-y-auto px-1 py-1">
        {grouped.platform.length > 0 && (
          <NavGroup
            label={isSuperAdmin ? 'Platform' : 'Workspace'}
            pathname={pathname}
            items={grouped.platform}
          />
        )}
        {grouped.workspace.length > 0 && (
          <NavGroup
            label="Workspace"
            pathname={pathname}
            items={grouped.workspace}
          />
        )}
      </div>

      <div className="relative z-10 mx-1 mt-2 flex items-center gap-3 border-t border-[rgba(199,199,204,.12)] px-1 pt-3 text-[#F2F2F2]">
        <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#303034] text-xs font-semibold shadow-[0_0_0_2px_#373451,0_0_0_3px_rgba(169,167,182,.5)]">
          {initials(user?.fullName)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{user?.fullName}</p>
          <p className="truncate text-[11px] text-[#92929A]">{roleLabel(user?.roleCode)}</p>
        </div>
      </div>
    </>
  );

  return (
    <div className="tz-shell">
      <aside className="tz-sidebar hidden min-[901px]:flex">{sidebar({})}</aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 min-[901px]:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/45"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="tz-sidebar is-open flex">{sidebar({ mobile: true })}</aside>
          </div>
        )}
      </AnimatePresence>

      <div className="tz-main flex min-h-screen flex-col">
        <AnimatePresence>
          {isImpersonating && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mx-[22px] mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-[#232326] px-4 py-3 text-[#F2F2F2] max-[900px]:mx-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                    <ArrowLeftRight className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#A9A7B6]">
                      Viewing client account
                    </p>
                    <p className="truncate text-sm font-medium">
                      Super Admin → {user?.agency?.agencyName ?? user?.fullName}
                      <span className="ml-2 text-[#92929A]">
                        · {user?.agency?.agencyCode ?? user?.email}
                      </span>
                    </p>
                    <p className="truncate text-[11px] text-[#92929A]">
                      Acting as {roleLabel(user?.roleCode)} · {user?.email}
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setSwitchBackOpen(true)}>
                  Switch back to Super Admin
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <header className="tz-topbar glass">
          <button
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--in)] text-[var(--text-secondary)] min-[901px]:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="text-[var(--text-primary)] min-[901px]:hidden">
            <Logo height={16} />
          </span>
          <p className="min-w-0 flex-1 truncate text-sm text-[var(--text-secondary)]">
            {pageMeta.crumb}
            <span className="mx-2 text-[var(--text-muted)]">/</span>
            <span className="font-medium text-[var(--text-primary)]">{pageMeta.title}</span>
          </p>
          <div className="flex items-center gap-2">
            {isImpersonating && (
              <span className="hidden rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[11px] font-medium text-[var(--brand-primary)] sm:inline-flex">
                Client session
              </span>
            )}
            {!isSuperAdmin && can('manage_bookings', 'read') && (
              <Link
                href="/bookings"
                title="Bookings"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <Ticket className="h-4 w-4" />
              </Link>
            )}
            <button
              onClick={toggleTheme}
              aria-label="Toggle light/dark theme"
              title="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--in)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--in)] py-1 pl-1 pr-3"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#303034] text-xs font-semibold text-white">
                  {initials(user?.fullName)}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-medium text-[var(--text-primary)]">
                    {user?.fullName}
                  </span>
                  <span className="block text-[11px] text-[var(--text-muted)]">{user?.email}</span>
                </span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--border-subtle)] bg-[var(--solid)] p-2 shadow-[var(--shadow-soft)]">
                  <p className="px-2 py-1.5 text-[11px] text-[var(--text-muted)]">
                    {roleLabel(user?.roleCode)}
                    {isImpersonating ? ' · switched' : ''}
                  </p>
                  {isImpersonating && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setSwitchBackOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <ArrowLeftRight className="h-4 w-4" /> Switch back
                    </button>
                  )}
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-3 py-5 min-[901px]:px-7 min-[901px]:py-6">{children}</main>
      </div>

      <Modal open={switchBackOpen} onClose={() => setSwitchBackOpen(false)}>
        <div className="bg-[#232326] px-6 py-5 text-[#F2F2F2]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A9A7B6]">
            Leave client session
          </p>
          <h2 className="font-display mt-1 text-2xl">Return to Super Admin</h2>
          <p className="mt-2 text-sm text-[#92929A]">
            You will leave {user?.agency?.agencyName ?? 'this client'} and go back to the platform overview.
          </p>
        </div>
        <div className="flex justify-end gap-2 px-6 py-5">
          <Button variant="secondary" onClick={() => setSwitchBackOpen(false)}>
            Keep viewing client
          </Button>
          <Button loading={switchingBack} onClick={handleSwitchBack}>
            Switch back
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function NavGroup({
  label,
  pathname,
  items,
}: {
  label: string;
  pathname: string;
  items: typeof PORTAL_NAV_ITEMS;
}) {
  return (
    <div>
      <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#92929A]">
        {label}
      </p>
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.key}
              href={item.href}
              title={item.label}
              className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'bg-[#303034] text-[#F2F2F2] shadow-[inset_0_1px_0_rgba(242,242,242,.14),0_8px_20px_rgba(55,52,81,.55)]'
                  : 'text-[#92929A] hover:bg-[rgba(48,48,52,.55)] hover:text-[#F2F2F2]'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-[#A9A7B6]' : ''}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
