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
    summary: '/packages/summary',
    categories: '/packages/categories',
    byId: (id: string) => `/packages/${id}`,
    complete: (id: string) => `/packages/${id}/complete`,
    profitabilityPreview: '/packages/profitability-preview',
    profitability: (id: string) => `/packages/${id}/profitability`,
    expenses: (id: string) => `/packages/${id}/expenses`,
    expense: (packageId: string, expenseId: string) =>
      `/packages/${packageId}/expenses/${expenseId}`,
    expenseBill: (packageId: string, expenseId: string) =>
      `/packages/${packageId}/expenses/${expenseId}/bill`,
    paymentPath: (id: string) => `/packages/${id}/payment-path`,
  },
  bookings: {
    overview: '/bookings/overview',
    workspace: (packageId: string) => `/bookings/packages/${packageId}`,
    pricing: (packageId: string) => `/bookings/packages/${packageId}/pricing`,
    create: (packageId: string) => `/bookings/packages/${packageId}`,
    reserve: (packageId: string) => `/bookings/packages/${packageId}/reservations`,
    checkoutLink: (id: string) => `/bookings/${id}/checkout-link`,
    byId: (id: string) => `/bookings/${id}`,
    payments: (id: string) => `/bookings/${id}/payments`,
    cancel: (id: string) => `/bookings/${id}/cancel`,
    markRefunded: (id: string) => `/bookings/${id}/mark-refunded`,
  },
  suppliers: {
    base: '/suppliers',
    categories: '/suppliers/categories',
    category: (id: string) => `/suppliers/categories/${id}`,
    byId: (id: string) => `/suppliers/${id}`,
    bill: (supplierId: string, expenseId: string) =>
      `/suppliers/${supplierId}/transactions/${expenseId}/bill`,
  },
  checkout: {
    byToken: (token: string) => `/checkout/${token}`,
    travellers: (token: string) => `/checkout/${token}/travellers`,
    order: (token: string) => `/checkout/${token}/order`,
    qrSvg: (token: string) => `/checkout/${token}/qr.svg`,
    qrPng: (token: string) => `/checkout/${token}/qr.png`,
  },
  receipts: {
    byToken: (token: string) => `/receipts/${token}`,
  },
  analytics: {
    overview: '/analytics',
    trip: (packageId: string) => `/analytics/packages/${packageId}`,
  },
  paymentIntegrations: {
    base: '/payment-integrations',
    connectRazorpay: '/payment-integrations/razorpay/connect',
    disconnectRazorpay: '/payment-integrations/razorpay/disconnect',
    refreshRazorpay: '/payment-integrations/razorpay/refresh',
  },
  finance: {
    categories: '/finance/categories',
    taxRates: '/finance/tax-rates',
    taxRate: (id: string) => `/finance/tax-rates/${id}`,
    openPackages: '/finance/open-packages',
    packages: '/finance/packages',
    trip: (packageId: string) => `/finance/packages/${packageId}`,
    complete: (packageId: string) => `/finance/packages/${packageId}/complete`,
    settle: (packageId: string) => `/finance/packages/${packageId}/settle`,
    reopen: (packageId: string) => `/finance/packages/${packageId}/reopen`,
    expenses: (packageId: string) => `/finance/packages/${packageId}/expenses`,
    expense: (packageId: string, expenseId: string) =>
      `/finance/packages/${packageId}/expenses/${expenseId}`,
    expenseBill: (packageId: string, expenseId: string) =>
      `/finance/packages/${packageId}/expenses/${expenseId}/bill`,
    taxes: (packageId: string) => `/finance/packages/${packageId}/taxes`,
    tax: (packageId: string, taxId: string) => `/finance/packages/${packageId}/taxes/${taxId}`,
  },
} as const;
