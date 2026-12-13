'use client';

import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { ColumnDef, DataTable } from '@/components/data-table/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { ActionMenu } from '@/components/ui/action-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate, initials } from '@/core/utils/greeting';
import { agenciesService, AgencyRecord } from '@/features/agencies/agencies.service';
import { useAgencyActions } from '@/features/agencies/use-agency-actions';

export default function AgenciesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Loading agencies...</p>}>
      <AgenciesPageInner />
    </Suspense>
  );
}

function AgenciesPageInner() {
  const searchParams = useSearchParams();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const agencyActions = useAgencyActions();

  const agenciesQuery = useQuery({
    queryKey: ['agencies', page, search],
    queryFn: () => agenciesService.list({ page, limit: 10, search }),
  });

  const columns: ColumnDef<AgencyRecord>[] = [
    {
      key: 'agency',
      header: 'Agency',
      render: (row) => (
        <button
          type="button"
          onClick={() => agencyActions.openView(row)}
          className="flex items-center gap-3 text-left"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-xs font-semibold text-[var(--brand-primary)]">
            {initials(row.agencyName)}
          </span>
          <span>
            <span className="block font-medium">{row.agencyName}</span>
            <span className="block text-xs text-[var(--text-muted)]">
              {row.agencyCode} · {row.email}
            </span>
          </span>
        </button>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (row) => (
        <span className="text-[var(--text-secondary)]">
          {row.phone}
          {row.address?.city ? ` · ${row.address.city}` : ''}
        </span>
      ),
    },
    {
      key: 'modules',
      header: 'Modules',
      render: (row) => <Badge tone="amber">{row.enabledModules.length} enabled</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.status === 'ACTIVE' ? 'emerald' : 'danger'}>{row.status}</Badge>
      ),
    },
    {
      key: 'created',
      header: 'Onboarded',
      render: (row) => (
        <span className="text-xs text-[var(--text-muted)]">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => <ActionMenu items={agencyActions.itemsFor(row)} />,
    },
  ];

  return (
    <PageTransition>
      <div className="space-y-6">
        {searchParams.get('created') === '1' && (
          <div className="rounded-2xl border border-[var(--brand-primary)]/20 bg-[var(--brand-soft)] px-5 py-4 text-sm text-[var(--brand-primary)]">
            Agency created. The owner can now sign in with the email you set.
          </div>
        )}
        <PageHeader
          eyebrow="Platform"
          title="Agencies"
          description="Onboard travel clients with full business details and an owner email login. Staff are created later by the agency, not from this screen."
          actions={
            <Link href="/agencies/new">
              <Button>
                <Plus className="h-4 w-4" /> Onboard agency
              </Button>
            </Link>
          }
        />
        <DataTable
          columns={columns}
          data={agenciesQuery.data?.items ?? []}
          rowKey={(r) => r._id}
          isLoading={agenciesQuery.isLoading}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search agency, code, email..."
          emptyMessage="No agencies onboarded yet."
          page={page}
          totalPages={agenciesQuery.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />
      </div>
      {agencyActions.dialogs}
    </PageTransition>
  );
}
