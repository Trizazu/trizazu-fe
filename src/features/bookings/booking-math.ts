import type { BookingStatus, PaymentStatus } from './bookings.service';

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  PAYMENT_PENDING: 'Payment Pending',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  UNPAID: 'Unpaid',
  PARTIALLY_PAID: 'Partially Paid',
  FULLY_PAID: 'Fully Paid',
  REFUND_INITIATED: 'Refund Initiated',
  REFUNDED: 'Refunded',
};

export function isIndianMobile(value: string): boolean {
  return /^[6-9]\d{9}$/.test(value.trim());
}

export function isOptionalEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isMoney(value: string, allowZero: boolean): boolean {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return false;
  const amount = Number(value);
  return allowZero ? amount >= 0 : amount > 0;
}

export function seatList(seats: { seatNumber: number }[]): string {
  return [...seats]
    .map((seat) => seat.seatNumber)
    .sort((a, b) => a - b)
    .join(', ');
}
