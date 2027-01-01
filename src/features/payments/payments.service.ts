import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';

export type PaymentIntegrationStatus =
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'REVOKED'
  | 'ERROR'
  | 'REAUTHORIZATION_REQUIRED';

export interface RazorpayIntegrationView {
  provider: 'RAZORPAY';
  status: PaymentIntegrationStatus;
  mode: 'test' | 'live' | null;
  razorpayAccountId: string | null;
  connectedAt: string | null;
  disconnectedAt: string | null;
  tokenExpiresAt: string | null;
  lastError: string | null;
  paymentsEnabled: boolean;
}

export interface PaymentIntegrationsView {
  oauthConfigured: boolean;
  razorpay: RazorpayIntegrationView;
  phonepe: { provider: 'PHONEPE'; status: 'COMING_SOON' };
  paytm: { provider: 'PAYTM'; status: 'COMING_SOON' };
}

export const paymentsService = {
  list() {
    return unwrap<PaymentIntegrationsView>(httpClient.get(API_ENDPOINTS.paymentIntegrations.base));
  },
  connectRazorpay() {
    return unwrap<{ authorizationUrl: string }>(
      httpClient.post(API_ENDPOINTS.paymentIntegrations.connectRazorpay),
    );
  },
  disconnectRazorpay() {
    return unwrap<RazorpayIntegrationView>(
      httpClient.post(API_ENDPOINTS.paymentIntegrations.disconnectRazorpay),
    );
  },
  refreshRazorpay() {
    return unwrap<RazorpayIntegrationView>(
      httpClient.post(API_ENDPOINTS.paymentIntegrations.refreshRazorpay),
    );
  },
};
