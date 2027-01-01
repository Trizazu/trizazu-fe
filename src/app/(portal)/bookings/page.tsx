'use client';

import { useQuery } from '@tanstack/react-query';
import { Ticket } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { DestinationArt } from '@/components/brand/destination-art';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { formatDateOnly, formatInr } from '@/features/packages/package-math';
import { bookingsService } from '@/features/bookings/bookings.service';

export default function BookingsPage() {
  const { isSuperAdmin, user, can } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const overviewQuery = useQuery({
    queryKey: ['bookings-overview'],
    queryFn: () => bookingsService.overview(),
    enabled: !isSuperAdmin && can('manage_bookings', 'read'),
  });

  if (isSuperAdmin) return null;

  const packages = overviewQuery.data ?? [];

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow={user?.agency?.agencyName ?? 'Workspace'}
          title="Bookings"
          description="Every package is here with the seats you set when you created it. Open one to record bookings by hand."
        />

        {!can('manage_bookings', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to bookings.</p>
        ) : overviewQuery.isLoading ? (
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-40 animate-pulse rounded-3xl bg-[var(--bg-subtle)]" />
            ))}
          </div>
        ) : overviewQuery.isError ? (
          <p className="text-sm text-[var(--danger)]">
            {overviewQuery.error instanceof ApiClientError ? overviewQuery.error.message : 'Could not load bookings.'}
          </p>
        ) : packages.length === 0 ? (
          <div className="glass rounded-[20px] px-6 py-14 text-center">
            <Ticket className="mx-auto h-6 w-6 text-[var(--brand-primary)]" />
            <p className="mt-3 text-sm font-medium">No packages yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Create a package first. It will show up here with its seats.</p>
            <Link href="/packages" className="mt-4 inline-flex text-sm font-medium text-[var(--brand-primary)]">
              Go to Packages
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {packages.map((pkg) => {
              const occupancy = pkg.totalSeats > 0 ? (pkg.bookedSeats / pkg.totalSeats) * 100 : 0;
              return (
                <Link
                  key={pkg._id}
                  href={`/bookings/${pkg._id}`}
                  className="tz-pcard glass block overflow-hidden"
                >
                  <DestinationArt destination={pkg.destination} height={110} />
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="tz-eyebrow">{pkg.destination}</p>
                        <p className="font-display mt-1 text-lg">{pkg.name}</p>
                      </div>
                      <p className="text-sm font-medium">{formatInr(pkg.sellingPricePerSeat)}</p>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                      <Stat label="Departure" value={formatDateOnly(pkg.departureDate)} />
                      <Stat label="Total seats" value={String(pkg.totalSeats)} />
                      <Stat label="Booked" value={String(pkg.bookedSeats)} />
                      <Stat label="Available" value={String(pkg.availableSeats)} />
                      <Stat label="Price / seat" value={formatInr(pkg.sellingPricePerSeat)} />
                      <Stat label="Revenue collected" value={formatInr(pkg.revenueCollected)} />
                    </dl>
                    <div className="tz-pbar mt-4">
                      <i style={{ width: `${occupancy}%` }} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </PageTransition>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{label}</dt>
      <dd className="mt-1 text-sm">{value}</dd>
    </div>
  );
}
