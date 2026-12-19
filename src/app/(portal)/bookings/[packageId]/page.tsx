'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { cn } from '@/core/utils/cn';
import { BookSeatsDrawer, CancelBookingModal, EditBookingDrawer, RecordPaymentDrawer, ViewBookingDrawer, type BookingDraft } from '@/features/bookings/booking-panels';
import { BookingTable } from '@/features/bookings/booking-table';
import { bookingsService, type BookingRecord, type SeatView } from '@/features/bookings/bookings.service';
import { SeatMap } from '@/features/bookings/seat-map';
import { formatDateOnly, formatInr } from '@/features/packages/package-math';

function messageFrom(error: unknown, fallback: string) {
  return error instanceof ApiClientError ? error.message : fallback;
}

export default function BookingWorkspacePage() {
  const params = useParams<{ packageId: string }>();
  const packageId = Array.isArray(params.packageId) ? params.packageId[0] : params.packageId;
  const { isSuperAdmin, can } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<number[]>([]);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [occupiedHint, setOccupiedHint] = useState<string | null>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<BookingRecord | null>(null);
  const [editing, setEditing] = useState<BookingRecord | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [paying, setPaying] = useState<BookingRecord | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<BookingRecord | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const workspaceQuery = useQuery({
    queryKey: ['booking-workspace', packageId],
    queryFn: () => bookingsService.workspace(packageId),
    enabled: Boolean(packageId) && !isSuperAdmin && can('manage_bookings', 'read'),
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['booking-workspace', packageId] }),
      queryClient.invalidateQueries({ queryKey: ['bookings-overview'] }),
    ]);
  };

  const trip = workspaceQuery.data;

  useEffect(() => {
    if (!trip) return;
    const available = new Set(trip.seats.filter((seat) => seat.state === 'AVAILABLE').map((seat) => seat.seatNumber));
    setSelected((current) => current.filter((seat) => available.has(seat)));
  }, [trip]);

  const createMutation = useMutation({
    mutationFn: (draft: BookingDraft) =>
      bookingsService.create(packageId, {
        customerName: draft.customerName,
        mobile: draft.mobile,
        email: draft.email || undefined,
        emergencyContact: draft.emergencyContact || undefined,
        seats: draft.passengers,
        amountReceived: draft.amountReceived,
      }),
    onSuccess: async (booking) => {
      setBookOpen(false);
      setBookError(null);
      setSelected([]);
      setNotice({ tone: 'success', text: `Booking saved for ${booking.customerName}.` });
      await refresh();
    },
    onError: async (error) => {
      setBookError(messageFrom(error, 'Could not save the booking.'));
      await refresh();
    },
  });

  const editMutation = useMutation({
    mutationFn: (draft: Omit<BookingDraft, 'amountReceived'>) =>
      bookingsService.update(editing!._id, {
        customerName: draft.customerName,
        mobile: draft.mobile,
        email: draft.email || undefined,
        emergencyContact: draft.emergencyContact || undefined,
        passengers: draft.passengers,
      }),
    onSuccess: async () => {
      setEditing(null);
      setEditError(null);
      setNotice({ tone: 'success', text: 'Booking updated.' });
      await refresh();
    },
    onError: (error) => setEditError(messageFrom(error, 'Could not update the booking.')),
  });

  const payMutation = useMutation({
    mutationFn: (payload: { amount: number; date: string; note: string }) =>
      bookingsService.recordPayment(paying!._id, payload),
    onSuccess: async () => {
      setPaying(null);
      setPayError(null);
      setNotice({ tone: 'success', text: 'Payment recorded.' });
      await refresh();
    },
    onError: (error) => setPayError(messageFrom(error, 'Could not record the payment.')),
  });

  const cancelMutation = useMutation({
    mutationFn: (refundAmount?: number) => bookingsService.cancel(cancelling!._id, { refundAmount }),
    onSuccess: async (booking) => {
      setCancelling(null);
      setCancelError(null);
      setNotice({
        tone: 'success',
        text: booking.refund ? 'Booking cancelled. Refund initiated.' : 'Booking cancelled. Seats are available again.',
      });
      await refresh();
    },
    onError: (error) => setCancelError(messageFrom(error, 'Could not cancel the booking.')),
  });

  const refundMutation = useMutation({
    mutationFn: () => bookingsService.markRefunded(refunding!._id),
    onSuccess: async () => {
      setRefunding(null);
      setNotice({ tone: 'success', text: 'Refund marked as completed.' });
      await refresh();
    },
    onError: (error) => {
      setRefunding(null);
      setNotice({ tone: 'error', text: messageFrom(error, 'Could not mark the refund as completed.') });
    },
  });

  if (isSuperAdmin) return null;

  const toggleSeat = (seatNumber: number) => {
    setOccupiedHint(null);
    setSelected((current) =>
      current.includes(seatNumber) ? current.filter((seat) => seat !== seatNumber) : [...current, seatNumber],
    );
  };

  const showOccupied = (seat: SeatView) => {
    setOccupiedHint(seat.customerName ? `Seat ${seat.seatNumber} · ${seat.customerName}` : `Seat ${seat.seatNumber} is taken`);
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <Link href="/bookings" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowLeft className="h-4 w-4" /> Bookings
        </Link>

        {!can('manage_bookings', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to bookings.</p>
        ) : workspaceQuery.isLoading ? (
          <p className="text-sm text-[var(--text-secondary)]">Loading seats...</p>
        ) : workspaceQuery.isError || !trip ? (
          <p className="text-sm text-[var(--danger)]">
            {workspaceQuery.error instanceof ApiClientError ? workspaceQuery.error.message : 'Package not found.'}
          </p>
        ) : (
          <>
            <PageHeader
              eyebrow={trip.package.destination}
              title={trip.package.name}
              description={`${formatDateOnly(trip.package.departureDate)} · ${formatInr(trip.package.sellingPricePerSeat)} per seat`}
              actions={
                can('manage_bookings', 'add') ? (
                  <Button disabled={selected.length === 0} onClick={() => { setBookError(null); setBookOpen(true); }}>
                    Book selected seats{selected.length ? ` (${selected.length})` : ''}
                  </Button>
                ) : undefined
              }
            />

            {notice && (
              <div className={cn(
                'rounded-2xl px-4 py-3 text-sm',
                notice.tone === 'success' ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)]' : 'bg-[var(--danger-soft)] text-[var(--danger)]',
              )}>
                {notice.text}
              </div>
            )}

            <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <Count label="Total" value={trip.counts.total} />
                <Count label="Available" value={trip.counts.available} />
                <Count label="Booked" value={trip.counts.booked} />
              </div>
              <SeatMap seats={trip.seats} selected={selected} onToggle={toggleSeat} onOccupied={showOccupied} />
              {occupiedHint && <p className="text-sm text-[var(--text-secondary)]">{occupiedHint}</p>}
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-xl">Bookings</h2>
              <BookingTable
                bookings={trip.bookings}
                canEdit={can('manage_bookings', 'edit')}
                canCancel={can('manage_bookings', 'delete')}
                onView={setViewing}
                onEdit={(booking) => { setEditError(null); setEditing(booking); }}
                onPay={(booking) => { setPayError(null); setPaying(booking); }}
                onCancel={(booking) => { setCancelError(null); setCancelling(booking); }}
                onRefund={setRefunding}
              />
            </section>

            <BookSeatsDrawer
              open={bookOpen}
              seats={selected}
              pricePerSeat={trip.package.sellingPricePerSeat}
              loading={createMutation.isPending}
              error={bookError}
              onClose={() => setBookOpen(false)}
              onSubmit={(draft) => createMutation.mutate(draft)}
            />
            <ViewBookingDrawer booking={viewing} onClose={() => setViewing(null)} />
            <EditBookingDrawer
              booking={editing}
              loading={editMutation.isPending}
              error={editError}
              onClose={() => setEditing(null)}
              onSubmit={(draft) => editMutation.mutate(draft)}
            />
            <RecordPaymentDrawer
              booking={paying}
              loading={payMutation.isPending}
              error={payError}
              onClose={() => setPaying(null)}
              onSubmit={(payload) => payMutation.mutate(payload)}
            />
            <CancelBookingModal
              booking={cancelling}
              loading={cancelMutation.isPending}
              error={cancelError}
              onClose={() => setCancelling(null)}
              onConfirm={(refundAmount) => cancelMutation.mutate(refundAmount)}
            />
            <ConfirmDialog
              open={Boolean(refunding)}
              title="Mark refunded"
              description={refunding ? `Confirm that ${formatInr(refunding.refund?.amount ?? 0)} has been refunded to ${refunding.customerName}.` : ''}
              confirmLabel="Mark refunded"
              loading={refundMutation.isPending}
              onClose={() => setRefunding(null)}
              onConfirm={() => refundMutation.mutate()}
            />
          </>
        )}
      </div>
    </PageTransition>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <p>
      <span className="text-[var(--text-muted)]">{label}</span>{' '}
      <span className="font-medium">{value}</span>
    </p>
  );
}
