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
import { BookSeatsDrawer, CancelBookingModal, EditBookingDrawer, HoldSeatsDrawer, RecordPaymentDrawer, ViewBookingDrawer, type BookingDraft } from '@/features/bookings/booking-panels';
import { BookingTable } from '@/features/bookings/booking-table';
import { bookingDisplayName } from '@/features/bookings/booking-math';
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
  const [holdOpen, setHoldOpen] = useState(false);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<BookingRecord | null>(null);
  const [editing, setEditing] = useState<BookingRecord | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [paying, setPaying] = useState<BookingRecord | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<BookingRecord | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState<BookingRecord | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [whatsappStatus, setWhatsappStatus] = useState<{ status: string; reason: string } | null>(null);
  const [copyingLink, setCopyingLink] = useState(false);

  const pricingQuery = useQuery({
    queryKey: ['booking-pricing', packageId, selected.length],
    queryFn: () => bookingsService.pricing(packageId, selected.length),
    enabled: Boolean(packageId) && (bookOpen || holdOpen) && selected.length > 0 && can('manage_bookings', 'read'),
  });

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const workspaceQuery = useQuery({
    queryKey: ['booking-workspace', packageId],
    queryFn: () => bookingsService.workspace(packageId),
    enabled: Boolean(packageId) && !isSuperAdmin && can('manage_bookings', 'read'),
    refetchInterval: 15000,
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['booking-workspace', packageId] }),
      queryClient.invalidateQueries({ queryKey: ['bookings-overview'] }),
    ]);
  };

  const trip = workspaceQuery.data;
  const locked = trip?.package.financeStatus === 'IN_FINANCE' || trip?.package.financeStatus === 'SETTLED';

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
        pricePerPerson: draft.pricePerPerson,
      }),
    onSuccess: async (booking) => {
      setBookOpen(false);
      setBookError(null);
      setSelected([]);
      setNotice({ tone: 'success', text: `Booking saved for ${bookingDisplayName(booking)}.` });
      await refresh();
    },
    onError: async (error) => {
      setBookError(messageFrom(error, 'Could not save the booking.'));
      await refresh();
    },
  });

  const holdMutation = useMutation({
    mutationFn: (draft: { whatsappNumber: string; pricePerPerson: number }) =>
      bookingsService.reserve(packageId, {
        whatsappNumber: draft.whatsappNumber,
        seatNumbers: selected,
        pricePerPerson: draft.pricePerPerson,
      }),
    onSuccess: async (booking) => {
      setHoldOpen(false);
      setHoldError(null);
      setSelected([]);
      setCheckoutUrl(booking.checkoutUrl ?? null);
      setWhatsappStatus(booking.whatsapp ?? null);
      setNotice({
        tone: 'success',
        text:
          booking.whatsapp?.status === 'SENT'
            ? `Seats held for ${bookingDisplayName(booking)}. The payment QR was sent on WhatsApp.`
            : `Seats held for ${bookingDisplayName(booking)}. Share the payment QR with the customer.`,
      });
      await refresh();
    },
    onError: async (error) => {
      setHoldError(messageFrom(error, 'Could not hold the selected seats.'));
      await refresh();
    },
  });

  const editMutation = useMutation({
    mutationFn: (draft: Omit<BookingDraft, 'amountReceived' | 'pricePerPerson'>) =>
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
                can('manage_bookings', 'add') && !locked ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      disabled={selected.length === 0}
                      onClick={() => { setHoldError(null); setHoldOpen(true); }}
                    >
                      Hold seats{selected.length ? ` (${selected.length})` : ''}
                    </Button>
                    <Button disabled={selected.length === 0} onClick={() => { setBookError(null); setBookOpen(true); }}>
                      Book Manually{selected.length ? ` (${selected.length})` : ''}
                    </Button>
                  </div>
                ) : undefined
              }
            />

            {locked && (
              <div className="rounded-2xl bg-[var(--accent-amber-soft)] px-4 py-3 text-sm text-[var(--accent-amber)]">
                {trip.package.financeStatus === 'SETTLED'
                  ? 'This trip is complete. Bookings and payments stay locked until Finance reopens the books.'
                  : 'This trip is in Finance. Bookings and payments are locked until Finance reopens the trip.'}
              </div>
            )}

            {notice && (
              <div className={cn(
                'rounded-2xl px-4 py-3 text-sm',
                notice.tone === 'success' ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)]' : 'bg-[var(--danger-soft)] text-[var(--danger)]',
              )}>
                {notice.text}
              </div>
            )}

            {checkoutUrl && (
              <PaymentQrCard
                checkoutUrl={checkoutUrl}
                whatsappStatus={whatsappStatus}
                onCopied={() => setNotice({ tone: 'success', text: 'Payment link copied.' })}
              />
            )}

            <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <Count label="Total" value={trip.counts.total} />
                <Count label="Available" value={trip.counts.available} />
                <Count label="Held" value={trip.counts.held ?? 0} />
                <Count label="Booked" value={trip.counts.booked} />
              </div>
              <SeatMap seats={trip.seats} selected={selected} onToggle={locked ? () => undefined : toggleSeat} onOccupied={showOccupied} />
              {occupiedHint && <p className="text-sm text-[var(--text-secondary)]">{occupiedHint}</p>}
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-xl">Bookings</h2>
              <BookingTable
                bookings={trip.bookings}
                canEdit={can('manage_bookings', 'edit') && !locked}
                canCancel={can('manage_bookings', 'delete') && !locked}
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
              minimumPrice={trip.package.minimumSellingPricePerSeat || trip.package.sellingPricePerSeat}
              quote={pricingQuery.data ?? null}
              quoteLoading={pricingQuery.isLoading}
              quoteError={pricingQuery.isError ? messageFrom(pricingQuery.error, 'Could not load the recommended price.') : null}
              loading={createMutation.isPending}
              error={bookError}
              onClose={() => setBookOpen(false)}
              onSubmit={(draft) => createMutation.mutate(draft)}
            />
            <HoldSeatsDrawer
              open={holdOpen}
              seats={selected}
              pricePerSeat={trip.package.sellingPricePerSeat}
              minimumPrice={trip.package.minimumSellingPricePerSeat || trip.package.sellingPricePerSeat}
              quote={pricingQuery.data ?? null}
              quoteLoading={pricingQuery.isLoading}
              quoteError={pricingQuery.isError ? messageFrom(pricingQuery.error, 'Could not load the recommended price.') : null}
              holdMinutes={trip.package.holdMinutes ?? 20}
              loading={holdMutation.isPending}
              error={holdError}
              onClose={() => setHoldOpen(false)}
              onSubmit={(draft) => holdMutation.mutate(draft)}
            />
            <ViewBookingDrawer
              booking={viewing}
              onClose={() => setViewing(null)}
              copyLoading={copyingLink}
              onCopyLink={async (booking) => {
                setCopyingLink(true);
                try {
                  const link = await bookingsService.checkoutLink(booking._id);
                  setCheckoutUrl(link.checkoutUrl);
                  setWhatsappStatus(link.whatsapp ?? null);
                  await navigator.clipboard.writeText(link.checkoutUrl);
                  setNotice({
                    tone: 'success',
                    text:
                      link.whatsapp?.status === 'SENT'
                        ? 'New payment QR sent on WhatsApp. Any earlier link for this hold no longer works.'
                        : 'Payment link copied. Any earlier link for this hold no longer works.',
                  });
                } catch (error) {
                  setNotice({ tone: 'error', text: messageFrom(error, 'Could not create a payment link.') });
                } finally {
                  setCopyingLink(false);
                }
              }}
            />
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
              description={refunding ? `Confirm that ${formatInr(refunding.refund?.amount ?? 0)} has been refunded to ${bookingDisplayName(refunding)}.` : ''}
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

function checkoutTokenFromUrl(url: string) {
  const marker = '/pay/';
  const index = url.lastIndexOf(marker);
  return index >= 0 ? url.slice(index + marker.length) : '';
}

function PaymentQrCard({
  checkoutUrl,
  whatsappStatus,
  onCopied,
}: {
  checkoutUrl: string;
  whatsappStatus: { status: string; reason: string } | null;
  onCopied: () => void;
}) {
  const token = checkoutTokenFromUrl(checkoutUrl);
  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)] sm:flex-row sm:items-center">
      {token ? (
        <img
          src={`/api/bff/checkout/${token}/qr.svg`}
          alt="Payment QR"
          className="mx-auto h-56 w-44 rounded-2xl object-cover sm:mx-0"
        />
      ) : null}
      <div className="min-w-0 flex-1 space-y-3">
        <p className="break-all text-sm text-[var(--text-secondary)]">{checkoutUrl}</p>
        <p className="text-sm text-[var(--text-secondary)]">
          {whatsappStatus?.status === 'SENT'
            ? 'WhatsApp delivered the payment QR to the customer.'
            : whatsappStatus?.reason || 'WhatsApp delivery is waiting on Cloud API credentials and an approved template.'}
        </p>
        <Button
          variant="secondary"
          onClick={async () => {
            await navigator.clipboard.writeText(checkoutUrl);
            onCopied();
          }}
        >
          Copy payment link
        </Button>
      </div>
    </div>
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
