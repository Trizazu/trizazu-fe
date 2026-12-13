export type DataScope = 'ALL' | 'OWN';

export interface ResolvedModuleAccess {
  actions: string[];
  scope: DataScope;
}

export type ResolvedAccessMap = Record<string, ResolvedModuleAccess>;

export interface SessionAgency {
  _id: string;
  agencyCode: string;
  agencyName: string;
  slug: string;
  status: string;
  enabledModules: string[];
  email?: string;
  phone?: string;
  website?: string;
  legalName?: string;
  gstNumber?: string;
  panNumber?: string;
  businessType?: string;
  currency?: string;
  timezone?: string;
  ownerUserId?: string | null;
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
  };
}

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  roleId: string;
  roleCode: string;
  agencyId: string | null;
  impersonatedBy: string | null;
  agency: SessionAgency | null;
}

export interface SessionPayload {
  user: SessionUser;
  access: ResolvedAccessMap;
}
