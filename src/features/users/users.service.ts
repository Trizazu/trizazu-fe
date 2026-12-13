import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';
import { PaginatedResponse } from '../agencies/agencies.service';

export interface PermissionOverride {
  module: string;
  action: string;
  effect: 'GRANT' | 'DENY';
  dataScope?: 'ALL' | 'OWN';
}

export interface UserRecord {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  agencyId: string | null;
  roleId: string;
  roleCode: string;
  permissionOverrides: PermissionOverride[];
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
}

export const usersService = {
  list(params: { page?: number; limit?: number; search?: string; agencyId?: string } = {}) {
    return unwrap<PaginatedResponse<UserRecord>>(
      httpClient.get(API_ENDPOINTS.users.base, { params }),
    );
  },
  create(payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    roleId: string;
    agencyId?: string;
  }) {
    return unwrap<UserRecord>(httpClient.post(API_ENDPOINTS.users.base, payload));
  },
  update(
    id: string,
    payload: { fullName?: string; phone?: string; roleId?: string; status?: 'ACTIVE' | 'SUSPENDED' },
  ) {
    return unwrap<UserRecord>(httpClient.patch(API_ENDPOINTS.users.byId(id), payload));
  },
  updatePermissions(id: string, permissionOverrides: PermissionOverride[]) {
    return unwrap<{ id: string; permissionOverrides: PermissionOverride[] }>(
      httpClient.patch(API_ENDPOINTS.users.permissions(id), { permissionOverrides }),
    );
  },
  remove(id: string) {
    return unwrap<{ deleted: boolean }>(
      httpClient.delete(API_ENDPOINTS.users.byId(id)),
    );
  },
};
