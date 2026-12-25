'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Compass,
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const sidebarLeaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = !sidebarExpanded;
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

  useEffect(() => {
    return () => {
      if (sidebarLeaveTimer.current) clearTimeout(sidebarLeaveTimer.current);
    };
  }, []);

  const expandSidebar = () => {
    if (sidebarLeaveTimer.current) clearTimeout(sidebarLeaveTimer.current);
    setSidebarExpanded(true);
  };

  const collapseSidebar = () => {
    if (sidebarLeaveTimer.current) clearTimeout(sidebarLeaveTimer.current);
    sidebarLeaveTimer.current = setTimeout(() => setSidebarExpanded(false), 140);
  };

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
    return PAGE_META[pathname] ?? { title: 'Workspace', crumb: 'Trizazu' };
  }, [pathname]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)]">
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

  const workspaceLabel = isSuperAdmin
    ? 'Super Admin'
    : user?.agency?.agencyName ?? 'Agency workspace';

  const sidebar = (opts: { collapsed: boolean; mobile?: boolean }) => (
    <>
      <div className={`flex items-center gap-3 px-4 py-5 ${opts.collapsed ? 'justify-center' : ''}`}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
          <Compass className="h-5 w-5" />
        </div>
        {!opts.collapsed && (
          <div className="min-w-0">
            <p className="font-display text-lg tracking-wide text-white">Trizazu</p>
            <p className="truncate text-[11px] text-emerald-100/60">{workspaceLabel}</p>
          </div>
        )}
        {opts.mobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto rounded-xl p-2 text-stone-300 hover:bg-white/10"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {grouped.platform.length > 0 && (
          <NavGroup
            label={isSuperAdmin ? 'Platform' : 'Workspace'}
            collapsed={opts.collapsed}
            pathname={pathname}
            items={grouped.platform}
          />
        )}
        {grouped.workspace.length > 0 && (
          <NavGroup
            label="Workspace"
            collapsed={opts.collapsed}
            pathname={pathname}
            items={grouped.workspace}
          />
        )}
      </div>

      <div className="border-t border-white/10 p-3">
        {opts.collapsed && !opts.mobile ? (
          <div className="flex justify-center py-1" title={user?.fullName}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-xs font-semibold text-white">
              {initials(user?.fullName)}
            </span>
          </div>
        ) : (
          <div className="rounded-2xl bg-white/5 px-3 py-2.5">
            <p className="truncate text-xs font-medium text-white">{user?.fullName}</p>
            <p className="truncate text-[11px] text-emerald-100/60">{roleLabel(user?.roleCode)}</p>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)]">
      <motion.aside
        animate={{ width: collapsed ? 84 : 268 }}
        transition={{ type: 'spring', stiffness: 280, damping: 32 }}
        onMouseEnter={expandSidebar}
        onMouseLeave={collapseSidebar}
        className="sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden bg-[var(--bg-sidebar)] text-stone-100 md:flex"
      >
        {sidebar({ collapsed })}
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/45"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative flex h-full w-[268px] flex-col bg-[var(--bg-sidebar)] text-stone-100"
            >
              {sidebar({ collapsed: false, mobile: true })}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-20">
          <AnimatePresence>
            {isImpersonating && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#9a3412] px-4 py-3 text-white lg:px-8">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                      <ArrowLeftRight className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-[0.16em] text-amber-100/80">
                        Viewing client account
                      </p>
                      <p className="truncate text-sm font-medium">
                        Super Admin → {user?.agency?.agencyName ?? user?.fullName}
                        <span className="ml-2 text-amber-100/70">
                          · {user?.agency?.agencyCode ?? user?.email}
                        </span>
                      </p>
                      <p className="truncate text-[11px] text-amber-100/70">
                        Acting as {roleLabel(user?.roleCode)} · {user?.email}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSwitchBackOpen(true)}
                  >
                    Switch back to Super Admin
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-xl">
            <div className="flex h-[72px] items-center justify-between px-4 lg:px-8">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMobileOpen(true)}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] md:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    {pageMeta.crumb}
                  </p>
                  <p className="font-display text-xl text-[var(--text-primary)]">{pageMeta.title}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isImpersonating && (
                  <span className="hidden rounded-full bg-[var(--accent-amber-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent-amber)] sm:inline-flex">
                    Client session
                  </span>
                )}
                <button
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                </button>
                <div className="relative">
                  <button
                    onClick={() => setMenuOpen((v) => !v)}
                    className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pl-1.5 pr-3"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-xs font-semibold text-[var(--brand-primary)]">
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
                    <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-soft)]">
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
            </div>
          </header>
        </div>

        <main className="flex-1 px-4 py-7 lg:px-8">{children}</main>
      </div>

      <Modal open={switchBackOpen} onClose={() => setSwitchBackOpen(false)}>
        <div className="bg-[#13261e] px-6 py-5 text-stone-100">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">
            Leave client session
          </p>
          <h2 className="font-display mt-1 text-2xl">Return to Super Admin</h2>
          <p className="mt-2 text-sm text-emerald-100/70">
            You will leave {user?.agency?.agencyName ?? 'this client'} and go back to the platform overview.
          </p>
        </div>
        <div className="flex justify-end gap-2 px-6 py-5">
          <Button variant="secondary" onClick={() => setSwitchBackOpen(false)}>
            Keep viewing client
          </Button>
          <Button variant="amber" loading={switchingBack} onClick={handleSwitchBack}>
            Switch back
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function NavGroup({
  label,
  collapsed,
  pathname,
  items,
}: {
  label: string;
  collapsed: boolean;
  pathname: string;
  items: typeof PORTAL_NAV_ITEMS;
}) {
  return (
    <div>
      {!collapsed && (
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-100/40">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.key}
              href={item.href}
              title={item.label}
              className={`relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition ${
                collapsed ? 'justify-center' : ''
              } ${active ? 'text-white' : 'text-stone-300 hover:text-white'}`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-emerald-400/15 ring-1 ring-emerald-300/20"
                />
              )}
              <Icon className={`relative z-10 h-4 w-4 ${active ? 'text-amber-300' : 'text-stone-400'}`} />
              {!collapsed && <span className="relative z-10">{item.label}</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
