'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  Building2,
  IndianRupee,
  Map as MapIcon,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { PackageCard } from '@/components/packages/package-card';
import { AnimatedCard, PageTransition } from '@/components/motion/primitives';
import { ActionMenu } from '@/components/ui/action-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Can } from '@/core/auth/can.component';
import { useAuth } from '@/core/auth/auth.provider';
import { displayFirstName, formatDate, greetingForNow, initials } from '@/core/utils/greeting';
import { businessTypeLabel, roleLabel } from '@/core/utils/modules';
import { agenciesService } from '@/features/agencies/agencies.service';
import { useAgencyActions } from '@/features/agencies/use-agency-actions';
import { bookingsService } from '@/features/bookings/bookings.service';
import { formatDateOnly, formatInr } from '@/features/packages/package-math';
import { packagesService } from '@/features/packages/packages.service';
import { rolesService } from '@/features/roles/roles.service';
import { usersService } from '@/features/users/users.service';

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
}) {
  return (
    <div className="tz-stat glass">
      <p className="tz-stat-label">
        <span className="tz-stat-icon">{icon}</span>
        {label}
      </p>
      <p className="tz-stat-value">{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user, isSuperAdmin, isImpersonating, access, can } = useAuth();
  const agencyActions = useAgencyActions();

  const agenciesQuery = useQuery({
    queryKey: ['agencies', 'overview'],
    queryFn: () => agenciesService.list({ page: 1, limit: 50 }),
    enabled: isSuperAdmin,
  });

  const rolesQuery = useQuery({
    queryKey: ['roles', 'list'],
    queryFn: () => rolesService.list(),
    enabled: isSuperAdmin,
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'overview'],
    queryFn: () => usersService.list({ page: 1, limit: 8 }),
    enabled: !isSuperAdmin && Boolean(access.manage_users?.actions.includes('read')),
  });

  const packagesQuery = useQuery({
    queryKey: ['packages', 'home'],
    queryFn: () => packagesService.list({ page: 1, limit: 50 }),
    enabled: !isSuperAdmin && can('manage_packages', 'read'),
  });

  const summaryQuery = useQuery({
    queryKey: ['packages', 'summary'],
    queryFn: () => packagesService.summary(),
    enabled: !isSuperAdmin && can('manage_packages', 'read'),
  });

  const bookingsQuery = useQuery({
    queryKey: ['bookings-overview'],
    queryFn: () => bookingsService.overview(),
    enabled: !isSuperAdmin && can('manage_bookings', 'read'),
  });

  const agencies = agenciesQuery.data?.items ?? [];
  const totalAgencies = agenciesQuery.data?.meta.total ?? 0;
  const activeCount = agencies.filter((a) => a.status === 'ACTIVE').length;
  const attentionCount = agencies.filter((a) => a.status !== 'ACTIVE').length;
  const latestAgency = agencies[0];

  if (isSuperAdmin) {
    return (
      <PageTransition>
        <div className="space-y-6">
          <section className="tz-hero">
            <p className="tz-eyebrow">Platform overview</p>
            <h1 className="tz-hero-title font-display">
              {greetingForNow()}, {displayFirstName(user?.fullName)}.
            </h1>
            <p className="tz-hero-copy mb-5 max-w-2xl text-sm leading-relaxed">
              Onboard travel clients, give them an email login, and switch into their workspace only when you need to support them.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/agencies/new">
                <Button>Onboard agency</Button>
              </Link>
              <Link href="/agencies">
                <Button variant="secondary">View agencies</Button>
              </Link>
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Agencies onboarded"
              value={agenciesQuery.isLoading ? '—' : totalAgencies}
              icon={<Building2 className="h-3.5 w-3.5" />}
            />
            <StatCard
              label="Active clients"
              value={agenciesQuery.isLoading ? '—' : activeCount}
              icon={<Sparkles className="h-3.5 w-3.5" />}
            />
            <StatCard
              label="Needs attention"
              value={agenciesQuery.isLoading ? '—' : attentionCount}
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
            />
            <StatCard
              label="Staff roles"
              value={rolesQuery.data?.length ?? '—'}
              icon={<Users className="h-3.5 w-3.5" />}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.45fr_0.85fr]">
            <AnimatedCard delay={0.16} className="p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl">Recent agencies</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Open a client for full details, or switch into their portal.
                  </p>
                </div>
                <Link href="/agencies">
                  <Button variant="ghost" size="sm">View all</Button>
                </Link>
              </div>
              <div className="space-y-3">
                {agencies.length ? (
                  agencies.slice(0, 6).map((agency) => {
                    const city = [agency.address?.city, agency.address?.state]
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <div
                        key={agency._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] px-4 py-3.5"
                      >
                        <button
                          type="button"
                          onClick={() => agencyActions.openView(agency)}
                          className="flex min-w-0 items-center gap-3 text-left"
                        >
                          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-sm font-semibold text-[var(--brand-primary)]">
                            {initials(agency.agencyName)}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{agency.agencyName}</span>
                            <span className="mt-0.5 block truncate text-xs text-[var(--text-muted)]">
                              {agency.agencyCode} · {businessTypeLabel(agency.businessType)}
                              {city ? ` · ${city}` : ''}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-[var(--text-secondary)]">
                              {agency.email} · {agency.phone} · joined {formatDate(agency.createdAt)}
                            </span>
                          </span>
                        </button>
                        <div className="flex items-center gap-2">
                          <Badge tone={agency.status === 'ACTIVE' ? 'emerald' : 'danger'}>
                            {agency.status}
                          </Badge>
                          <ActionMenu items={agencyActions.itemsFor(agency)} />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-2xl bg-[var(--bg-subtle)] px-5 py-10 text-center">
                    <Building2 className="mx-auto h-6 w-6 text-[var(--brand-primary)]" />
                    <p className="mt-3 text-sm font-medium">No agencies yet</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Onboard the first travel client to get started.
                    </p>
                    <Link href="/agencies/new" className="mt-4 inline-flex">
                      <Button size="sm">Onboard agency</Button>
                    </Link>
                  </div>
                )}
              </div>
            </AnimatedCard>

            <div className="space-y-5">
              <AnimatedCard delay={0.2} className="p-6">
                <h2 className="font-display text-xl">Workspace snapshot</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[var(--text-secondary)]">Latest onboard</dt>
                    <dd className="font-medium">{latestAgency?.agencyName ?? '—'}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[var(--text-secondary)]">Joined</dt>
                    <dd>{formatDate(latestAgency?.createdAt)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[var(--text-secondary)]">Default modules</dt>
                    <dd>{latestAgency?.enabledModules.length ?? 8} enabled</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[var(--text-secondary)]">Support mode</dt>
                    <dd>Switch into owner view</dd>
                  </div>
                </dl>
              </AnimatedCard>

              <AnimatedCard delay={0.24} className="p-6">
                <h2 className="font-display text-xl">How this workspace works</h2>
                <ol className="mt-4 space-y-4">
                  {[
                    ['1', 'Onboard the agency', 'Capture business, address, GST/PAN and owner email login.'],
                    ['2', 'Client signs in', 'The owner uses that email and password. Staff come later.'],
                    ['3', 'Agency adds staff', 'Owner or admin creates team users and assigns roles.'],
                    ['4', 'Switch if needed', 'Enter the client portal, then switch back to Super Admin.'],
                  ].map(([n, title, copy]) => (
                    <li key={n} className="flex gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-semibold text-[var(--brand-primary)]">
                        {n}
                      </span>
                      <span>
                        <span className="block text-sm font-medium">{title}</span>
                        <span className="block text-xs text-[var(--text-secondary)]">{copy}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </AnimatedCard>
            </div>
          </div>
        </div>
        {agencyActions.dialogs}
      </PageTransition>
    );
  }

  const agency = user?.agency;
  const team = usersQuery.data?.items ?? [];
  const packages = packagesQuery.data?.items ?? [];
  const bookings = bookingsQuery.data ?? [];
  const bookingById = new Map(bookings.map((item) => [item._id, item]));
  const today = new Date().toISOString().slice(0, 10);
  const summary = summaryQuery.data;
  const summaryReady = Boolean(summary) && !summaryQuery.isLoading;
  const recentPackages = [...packages].slice(0, 3);
  const upcoming = packages
    .filter((pkg) => pkg.departureDate.slice(0, 10) >= today)
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate))
    .slice(0, 5);
  const completed = packages
    .filter((pkg) => pkg.returnDate.slice(0, 10) < today)
    .slice(0, 5);

  return (
    <PageTransition>
      <div className="space-y-6">
        <section className="tz-hero">
          <p className="tz-eyebrow">{isImpersonating ? 'Client workspace' : 'Welcome back'}</p>
          <h1 className="tz-hero-title font-display">
            {greetingForNow()}, {displayFirstName(user?.fullName)}.
          </h1>
          <p className="tz-hero-copy mb-5 text-sm">Your business at a glance.</p>
          <div className="flex flex-wrap gap-3">
            <Can module="manage_packages" action="add">
              <Link href="/packages/new">
                <Button>
                  <Plus className="h-4 w-4" /> Create Package
                </Button>
              </Link>
            </Can>
            {access.manage_users?.actions.includes('read') && (
              <Link href="/users">
                <Button variant="secondary">
                  Manage team <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Revenue collected"
            value={summaryReady ? formatInr(summary!.revenueCollected) : '—'}
            icon={<IndianRupee className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Customers served"
            value={summaryReady ? summary!.customersServed : '—'}
            icon={<Users className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Actual profit"
            value={summaryReady ? formatInr(summary!.actualProfit) : '—'}
            icon={<Sparkles className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Profit margin"
            value={
              summaryReady
                ? summary!.profitMargin == null
                  ? '—'
                  : `${summary!.profitMargin}%`
                : '—'
            }
            icon={<MapIcon className="h-3.5 w-3.5" />}
          />
        </div>

        <AnimatedCard className="p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-xl">Recent packages</h2>
            <Link href="/packages">
              <Button variant="ghost" size="sm">View all</Button>
            </Link>
          </div>
          {packagesQuery.isLoading ? (
            <div className="grid gap-4 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-56 animate-pulse rounded-[20px] bg-[var(--bg-subtle)]" />
              ))}
            </div>
          ) : recentPackages.length ? (
            <div className="grid gap-4 md:grid-cols-3">
              {recentPackages.map((pkg) => {
                const booking = bookingById.get(pkg._id);
                return (
                  <PackageCard
                    key={pkg._id}
                    href={`/packages/${pkg._id}`}
                    name={pkg.name}
                    destination={pkg.destination}
                    days={pkg.days}
                    nights={pkg.nights}
                    departureDate={pkg.departureDate}
                    returnDate={pkg.returnDate}
                    totalSeats={pkg.totalSeats}
                    availableSeats={booking?.availableSeats}
                    bookedSeats={booking?.bookedSeats}
                    price={pkg.sellingPricePerSeat}
                  />
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-[var(--text-muted)]">
              No packages yet. Create the first trip to see it here.
            </p>
          )}
        </AnimatedCard>

        <div className="grid gap-5 lg:grid-cols-2">
          <AnimatedCard className="p-6">
            <h2 className="font-display text-xl">Upcoming trips</h2>
            <div className="mt-4 space-y-2">
              {upcoming.length ? (
                upcoming.map((pkg) => (
                  <Link
                    key={pkg._id}
                    href={`/packages/${pkg._id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl px-1 py-2 text-sm hover:bg-[var(--bg-subtle)]"
                  >
                    <span>{pkg.name}</span>
                    <span className="text-[var(--text-secondary)]">{formatDateOnly(pkg.departureDate)}</span>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No upcoming trips.</p>
              )}
            </div>
          </AnimatedCard>

          <AnimatedCard className="p-6">
            <h2 className="font-display text-xl">Recently completed</h2>
            <div className="mt-4 space-y-2">
              {completed.length ? (
                completed.map((pkg) => (
                  <Link
                    key={pkg._id}
                    href={`/packages/${pkg._id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl px-1 py-2 text-sm hover:bg-[var(--bg-subtle)]"
                  >
                    <span>{pkg.name}</span>
                    <span className="text-[var(--text-secondary)]">
                      {bookingById.get(pkg._id)?.bookedSeats ?? 0} travellers
                    </span>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-[var(--text-muted)]">None yet.</p>
              )}
            </div>
          </AnimatedCard>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
          <AnimatedCard delay={0.16} className="p-6">
            <h2 className="font-display text-xl">Agency details</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {agency?.agencyName ?? 'Your agency'} · {agency?.agencyCode ?? 'Workspace'} · {businessTypeLabel(agency?.businessType)} · {roleLabel(user?.roleCode)}
            </p>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Detail label="Legal name" value={agency?.legalName || agency?.agencyName || '—'} />
              <Detail label="Agency email" value={agency?.email || '—'} />
              <Detail label="Phone" value={agency?.phone || user?.phone || '—'} />
              <Detail label="Website" value={agency?.website || '—'} />
              <Detail label="GST" value={agency?.gstNumber || '—'} />
              <Detail label="PAN" value={agency?.panNumber || '—'} />
              <Detail label="Timezone" value={agency?.timezone || 'Asia/Kolkata'} />
              <Detail
                label="Address"
                value={
                  [agency?.address?.line1, agency?.address?.city, agency?.address?.state, agency?.address?.pincode]
                    .filter(Boolean)
                    .join(', ') || '—'
                }
              />
            </dl>
          </AnimatedCard>

          <AnimatedCard delay={0.2} className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl">Team snapshot</h2>
              <Link href="/users">
                <Button variant="ghost" size="sm">Open team</Button>
              </Link>
            </div>
            <div className="space-y-2">
              {team.length ? (
                team.map((member) => (
                  <div key={member._id} className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-xs font-semibold text-[var(--brand-primary)]">
                        {initials(member.fullName)}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{member.fullName}</p>
                        <p className="text-xs text-[var(--text-muted)]">{member.email}</p>
                      </div>
                    </div>
                    <Badge tone="amber">{roleLabel(member.roleCode)}</Badge>
                  </div>
                ))
              ) : (
                <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                  No staff yet. Add the first team member from Team.
                </p>
              )}
            </div>
          </AnimatedCard>
        </div>
      </div>
    </PageTransition>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{label}</dt>
      <dd className="mt-1 text-sm text-[var(--text-primary)]">{value}</dd>
    </div>
  );
}
