'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { ApiClientError } from '@/core/api/http-client';
import { checkoutService } from '@/features/checkout/checkout.service';
import { formatDateOnly, formatInr } from '@/features/packages/package-math';

export default function PublicReceiptPage() {
  const params = useParams<{ token: string }>();
  const token = Array.isArray(params.token) ? params.token[0] : params.token;
  const receiptQuery = useQuery({
    queryKey: ['public-receipt', token],
    queryFn: () => checkoutService.getReceipt(token),
    enabled: Boolean(token),
    retry: false,
  });
  const receipt = receiptQuery.data;

  return (
    <main className="min-h-screen bg-[var(--bg-app)] px-4 py-8 text-[var(--text-primary)]">
      <div className="mx-auto w-full max-w-lg space-y-5">
        {receiptQuery.isLoading ? (
          <p className="text-sm text-[var(--text-secondary)]">Loading receipt...</p>
        ) : receiptQuery.isError || !receipt ? (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-soft)]">
            <h1 className="font-display text-2xl">Receipt unavailable</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {receiptQuery.error instanceof ApiClientError
                ? receiptQuery.error.message
                : 'This receipt is invalid or no longer available.'}
            </p>
          </section>
        ) : (
          <>
            <header className="space-y-2">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">{receipt.operatorName}</p>
              <h1 className="font-display text-3xl">Booking receipt</h1>
              <p className="text-sm text-[var(--text-secondary)]">{receipt.receiptNumber}</p>
            </header>
            <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
              <dl className="space-y-3 text-sm">
                <Row label="Package" value={receipt.packageName} />
                <Row label="Destination" value={receipt.destination} />
                <Row label="Travel dates" value={`${formatDateOnly(receipt.departureDate)} – ${formatDateOnly(receipt.returnDate)}`} />
                <Row label="Customer" value={receipt.customerName} />
                <Row label="Seats" value={receipt.seats.map((seat) => seat.seatNumber).join(', ')} />
                <Row label="Amount paid" value={formatInr(receipt.amountPaid)} />
                <Row label="Booking status" value={receipt.bookingStatus === 'CONFIRMED' ? 'Confirmed' : receipt.bookingStatus} />
                <Row label="Payment status" value={receipt.paymentStatus === 'FULLY_PAID' ? 'Paid' : receipt.paymentStatus} />
              </dl>
              {receipt.travellerDetailsPending ? (
                <p className="mt-4 text-sm text-[var(--text-secondary)]">
                  Traveller names are still pending. The booking is confirmed because Razorpay captured the payment.
                </p>
              ) : (
                <ul className="mt-4 space-y-2 text-sm">
                  {receipt.seats.map((seat) => (
                    <li key={seat.seatNumber}>
                      Seat {seat.seatNumber}: {seat.passengerName || '—'}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[var(--text-muted)]">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
