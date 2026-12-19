'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { formatDateOnly, formatInr, todayDateInput } from '@/features/packages/package-math';
import { BOOKING_STATUS_LABEL, isIndianMobile, isMoney, isOptionalEmail, PAYMENT_STATUS_LABEL, seatList } from './booking-math';
import type { BookingRecord } from './bookings.service';

export interface BookingDraft {
  customerName: string;
  mobile: string;
  email: string;
  emergencyContact: string;
  passengers: { seatNumber: number; passengerName: string }[];
  amountReceived: number;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-[var(--danger)]">{message}</p>;
}

export function BookSeatsDrawer({
  open,
  seats,
  pricePerSeat,
  loading,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  seats: number[];
  pricePerSeat: number;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (draft: BookingDraft) => void;
}) {
  const sorted = [...seats].sort((a, b) => a - b);
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [amount, setAmount] = useState('');
  const [passengers, setPassengers] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const previousName = useRef('');

  useEffect(() => {
    if (!open) {
      setCustomerName('');
      setMobile('');
      setEmail('');
      setEmergencyContact('');
      setAmount('');
      setPassengers({});
      setErrors({});
      previousName.current = '';
    }
  }, [open]);

  useEffect(() => {
    setPassengers((current) => {
      const next: Record<number, string> = {};
      sorted.forEach((seat, index) => {
        const existing = current[seat];
        if (existing === undefined || existing === '') {
          next[seat] = index === 0 ? customerName : '';
        } else if (index === 0 && existing === previousName.current) {
          next[seat] = customerName;
        } else {
          next[seat] = existing;
        }
      });
      return next;
    });
    previousName.current = customerName;
  }, [customerName, seats]);

  const total = sorted.length * pricePerSeat;
  const received = isMoney(amount, true) ? Number(amount) : 0;
  const balance = total - received;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!customerName.trim()) next.customerName = 'Customer name is required';
    if (!isIndianMobile(mobile)) next.mobile = 'Enter a 10-digit Indian mobile number';
    if (!isOptionalEmail(email)) next.email = 'Enter a valid email';
    sorted.forEach((seat) => {
      if (!passengers[seat]?.trim()) next[`seat-${seat}`] = `Passenger name is required for seat ${seat}`;
    });
    if (!isMoney(amount, true)) next.amount = 'Enter the amount received, or 0 if nothing was paid yet';
    else if (Number(amount) > total) next.amount = 'Amount received cannot be more than the booking total';
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      customerName: customerName.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      emergencyContact: emergencyContact.trim(),
      amountReceived: Number(amount),
      passengers: sorted.map((seat) => ({ seatNumber: seat, passengerName: passengers[seat].trim() })),
    });
  };

  return (
    <Drawer open={open} onClose={onClose} title="Book selected seats" subtitle={`${sorted.length} seat${sorted.length === 1 ? '' : 's'} · ${formatInr(pricePerSeat)} each`} widthClass="max-w-xl">
      <form noValidate onSubmit={submit} className="space-y-4">
        {error && <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">{error}</div>}
        <Input label="Customer name" value={customerName} error={errors.customerName} onChange={(event) => setCustomerName(event.target.value)} />
        <Input label="Mobile number" inputMode="numeric" value={mobile} error={errors.mobile} onChange={(event) => setMobile(event.target.value)} />
        <Input label="Email" type="email" value={email} error={errors.email} onChange={(event) => setEmail(event.target.value)} />
        <Input label="Emergency contact" value={emergencyContact} onChange={(event) => setEmergencyContact(event.target.value)} />
        <div className="space-y-3">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Passengers</p>
          {sorted.map((seat) => (
            <Input
              key={seat}
              label={`Seat ${seat}`}
              value={passengers[seat] ?? ''}
              error={errors[`seat-${seat}`]}
              onChange={(event) => setPassengers((current) => ({ ...current, [seat]: event.target.value }))}
            />
          ))}
        </div>
        <Input
          label="Amount received now (₹)"
          type="number"
          inputMode="decimal"
          min={0}
          step={0.01}
          value={amount}
          error={errors.amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <dl className="space-y-2 rounded-2xl bg-[var(--bg-subtle)] px-4 py-3 text-sm">
          <Row label="Seats chosen" value={sorted.join(', ') || '—'} />
          <Row label="Price per seat" value={formatInr(pricePerSeat)} />
          <Row label="Total amount" value={formatInr(total)} />
          <Row label="Amount received" value={isMoney(amount, true) ? formatInr(received) : '—'} />
          <Row label="Balance pending" value={isMoney(amount, true) ? formatInr(Math.max(0, balance)) : '—'} />
        </dl>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Save booking</Button>
        </div>
      </form>
    </Drawer>
  );
}

export function EditBookingDrawer({
  booking,
  loading,
  error,
  onClose,
  onSubmit,
}: {
  booking: BookingRecord | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (draft: Omit<BookingDraft, 'amountReceived'>) => void;
}) {
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [passengers, setPassengers] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!booking) return;
    setCustomerName(booking.customerName);
    setMobile(booking.mobile);
    setEmail(booking.email);
    setEmergencyContact(booking.emergencyContact);
    setPassengers(Object.fromEntries(booking.seats.map((seat) => [seat.seatNumber, seat.passengerName])));
    setErrors({});
  }, [booking]);

  if (!booking) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!customerName.trim()) next.customerName = 'Customer name is required';
    if (!isIndianMobile(mobile)) next.mobile = 'Enter a 10-digit Indian mobile number';
    if (!isOptionalEmail(email)) next.email = 'Enter a valid email';
    booking.seats.forEach((seat) => {
      if (!passengers[seat.seatNumber]?.trim()) next[`seat-${seat.seatNumber}`] = `Passenger name is required for seat ${seat.seatNumber}`;
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      customerName: customerName.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      emergencyContact: emergencyContact.trim(),
      passengers: booking.seats.map((seat) => ({
        seatNumber: seat.seatNumber,
        passengerName: passengers[seat.seatNumber].trim(),
      })),
    });
  };

  return (
    <Drawer open={Boolean(booking)} onClose={onClose} title="Edit booking" subtitle="Seats and amounts stay as they are. Cancel and rebook to change seats.">
      <form noValidate onSubmit={submit} className="space-y-4">
        {error && <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">{error}</div>}
        <Input label="Customer name" value={customerName} error={errors.customerName} onChange={(event) => setCustomerName(event.target.value)} />
        <Input label="Mobile number" value={mobile} error={errors.mobile} onChange={(event) => setMobile(event.target.value)} />
        <Input label="Email" value={email} error={errors.email} onChange={(event) => setEmail(event.target.value)} />
        <Input label="Emergency contact" value={emergencyContact} onChange={(event) => setEmergencyContact(event.target.value)} />
        {booking.seats.map((seat) => (
          <Input
            key={seat.seatNumber}
            label={`Passenger · seat ${seat.seatNumber}`}
            value={passengers[seat.seatNumber] ?? ''}
            error={errors[`seat-${seat.seatNumber}`]}
            onChange={(event) => setPassengers((current) => ({ ...current, [seat.seatNumber]: event.target.value }))}
          />
        ))}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Save changes</Button>
        </div>
      </form>
    </Drawer>
  );
}

export function ViewBookingDrawer({ booking, onClose }: { booking: BookingRecord | null; onClose: () => void }) {
  return (
    <Drawer open={Boolean(booking)} onClose={onClose} title={booking?.customerName ?? 'Booking'} subtitle={booking ? booking.mobile : undefined} widthClass="max-w-xl">
      {booking && (
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs">{BOOKING_STATUS_LABEL[booking.status]}</span>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs">{PAYMENT_STATUS_LABEL[booking.paymentStatus]}</span>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Item label="Email" value={booking.email || '—'} />
            <Item label="Emergency contact" value={booking.emergencyContact || '—'} />
            <Item label="Seats" value={seatList(booking.seats)} />
            <Item label="Booking amount" value={formatInr(booking.totalAmount)} />
            <Item label="Amount paid" value={formatInr(booking.amountPaid)} />
            <Item label="Pending" value={formatInr(booking.pendingAmount)} />
          </dl>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">Passengers</p>
            <ul className="mt-2 space-y-2">
              {booking.seats.map((seat) => (
                <li key={seat.seatNumber} className="flex justify-between gap-3 rounded-xl border border-[var(--border-subtle)] px-3 py-2">
                  <span>{seat.passengerName}</span>
                  <span className="text-[var(--text-muted)]">Seat {seat.seatNumber}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">Payments</p>
            {booking.payments.length === 0 ? (
              <p className="mt-2 text-[var(--text-muted)]">No payments recorded.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {booking.payments.map((payment) => (
                  <li key={payment._id} className="rounded-xl border border-[var(--border-subtle)] px-3 py-2">
                    <div className="flex justify-between gap-3">
                      <span className="font-medium">{formatInr(payment.amount)}</span>
                      <span className="text-[var(--text-muted)]">{formatDateOnly(payment.date)}</span>
                    </div>
                    {payment.note && <p className="mt-1 text-xs text-[var(--text-secondary)]">{payment.note}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {booking.refund && (
            <div className="rounded-2xl bg-[var(--bg-subtle)] px-4 py-3">
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Refund</p>
              <p className="mt-1">{formatInr(booking.refund.amount)} · {booking.refund.status === 'REFUNDED' ? 'Refunded' : 'Refund initiated'}</p>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}

export function RecordPaymentDrawer({
  booking,
  loading,
  error,
  onClose,
  onSubmit,
}: {
  booking: BookingRecord | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: { amount: number; date: string; note: string }) => void;
}) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayDateInput);
  const [note, setNote] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (!booking) return;
    setAmount('');
    setDate(todayDateInput());
    setNote('');
    setFieldError(null);
  }, [booking]);

  if (!booking) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isMoney(amount, false)) {
      setFieldError('Enter an amount greater than 0');
      return;
    }
    if (Number(amount) > booking.pendingAmount) {
      setFieldError('This would make the total paid more than the booking amount');
      return;
    }
    if (!date) {
      setFieldError('Date is required');
      return;
    }
    setFieldError(null);
    onSubmit({ amount: Number(amount), date, note: note.trim() });
  };

  return (
    <Drawer open={Boolean(booking)} onClose={onClose} title="Record payment" subtitle={`${booking.customerName} · ${formatInr(booking.pendingAmount)} still pending`}>
      <form noValidate onSubmit={submit} className="space-y-4">
        {(error || fieldError) && (
          <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">{error || fieldError}</div>
        )}
        <Input label="Amount (₹)" type="number" min={0.01} step={0.01} value={amount} onChange={(event) => setAmount(event.target.value)} />
        <Input label="Date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        <Input label="Note" value={note} onChange={(event) => setNote(event.target.value)} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Save payment</Button>
        </div>
      </form>
    </Drawer>
  );
}

export function CancelBookingModal({
  booking,
  loading,
  error,
  onClose,
  onConfirm,
}: {
  booking: BookingRecord | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (refundAmount?: number) => void;
}) {
  const [refundAmount, setRefundAmount] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (!booking) return;
    setRefundAmount(String(booking.amountPaid));
    setFieldError(null);
  }, [booking]);

  if (!booking) return null;
  const needsRefund = booking.amountPaid > 0;

  const confirm = () => {
    if (!needsRefund) {
      onConfirm();
      return;
    }
    if (!isMoney(refundAmount, true)) {
      setFieldError('Enter a refund amount');
      return;
    }
    if (Number(refundAmount) > booking.amountPaid) {
      setFieldError('Refund amount cannot be more than the amount paid');
      return;
    }
    setFieldError(null);
    onConfirm(Number(refundAmount));
  };

  return (
    <Modal open={Boolean(booking)} onClose={onClose}>
      <div className="px-6 py-5">
        <h2 className="font-display text-2xl">Cancel booking</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {booking.customerName}&apos;s seats ({seatList(booking.seats)}) will become available again.
          {needsRefund ? ' The booking stays in the list as cancelled, and the refund is tracked separately.' : ' Nothing was paid, so there is no refund.'}
        </p>
        {needsRefund && (
          <div className="mt-4">
            <Input
              label="Refund amount (₹)"
              type="number"
              min={0}
              step={0.01}
              value={refundAmount}
              onChange={(event) => setRefundAmount(event.target.value)}
            />
            <FieldError message={fieldError ?? undefined} />
          </div>
        )}
        {(error) && <p className="mt-3 text-xs text-[var(--danger)]">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Keep booking</Button>
          <Button variant="danger" loading={loading} onClick={confirm}>Cancel booking</Button>
        </div>
      </div>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[var(--text-secondary)]">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
  );
}
