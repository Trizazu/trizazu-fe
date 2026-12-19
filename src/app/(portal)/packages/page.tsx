'use client';

import { useQuery } from '@tanstack/react-query';
import { Package, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ColumnDef, DataTable } from '@/components/data-table/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { Can } from '@/core/auth/can.component';
import { durationLabel, formatDateOnly, formatInr } from '@/features/packages/package-math';
import { PackageRecord, packagesService } from '@/features/packages/packages.service';

export default function PackagesPage() {
  const { isSuperAdmin, user, can } = useAuth();
  const router = useRouter();
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const packagesQuery = useQuery({
    queryKey: ['packages', page],
    queryFn: () => packagesService.list({ page, limit: 10 }),
    enabled: !isSuperAdmin && can('manage_packages', 'read'),
  });

  if (isSuperAdmin) return null;

  const items = packagesQuery.data?.items ?? [];
  const columns: ColumnDef<PackageRecord>[] = [
    {
      key: 'name',
      header: 'Package name',
      render: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: 'destination',
      header: 'Destination',
      render: (row) => row.destination,
    },
    {
      key: 'duration',
      header: 'Days / nights',
      className: 'whitespace-nowrap',
      render: (row) => durationLabel(row.days, row.nights),
    },
    {
      key: 'departure',
      header: 'Departure',
      className: 'whitespace-nowrap',
      render: (row) => formatDateOnly(row.departureDate),
    },
    {
      key: 'return',
      header: 'Return',
      className: 'whitespace-nowrap',
      render: (row) => formatDateOnly(row.returnDate),
    },
    {
      key: 'seats',
      header: 'Total seats',
      className: 'whitespace-nowrap',
      render: (row) => row.totalSeats,
    },
    {
      key: 'price',
      header: 'Selling price / seat',
      className: 'whitespace-nowrap',
      render: (row) => formatInr(row.sellingPricePerSeat),
    },
  ];

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow={user?.agency?.agencyName ?? 'Workspace'}
          title="Packages"
          description="Create a trip package, then record what the trip actually costs."
          actions={
            <Can module="manage_packages" action="add">
              <Link href="/packages/new">
                <Button>
                  <Plus className="h-4 w-4" /> Create package
                </Button>
              </Link>
            </Can>
          }
        />

        {!can('manage_packages', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to packages.</p>
        ) : packagesQuery.isError ? (
          <p className="text-sm text-[var(--danger)]">
            {packagesQuery.error instanceof ApiClientError
              ? packagesQuery.error.message
              : 'Could not load packages.'}
          </p>
        ) : !packagesQuery.isLoading && items.length === 0 ? (
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-14 text-center shadow-[var(--shadow-soft)]">
            <Package className="mx-auto h-6 w-6 text-[var(--brand-primary)]" />
            <p className="mt-3 text-sm font-medium">No packages yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Create the first trip to track its price and expenses.
            </p>
            <Can module="manage_packages" action="add">
              <Link href="/packages/new" className="mt-4 inline-flex">
                <Button size="sm">
                  <Plus className="h-3.5 w-3.5" /> Create package
                </Button>
              </Link>
            </Can>
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <DataTable
                columns={columns}
                data={items}
                rowKey={(row) => row._id}
                isLoading={packagesQuery.isLoading}
                emptyMessage="No packages yet."
                page={page}
                totalPages={packagesQuery.data?.meta.totalPages ?? 1}
                onPageChange={setPage}
                onRowClick={(row) => router.push(`/packages/${row._id}`)}
              />
            </div>
            <div className="space-y-3 md:hidden">
              {packagesQuery.isLoading
                ? Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-28 animate-pulse rounded-3xl bg-[var(--bg-subtle)]"
                    />
                  ))
                : items.map((row) => (
                    <Link
                      key={row._id}
                      href={`/packages/${row._id}`}
                      className="block rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{row.name}</p>
                          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{row.destination}</p>
                        </div>
                        <p className="text-sm font-medium">{formatInr(row.sellingPricePerSeat)}</p>
                      </div>
                      <p className="mt-3 text-xs text-[var(--text-secondary)]">
                        {durationLabel(row.days, row.nights)} · {row.totalSeats} seats
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {formatDateOnly(row.departureDate)} – {formatDateOnly(row.returnDate)}
                      </p>
                    </Link>
                  ))}
              {(packagesQuery.data?.meta.totalPages ?? 1) > 1 && (
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Prev
                  </Button>
                  <span>
                    Page {page} of {packagesQuery.data?.meta.totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= (packagesQuery.data?.meta.totalPages ?? 1)}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </PageTransition>
  );
}
