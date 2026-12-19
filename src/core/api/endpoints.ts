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
  packages: {
    base: '/packages',
    byId: (id: string) => `/packages/${id}`,
    expenses: (id: string) => `/packages/${id}/expenses`,
    expense: (packageId: string, expenseId: string) =>
      `/packages/${packageId}/expenses/${expenseId}`,
    expenseBill: (packageId: string, expenseId: string) =>
      `/packages/${packageId}/expenses/${expenseId}/bill`,
  },
  bookings: {
    overview: '/bookings/overview',
    workspace: (packageId: string) => `/bookings/packages/${packageId}`,
    create: (packageId: string) => `/bookings/packages/${packageId}`,
    byId: (id: string) => `/bookings/${id}`,
    payments: (id: string) => `/bookings/${id}/payments`,
    cancel: (id: string) => `/bookings/${id}/cancel`,
    markRefunded: (id: string) => `/bookings/${id}/mark-refunded`,
  },
  suppliers: {
    base: '/suppliers',
    byId: (id: string) => `/suppliers/${id}`,
    bill: (supplierId: string, expenseId: string) =>
      `/suppliers/${supplierId}/transactions/${expenseId}/bill`,
  },
} as const;
