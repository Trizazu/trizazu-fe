import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';

export interface RoleModulePermission {
  module: string;
  actions: string[];
  dataScope: 'ALL' | 'OWN';
}

export interface RoleRecord {
  _id: string;
  code: string;
  name: string;
  description: string;
  isSystem: boolean;
  isActive: boolean;
  modulePermissions: RoleModulePermission[];
}

export interface AccessControlSchema {
  roles: string[];
  modules: Array<{
    key: string;
    label: string;
    actions: string[];
    allow: string[];
    exclude: Record<string, string[]>;
  }>;
  defaultAgencyModules: string[];
  actions: string[];
  dataScopes: ('ALL' | 'OWN')[];
  overrideEffects: ('GRANT' | 'DENY')[];
}

export const rolesService = {
  getSchema() {
    return unwrap<AccessControlSchema>(
      httpClient.get(API_ENDPOINTS.accessControl.schema),
    );
  },
  list() {
    return unwrap<RoleRecord[]>(httpClient.get(API_ENDPOINTS.roles.base));
  },
  create(payload: {
    code: string;
    name: string;
    description?: string;
    modulePermissions: RoleModulePermission[];
  }) {
    return unwrap<RoleRecord>(httpClient.post(API_ENDPOINTS.roles.base, payload));
  },
  update(
    id: string,
    payload: {
      name?: string;
      description?: string;
      modulePermissions?: RoleModulePermission[];
      isActive?: boolean;
    },
  ) {
    return unwrap<RoleRecord>(httpClient.patch(API_ENDPOINTS.roles.byId(id), payload));
  },
  remove(id: string) {
    return unwrap<{ deleted: boolean }>(
      httpClient.delete(API_ENDPOINTS.roles.byId(id)),
    );
  },
};
