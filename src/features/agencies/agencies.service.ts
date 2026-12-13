import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';

export interface AgencyAddress {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
}

export interface AgencyRecord {
  _id: string;
  agencyCode: string;
  agencyName: string;
  legalName: string;
  slug: string;
  email: string;
  phone: string;
  website?: string;
  logoUrl?: string | null;
  address?: AgencyAddress;
  gstNumber?: string;
  panNumber?: string;
  businessType: string;
  currency?: string;
  timezone?: string;
  ownerUserId?: string | null;
  enabledModules: string[];
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateAgencyPayload {
  agencyName: string;
  legalName?: string;
  email: string;
  phone: string;
  website?: string;
  address?: AgencyAddress;
  gstNumber?: string;
  panNumber?: string;
  businessType?: string;
  currency?: string;
  timezone?: string;
  enabledModules?: string[];
  owner: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  };
}

export const BUSINESS_TYPES = [
  { value: 'TOUR_OPERATOR', label: 'Tour operator' },
  { value: 'TRAVEL_AGENT', label: 'Travel agent' },
  { value: 'DMC', label: 'DMC' },
  { value: 'B2B_WHOLESALER', label: 'B2B wholesaler' },
] as const;

export const agenciesService = {
  list(params: { page?: number; limit?: number; search?: string } = {}) {
    return unwrap<PaginatedResponse<AgencyRecord>>(
      httpClient.get(API_ENDPOINTS.agencies.base, { params }),
    );
  },
  getById(id: string) {
    return unwrap<AgencyRecord>(httpClient.get(API_ENDPOINTS.agencies.byId(id)));
  },
  create(payload: CreateAgencyPayload) {
    return unwrap<{ agency: AgencyRecord; owner?: { id: string; fullName: string; email: string } }>(
      httpClient.post(API_ENDPOINTS.agencies.base, payload),
    );
  },
  update(
    id: string,
    payload: Partial<
      Pick<
        AgencyRecord,
        | 'agencyName'
        | 'legalName'
        | 'status'
        | 'enabledModules'
        | 'phone'
        | 'email'
        | 'website'
        | 'gstNumber'
        | 'panNumber'
        | 'businessType'
        | 'currency'
        | 'timezone'
        | 'address'
      >
    >,
  ) {
    return unwrap<AgencyRecord>(
      httpClient.patch(API_ENDPOINTS.agencies.byId(id), payload),
    );
  },
  remove(id: string) {
    return unwrap<{ deleted: boolean; id: string }>(
      httpClient.delete(API_ENDPOINTS.agencies.byId(id)),
    );
  },
};
