import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';

export type PaymentPathTemplate = 'CLASSIC' | 'COMPACT' | 'TICKET';

export interface PaymentPathFieldRule {
  enabled: boolean;
  required: boolean;
}

export interface PaymentPathFields {
  leadName: PaymentPathFieldRule;
  leadPhone: PaymentPathFieldRule;
  email: PaymentPathFieldRule;
  emergencyContact: PaymentPathFieldRule;
  instagramId: PaymentPathFieldRule;
  passengerNames: PaymentPathFieldRule;
  passengerPhones: PaymentPathFieldRule;
}

export interface PaymentPathCopy {
  headline: string;
  intro: string;
  thankYouTitle: string;
  thankYouMessage: string;
  showTicket: boolean;
}

export interface PaymentPathRecord {
  packageId: string;
  template: PaymentPathTemplate;
  senderWhatsappNumber: string;
  fields: PaymentPathFields;
  copy: PaymentPathCopy;
  qrScope: 'PACKAGE';
}

export const PAYMENT_PATH_FIELD_LABELS: Array<{ key: keyof PaymentPathFields; label: string; hint: string }> = [
  { key: 'leadName', label: 'Lead traveller name', hint: 'Name of the person booking' },
  { key: 'leadPhone', label: 'Lead traveller phone', hint: '10-digit Indian mobile' },
  { key: 'email', label: 'Email', hint: 'Optional contact email' },
  { key: 'emergencyContact', label: 'Emergency contact', hint: 'Name or phone for emergencies' },
  { key: 'instagramId', label: 'Instagram ID', hint: 'Optional social handle' },
  { key: 'passengerNames', label: 'Passenger names', hint: 'One name per reserved seat' },
  { key: 'passengerPhones', label: 'Passenger phones', hint: 'One phone per reserved seat' },
];

export const paymentPathService = {
  get(packageId: string) {
    return unwrap<PaymentPathRecord>(httpClient.get(API_ENDPOINTS.packages.paymentPath(packageId)));
  },
  save(packageId: string, payload: Omit<PaymentPathRecord, 'packageId' | 'qrScope'>) {
    return unwrap<PaymentPathRecord>(httpClient.put(API_ENDPOINTS.packages.paymentPath(packageId), payload));
  },
};
