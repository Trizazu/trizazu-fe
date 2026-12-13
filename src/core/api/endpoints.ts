export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    me: '/auth/me',
    switchAccount: '/auth/switch-account',
    switchBack: '/auth/switch-back',
  },
  accessControl: {
    schema: '/access-control/schema',
  },
  agencies: {
    base: '/agencies',
    byId: (id: string) => `/agencies/${id}`,
  },
  roles: {
    base: '/roles',
    byId: (id: string) => `/roles/${id}`,
  },
  users: {
    base: '/users',
    byId: (id: string) => `/users/${id}`,
    permissions: (id: string) => `/users/${id}/permissions`,
  },
  
} as const;
