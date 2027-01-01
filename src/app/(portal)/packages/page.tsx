'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { PackageCard } from '@/components/packages/package-card';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { Can } from '@/core/auth/can.component';
import { bookingsService } from '@/features/bookings/bookings.service';
import { PackageRecord, packagesService } from '@/features/packages/packages.service';

export default function PackagesPage() {
  const { isSuperAdmin, user, can } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<PackageRecord | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const packagesQuery = useQuery({
    queryKey: ['packages', page],
    queryFn: () => packagesService.list({ page, limit: 10 }),
    enabled: !isSuperAdmin && can('manage_packages', 'read'),
  });

  const bookingsQuery = useQuery({
    queryKey: ['bookings-overview'],
    queryFn: () => bookingsService.overview(),
    enabled: !isSuperAdmin && can('manage_bookings', 'read'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => packagesService.remove(pendingDelete!._id),
    onSuccess: async () => {
      setPendingDelete(null);
      setDeleteError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['packages'] }),
        queryClient.invalidateQueries({ queryKey: ['bookings-overview'] }),
      ]);
    },
    onError: (err) => {
      setDeleteError(err instanceof ApiClientError ? err.message : 'Could not delete the package.');
    },
  });

  if (isSuperAdmin) return null;

  const items = packagesQuery.data?.items ?? [];
  const bookingById = new Map((bookingsQuery.data ?? []).map((item) => [item._id, item]));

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
          <div className="glass rounded-[20px] px-6 py-14 text-center">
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
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {packagesQuery.isLoading
                ? Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-64 animate-pulse rounded-[20px] bg-[var(--bg-subtle)]"
                    />
                  ))
                : items.map((row) => {
                    const booking = bookingById.get(row._id);
                    return (
                      <PackageCard
                        key={row._id}
                        href={`/packages/${row._id}`}
                        name={row.name}
                        destination={row.destination}
                        days={row.days}
                        nights={row.nights}
                        departureDate={row.departureDate}
                        returnDate={row.returnDate}
                        totalSeats={row.totalSeats}
                        availableSeats={booking?.availableSeats}
                        bookedSeats={booking?.bookedSeats}
                        price={row.sellingPricePerSeat}
                        financeStatus={row.financeStatus}
                        onDelete={
                          can('manage_packages', 'delete') && row.financeStatus !== 'IN_FINANCE' && row.financeStatus !== 'SETTLED'
                            ? () => {
                                setDeleteError(null);
                                setPendingDelete(row);
                              }
                            : undefined
                        }
                      />
                    );
                  })}
            </div>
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
          </>
        )}

        {deleteError && <p className="text-sm text-[var(--danger)]">{deleteError}</p>}

        <ConfirmDialog
          open={Boolean(pendingDelete)}
          title="Delete package"
          description={
            deleteError
              ? deleteError
              : `${pendingDelete?.name ?? 'This package'} and any bookings on it will be removed.`
          }
          confirmLabel="Delete package"
          loading={deleteMutation.isPending}
          onClose={() => {
            setPendingDelete(null);
            setDeleteError(null);
          }}
          onConfirm={() => deleteMutation.mutate()}
        />
      </div>
    </PageTransition>
  );
}
