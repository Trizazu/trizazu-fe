'use client';

import { CreditCard, Eye, Pencil, RotateCcw, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActionMenu } from '@/components/ui/action-menu';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { formatInr } from '@/features/packages/package-math';
import { BOOKING_STATUS_LABEL, bookingDisplayName, formatHoldRemaining, PAYMENT_STATUS_LABEL, seatList } from './booking-math';
import type { BookingRecord, BookingStatus, PaymentStatus } from './bookings.service';

function statusTone(status: BookingStatus): 'amber' | 'emerald' | 'stone' {
  if (status === 'PAYMENT_PENDING') return 'amber';
  if (status === 'CONFIRMED') return 'emerald';
  return 'stone';
}

function paymentTone(status: PaymentStatus): 'amber' | 'emerald' | 'stone' | 'danger' {
  if (status === 'PARTIALLY_PAID' || status === 'REFUND_INITIATED') return 'amber';
  if (status === 'FULLY_PAID') return 'emerald';
  if (status === 'REFUNDED') return 'stone';
  return 'stone';
}

export function BookingTable({
  bookings,
  canEdit,
  canCancel,
  onView,
  onEdit,
  onPay,
  onCancel,
  onRefund,
}: {
  bookings: BookingRecord[];
  canEdit: boolean;
  canCancel: boolean;
  onView: (booking: BookingRecord) => void;
  onEdit: (booking: BookingRecord) => void;
  onPay: (booking: BookingRecord) => void;
  onCancel: (booking: BookingRecord) => void;
  onRefund: (booking: BookingRecord) => void;
}) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'ALL' | BookingStatus>('ALL');
  const [payment, setPayment] = useState<'ALL' | PaymentStatus>('ALL');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (status !== 'ALL' && booking.status !== status) return false;
      if (payment !== 'ALL' && booking.paymentStatus !== payment) return false;
      if (!query) return true;
      return (
        bookingDisplayName(booking).toLowerCase().includes(query) ||
        booking.mobile.includes(query) ||
        (booking.whatsappNumber ?? '').includes(query)
      );
    });
  }, [bookings, payment, search, status]);

  const menu = (booking: BookingRecord) => (
    <ActionMenu
      items={[
        { key: 'view', label: 'View details', icon: <Eye className="h-3.5 w-3.5" />, onClick: () => onView(booking) },
        {
          key: 'edit',
          label: 'Edit',
          icon: <Pencil className="h-3.5 w-3.5" />,
          hidden: !canEdit || booking.status === 'CANCELLED',
          onClick: () => onEdit(booking),
        },
        {
          key: 'pay',
          label: 'Record payment',
          icon: <CreditCard className="h-3.5 w-3.5" />,
          hidden: !canEdit || booking.status === 'CANCELLED' || booking.pendingAmount <= 0,
          onClick: () => onPay(booking),
        },
        {
          key: 'refund',
          label: 'Mark refunded',
          icon: <RotateCcw className="h-3.5 w-3.5" />,
          hidden: !canEdit || booking.paymentStatus !== 'REFUND_INITIATED',
          onClick: () => onRefund(booking),
        },
        {
          key: 'cancel',
          label: 'Cancel',
          icon: <XCircle className="h-3.5 w-3.5" />,
          tone: 'danger',
          hidden: !canCancel || booking.status === 'CANCELLED',
          onClick: () => onCancel(booking),
        },
      ]}
    />
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[var(--text-secondary)]">Search</label>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Customer name or mobile"
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-soft)]"
          />
        </div>
        <Select label="Booking status" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
          <option value="ALL">All</option>
          <option value="PAYMENT_PENDING">Payment Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
        <Select label="Payment status" value={payment} onChange={(event) => setPayment(event.target.value as typeof payment)}>
          <option value="ALL">All</option>
          <option value="UNPAID">Unpaid</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
          <option value="FULLY_PAID">Fully Paid</option>
          <option value="REFUND_INITIATED">Refund Initiated</option>
          <option value="REFUNDED">Refunded</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-[var(--border-subtle)] px-5 py-8 text-center text-sm text-[var(--text-muted)]">
          {bookings.length === 0 ? 'No bookings yet. Select seats above to add one.' : 'No bookings match this search.'}
        </p>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                    {['Customer', 'Mobile', 'Seats', 'Amount', 'Paid', 'Pending', 'Booking', 'Payment', ''].map((header) => (
                      <th key={header || 'actions'} className="whitespace-nowrap px-4 py-3">{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((booking) => (
                    <tr key={booking._id}>
                      <td className="px-4 py-3.5 font-medium">
                        {bookingDisplayName(booking)}
                        {booking.status === 'PAYMENT_PENDING' && booking.holdExpiresAt && (
                          <p className="mt-0.5 text-xs font-normal text-[var(--text-muted)]">{formatHoldRemaining(booking.holdExpiresAt)}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">{booking.mobile}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">{seatList(booking.seats)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">{formatInr(booking.totalAmount)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">{formatInr(booking.amountPaid)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">{formatInr(booking.pendingAmount)}</td>
                      <td className="px-4 py-3.5"><Badge tone={statusTone(booking.status)}>{BOOKING_STATUS_LABEL[booking.status]}</Badge></td>
                      <td className="px-4 py-3.5"><Badge tone={paymentTone(booking.paymentStatus)}>{PAYMENT_STATUS_LABEL[booking.paymentStatus]}</Badge></td>
                      <td className="px-4 py-3.5 text-right">{menu(booking)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 md:hidden">
            {filtered.map((booking) => (
              <article key={booking._id} className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{bookingDisplayName(booking)}</p>
                    <p className="text-xs text-[var(--text-muted)]">{booking.mobile}</p>
                    {booking.status === 'PAYMENT_PENDING' && booking.holdExpiresAt && (
                      <p className="text-xs text-[var(--text-muted)]">{formatHoldRemaining(booking.holdExpiresAt)}</p>
                    )}
                  </div>
                  {menu(booking)}
                </div>
                <p className="mt-3 text-xs text-[var(--text-secondary)]">Seats {seatList(booking.seats)}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-[var(--text-muted)]">Amount</p>
                    <p className="mt-1 font-medium">{formatInr(booking.totalAmount)}</p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Paid</p>
                    <p className="mt-1 font-medium">{formatInr(booking.amountPaid)}</p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Pending</p>
                    <p className="mt-1 font-medium">{formatInr(booking.pendingAmount)}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone={statusTone(booking.status)}>{BOOKING_STATUS_LABEL[booking.status]}</Badge>
                  <Badge tone={paymentTone(booking.paymentStatus)}>{PAYMENT_STATUS_LABEL[booking.paymentStatus]}</Badge>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
