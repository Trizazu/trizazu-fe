import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';

export type BookingStatus = 'PAYMENT_PENDING' | 'CONFIRMED' | 'CANCELLED';
export type PaymentStatus =
  | 'UNPAID'
  | 'PARTIALLY_PAID'
  | 'FULLY_PAID'
  | 'REFUND_INITIATED'
  | 'REFUNDED';

export interface BookingSeat {
  seatNumber: number;
  passengerName: string;
}

export interface BookingPaymentRecord {
  _id: string;
  amount: number;
  date: string;
  note: string;
  createdAt?: string;
}

export interface BookingRecord {
  _id: string;
  packageId: string;
  customerName: string;
  mobile: string;
  email: string;
  emergencyContact: string;
  seats: BookingSeat[];
  totalAmount: number;
  amountPaid: number;
  pendingAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  refund: { amount: number; status: 'INITIATED' | 'REFUNDED' } | null;
  payments: BookingPaymentRecord[];
  createdAt: string;
  cancelledAt: string | null;
}

export interface SeatView {
  seatNumber: number;
  state: 'AVAILABLE' | BookingStatus;
  customerName: string | null;
  bookingId: string | null;
}

export interface BookingWorkspace {
  package: {
    _id: string;
    name: string;
    destination: string;
    departureDate: string;
    totalSeats: number;
    sellingPricePerSeat: number;
  };
  counts: { total: number; booked: number; available: number };
  seats: SeatView[];
  bookings: BookingRecord[];
}

export interface BookingOverviewItem {
  _id: string;
  name: string;
  destination: string;
  departureDate: string;
  totalSeats: number;
  sellingPricePerSeat: number;
  bookedSeats: number;
  availableSeats: number;
  revenueCollected: number;
}

export const bookingsService = {
  overview() {
    return unwrap<BookingOverviewItem[]>(httpClient.get(API_ENDPOINTS.bookings.overview));
  },
  workspace(packageId: string) {
    return unwrap<BookingWorkspace>(httpClient.get(API_ENDPOINTS.bookings.workspace(packageId)));
  },
  create(
    packageId: string,
    payload: {
      customerName: string;
      mobile: string;
      email?: string;
      emergencyContact?: string;
      seats: BookingSeat[];
      amountReceived: number;
    },
  ) {
    return unwrap<BookingRecord>(httpClient.post(API_ENDPOINTS.bookings.create(packageId), payload));
  },
  update(
    id: string,
    payload: {
      customerName: string;
      mobile: string;
      email?: string;
      emergencyContact?: string;
      passengers: BookingSeat[];
    },
  ) {
    return unwrap<BookingRecord>(httpClient.patch(API_ENDPOINTS.bookings.byId(id), payload));
  },
  recordPayment(id: string, payload: { amount: number; date: string; note?: string }) {
    return unwrap<BookingRecord>(httpClient.post(API_ENDPOINTS.bookings.payments(id), payload));
  },
  cancel(id: string, payload: { refundAmount?: number }) {
    return unwrap<BookingRecord>(httpClient.post(API_ENDPOINTS.bookings.cancel(id), payload));
  },
  markRefunded(id: string) {
    return unwrap<BookingRecord>(httpClient.post(API_ENDPOINTS.bookings.markRefunded(id)));
  },
};
