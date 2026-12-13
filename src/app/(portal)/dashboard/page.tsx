'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  Building2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { AnimatedCard, PageTransition } from '@/components/motion/primitives';
import { ActionMenu } from '@/components/ui/action-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/core/auth/auth.provider';
import { displayFirstName, formatDate, greetingForNow, initials } from '@/core/utils/greeting';
import { businessTypeLabel, roleLabel } from '@/core/utils/modules';
import { agenciesService } from '@/features/agencies/agencies.service';
import { useAgencyActions } from '@/features/agencies/use-agency-actions';
import { rolesService } from '@/features/roles/roles.service';
import { usersService } from '@/features/users/users.service';

function StatCard({
  label,
  value,
  hint,
  delay = 0,
  icon,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  hint: string;
  delay?: number;
  icon: ReactNode;
  tone?: 'default' | 'brand' | 'amber';
}) {
  const valueClass =
    tone === 'brand'
      ? 'text-[var(--brand-primary)]'
      : tone === 'amber'
        ? 'text-[var(--accent-amber-strong)]'
        : 'text-[var(--text-primary)]';

  return (
    <AnimatedCard delay={delay}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-[var(--text-secondary)]">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--brand-primary)]">
          {icon}
        </span>
      </div>
      <p className={`font-display mt-3 text-4xl ${valueClass}`}>{value}</p>
      <p className="mt-2 text-xs text-[var(--text-muted)]">{hint}</p>
    </AnimatedCard>
  );
}

export default function DashboardPage() {
  const { user, isSuperAdmin, isImpersonating, access } = useAuth();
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

  const agencies = agenciesQuery.data?.items ?? [];
  const totalAgencies = agenciesQuery.data?.meta.total ?? 0;
  const activeCount = agencies.filter((a) => a.status === 'ACTIVE').length;
  const attentionCount = agencies.filter((a) => a.status !== 'ACTIVE').length;
  const latestAgency = agencies[0];

  if (isSuperAdmin) {
    return (
      <PageTransition>
        <div className="space-y-6">
          <section className="relative overflow-hidden rounded-[28px] bg-[#13261e] px-6 py-8 text-stone-100 shadow-[var(--shadow-soft)] lg:px-8">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-amber-400/15 blur-3xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                  Platform overview
                </p>
                <h1 className="font-display mt-2 text-4xl tracking-tight">
                  {greetingForNow()}, {displayFirstName(user?.fullName)}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-emerald-100/75">
                  Onboard travel clients, give them an email login, and switch into their workspace only when you need to support them.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/agencies/new">
                  <Button variant="amber">Onboard agency</Button>
                </Link>
                <Link href="/agencies">
                  <Button className="border-white/15 bg-white text-stone-900 hover:bg-stone-100">
                    View agencies
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Agencies onboarded"
              value={agenciesQuery.isLoading ? '—' : totalAgencies}
              hint="Each client has one owner login"
              icon={<Building2 className="h-4 w-4" />}
            />
            <StatCard
              label="Active clients"
              value={agenciesQuery.isLoading ? '—' : activeCount}
              hint="Ready for owner sign-in"
              icon={<Sparkles className="h-4 w-4" />}
              tone="brand"
              delay={0.04}
            />
            <StatCard
              label="Needs attention"
              value={agenciesQuery.isLoading ? '—' : attentionCount}
              hint="Suspended or inactive agencies"
              icon={<ShieldCheck className="h-4 w-4" />}
              tone="amber"
              delay={0.08}
            />
            <StatCard
              label="Staff roles"
              value={rolesQuery.data?.length ?? '—'}
              hint="Assigned later by the agency owner"
              icon={<Users className="h-4 w-4" />}
              delay={0.12}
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
  const city = [agency?.address?.city, agency?.address?.state].filter(Boolean).join(', ');
  const address = [agency?.address?.line1, city, agency?.address?.pincode]
    .filter(Boolean)
    .join(', ');

  return (
    <PageTransition>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-8 shadow-[var(--shadow-soft)] lg:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-amber-strong)]">
                {isImpersonating ? 'Client workspace' : 'Agency overview'}
              </p>
              <h1 className="font-display mt-2 text-4xl tracking-tight">
                {agency?.agencyName ?? 'Your agency'}
              </h1>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {agency?.agencyCode ?? 'Workspace'} · {businessTypeLabel(agency?.businessType)} · signed in as {user?.fullName}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone={agency?.status === 'ACTIVE' ? 'emerald' : 'danger'}>
                  {agency?.status ?? 'ACTIVE'}
                </Badge>
                <Badge tone="amber">{roleLabel(user?.roleCode)}</Badge>
                {city && (
                  <Badge tone="stone">
                    <MapPin className="mr-1 h-3 w-3" />
                    {city}
                  </Badge>
                )}
              </div>
            </div>
            {access.manage_users?.actions.includes('read') && (
              <Link href="/users">
                <Button>
                  Manage team <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="Team members"
            value={usersQuery.data?.meta.total ?? '—'}
            hint="Staff created by this agency"
            icon={<Users className="h-4 w-4" />}
          />
          <StatCard
            label="Your access"
            value={roleLabel(user?.roleCode)}
            hint="Permissions come from this role"
            icon={<ShieldCheck className="h-4 w-4" />}
            tone="brand"
            delay={0.04}
          />
          <StatCard
            label="Agency status"
            value={agency?.status ?? 'ACTIVE'}
            hint={agency?.currency ? `${agency.currency} · ${agency.timezone ?? 'Asia/Kolkata'}` : 'Workspace is ready'}
            icon={<Building2 className="h-4 w-4" />}
            delay={0.08}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
          <AnimatedCard delay={0.16} className="p-6">
            <h2 className="font-display text-xl">Agency details</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Detail label="Legal name" value={agency?.legalName || agency?.agencyName || '—'} />
              <Detail label="Agency email" value={agency?.email || '—'} />
              <Detail label="Phone" value={agency?.phone || user?.phone || '—'} />
              <Detail label="Website" value={agency?.website || '—'} />
              <Detail label="GST" value={agency?.gstNumber || '—'} />
              <Detail label="PAN" value={agency?.panNumber || '—'} />
              <Detail label="Timezone" value={agency?.timezone || 'Asia/Kolkata'} />
              <Detail label="Address" value={address || '—'} />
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
