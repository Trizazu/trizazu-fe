import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';

export interface PublicPaymentPath {
  packageId: string;
  template: 'CLASSIC' | 'COMPACT' | 'TICKET';
  fields: {
    leadName: { enabled: boolean; required: boolean };
    leadPhone: { enabled: boolean; required: boolean };
    email: { enabled: boolean; required: boolean };
    emergencyContact: { enabled: boolean; required: boolean };
    instagramId: { enabled: boolean; required: boolean };
    passengerNames: { enabled: boolean; required: boolean };
    passengerPhones: { enabled: boolean; required: boolean };
  };
  copy: {
    headline: string;
    intro: string;
    thankYouTitle: string;
    thankYouMessage: string;
    showTicket: boolean;
  };
  qrScope: 'PACKAGE';
}

export interface PublicCheckoutView {
  operatorName: string;
  operatorLogoUrl: string | null;
  packageName: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  seats: { seatNumber: number; passengerName: string; passengerPhone: string }[];
  amount: number;
  currency: string;
  customerName: string;
  mobile: string;
  email: string;
  emergencyContact: string;
  instagramId: string;
  travellerDetailsPending: boolean;
  paymentPath: PublicPaymentPath;
  holdExpiresAt: string | null;
  holdRemainingMs: number;
  bookingStatus: 'PAYMENT_PENDING' | 'CONFIRMED' | 'CANCELLED';
  checkoutStatus: 'OPEN' | 'EXPIRED' | 'CONFIRMED';
  paymentsEnabled: boolean;
  orderReady: boolean;
  upiQrReady: boolean;
  receiptUrl: string | null;
  ticket: PublicReceiptView | null;
}

export interface PublicReceiptView {
  receiptNumber: string;
  issuedAt: string;
  operatorName: string;
  operatorLogoUrl: string | null;
  packageName: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  customerName: string;
  mobile: string;
  seats: { seatNumber: number; passengerName: string }[];
  amount: number;
  amountPaid: number;
  currency: string;
  bookingStatus: 'PAYMENT_PENDING' | 'CONFIRMED' | 'CANCELLED';
  paymentStatus: string;
  travellerDetailsPending: boolean;
}

export interface CheckoutOrderView {
  orderId: string;
  amount: number;
  currency: string;
  publicToken: string;
  operatorName: string;
  packageName: string;
  customerName: string;
  mobile: string;
  email: string;
}

export const checkoutService = {
  get(token: string) {
    return unwrap<PublicCheckoutView>(httpClient.get(API_ENDPOINTS.checkout.byToken(token)));
  },
  saveTravellers(
    token: string,
    payload: {
      customerName?: string;
      mobile?: string;
      email?: string;
      emergencyContact?: string;
      instagramId?: string;
      passengers: { seatNumber: number; passengerName?: string; passengerPhone?: string }[];
    },
  ) {
    return unwrap<PublicCheckoutView>(httpClient.patch(API_ENDPOINTS.checkout.travellers(token), payload));
  },
  createOrder(token: string) {
    return unwrap<CheckoutOrderView>(httpClient.post(API_ENDPOINTS.checkout.order(token)));
  },
  qrSvgUrl(token: string) {
    return `/api/bff${API_ENDPOINTS.checkout.qrSvg(token)}`;
  },
  getReceipt(token: string) {
    return unwrap<PublicReceiptView>(httpClient.get(API_ENDPOINTS.receipts.byToken(token)));
  },
};
