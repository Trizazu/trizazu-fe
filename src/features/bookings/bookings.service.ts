import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';

export type BookingStatus = 'PAYMENT_PENDING' | 'CONFIRMED' | 'CANCELLED';
export type BookingSource = 'MANUAL' | 'PAYMENT_LINK';
export type SeatState = 'AVAILABLE' | 'HELD' | BookingStatus;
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
  displayName: string;
  mobile: string;
  whatsappNumber: string;
  source: BookingSource;
  travellerDetailsPending: boolean;
  holdExpiresAt: string | null;
  holdRemainingMs: number | null;
  paymentIntentId: string | null;
  checkoutUrl?: string | null;
  whatsapp?: { status: 'SENT' | 'SKIPPED' | 'FAILED'; reason: string } | null;
  upiQrReady?: boolean;
  email: string;
  emergencyContact: string;
  seats: BookingSeat[];
  totalAmount: number;
  pricePerPerson: number;
  recommendedPricePerPerson: number;
  basePricePerPerson: number;
  discountAmount: number;
  travellerCount: number;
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
  state: SeatState;
  customerName: string | null;
  bookingId: string | null;
  holdExpiresAt?: string | null;
}

export interface BookingWorkspace {
  package: {
    _id: string;
    name: string;
    destination: string;
    departureDate: string;
    totalSeats: number;
    sellingPricePerSeat: number;
    minimumSellingPricePerSeat: number;
    financeStatus?: 'OPEN' | 'IN_FINANCE' | 'SETTLED';
    holdMinutes?: number;
  };
  counts: { total: number; booked: number; available: number; held?: number };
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

export interface PricingRecommendation {
  recommendedPricePerPerson: number;
  basePrice: number;
  minimumPrice: number;
  demandScore: number;
  demandLevel: 'LOW' | 'NORMAL' | 'HIGH' | 'VERY_HIGH';
  occupancyPercent: number;
  remainingSeats: number;
  bookingVelocity: number;
  priceAdjustmentAmount: number;
  priceAdjustmentPercent: number;
  groupDiscountPercent: number;
  totalBookingAmount: number;
  totalDiscount: number;
  reason: string;
  soldOut: boolean;
  departed: boolean;
}

export const bookingsService = {
  overview() {
    return unwrap<BookingOverviewItem[]>(httpClient.get(API_ENDPOINTS.bookings.overview));
  },
  workspace(packageId: string) {
    return unwrap<BookingWorkspace>(httpClient.get(API_ENDPOINTS.bookings.workspace(packageId)));
  },
  pricing(packageId: string, travellers: number) {
    return unwrap<PricingRecommendation>(
      httpClient.get(API_ENDPOINTS.bookings.pricing(packageId), { params: { travellers } }),
    );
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
      pricePerPerson?: number;
    },
  ) {
    return unwrap<BookingRecord>(httpClient.post(API_ENDPOINTS.bookings.create(packageId), payload));
  },
  reserve(
    packageId: string,
    payload: {
      whatsappNumber: string;
      seatNumbers: number[];
      pricePerPerson?: number;
    },
  ) {
    return unwrap<BookingRecord>(httpClient.post(API_ENDPOINTS.bookings.reserve(packageId), payload));
  },
  checkoutLink(id: string) {
    return unwrap<{
      paymentIntentId: string;
      checkoutUrl: string;
      whatsapp?: { status: 'SENT' | 'SKIPPED' | 'FAILED'; reason: string };
      upiQrReady?: boolean;
    }>(httpClient.post(API_ENDPOINTS.bookings.checkoutLink(id)));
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
