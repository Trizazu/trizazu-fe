import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';
import { PaginatedResponse } from '../agencies/agencies.service';

export type PackageFinanceStatus = 'OPEN' | 'IN_FINANCE' | 'SETTLED';

export interface PackageRecord {
  _id: string;
  name: string;
  destination: string;
  days: number;
  nights: number;
  departureDate: string;
  returnDate: string;
  totalSeats: number;
  expectedTotalCost: number;
  sellingPricePerSeat: number;
  minimumSellingPricePerSeat: number;
  financeStatus?: PackageFinanceStatus;
  createdAt: string;
}

export interface ProfitabilityScenario {
  label: string;
  groups: number[];
  seats: number;
  revenue: number;
}

export interface ProfitabilityRecord {
  maximumPotentialRevenue: number;
  expectedExpenses: number;
  expectedProfit: number;
  expectedProfitMargin: number;
  breakEvenSeats: number;
  bestRevenueScenario: ProfitabilityScenario;
  scenarios: ProfitabilityScenario[];
  actualCollectedRevenue: number;
  actualExpenses: number;
  actualProfit: number;
  occupancyPercent: number;
  confirmedRevenue?: number;
  minimumSellingPricePerSeat?: number;
  sellingPricePerSeat?: number;
}

export interface ExpenseRecord {
  _id: string;
  packageId: string;
  supplierId: string | null;
  supplierName: string;
  category: string | null;
  destination: string;
  mobile: string;
  description: string;
  amount: number;
  date: string;
  hasBill: boolean;
  billOriginalName: string;
  createdAt: string;
}

export interface PackageWorkspaceSummary {
  totalTrips: number;
  customersServed: number;
  revenueCollected: number;
  actualExpenses: number;
  actualProfit: number;
  profitMargin: number | null;
}

export interface CreatePackagePayload {
  name: string;
  destination: string;
  days: number;
  nights: number;
  departureDate: string;
  returnDate: string;
  totalSeats: number;
  expectedTotalCost: number;
  sellingPricePerSeat: number;
  minimumSellingPricePerSeat: number;
}

export interface CreateExpensePayload {
  supplierName: string;
  category: string;
  destination: string;
  mobile: string;
  amount: number;
  date: string;
  bill?: File | null;
}

function expenseFormData(payload: CreateExpensePayload) {
  const form = new FormData();
  form.append('supplierName', payload.supplierName);
  form.append('category', payload.category);
  form.append('destination', payload.destination);
  form.append('mobile', payload.mobile);
  form.append('amount', String(payload.amount));
  form.append('date', payload.date);
  if (payload.bill) form.append('bill', payload.bill);
  return form;
}

export const packagesService = {
  list(params: { page?: number; limit?: number } = {}) {
    return unwrap<PaginatedResponse<PackageRecord>>(
      httpClient.get(API_ENDPOINTS.packages.base, { params }),
    );
  },
  summary() {
    return unwrap<PackageWorkspaceSummary>(httpClient.get(API_ENDPOINTS.packages.summary));
  },
  get(id: string) {
    return unwrap<PackageRecord>(httpClient.get(API_ENDPOINTS.packages.byId(id)));
  },
  create(payload: CreatePackagePayload) {
    return unwrap<PackageRecord>(httpClient.post(API_ENDPOINTS.packages.base, payload));
  },
  remove(id: string) {
    return unwrap<{ deleted: boolean }>(httpClient.delete(API_ENDPOINTS.packages.byId(id)));
  },
  listCategories() {
    return unwrap<Array<{ _id: string; code: string; label: string }>>(
      httpClient.get(API_ENDPOINTS.packages.categories),
    );
  },
  markComplete(id: string) {
    return unwrap<PackageRecord>(httpClient.post(API_ENDPOINTS.packages.complete(id)));
  },
  previewProfitability(payload: {
    totalSeats: number;
    sellingPricePerSeat: number;
    minimumSellingPricePerSeat: number;
    expectedTotalCost: number;
  }) {
    return unwrap<ProfitabilityRecord>(
      httpClient.post(API_ENDPOINTS.packages.profitabilityPreview, payload),
    );
  },
  profitability(id: string) {
    return unwrap<ProfitabilityRecord>(httpClient.get(API_ENDPOINTS.packages.profitability(id)));
  },
  listExpenses(id: string) {
    return unwrap<ExpenseRecord[]>(httpClient.get(API_ENDPOINTS.packages.expenses(id)));
  },
  addExpense(id: string, payload: CreateExpensePayload) {
    return unwrap<ExpenseRecord>(
      httpClient.post(API_ENDPOINTS.packages.expenses(id), expenseFormData(payload), {
        timeout: 30000,
        transformRequest: [
          (data, headers) => {
            if (headers && typeof headers.delete === 'function') headers.delete('Content-Type');
            else if (headers) delete headers['Content-Type'];
            return data;
          },
        ],
      }),
    );
  },
  removeExpense(packageId: string, expenseId: string) {
    return unwrap<{ deleted: boolean }>(
      httpClient.delete(API_ENDPOINTS.packages.expense(packageId, expenseId)),
    );
  },
  billHref(packageId: string, expenseId: string) {
    return `/api/bff${API_ENDPOINTS.packages.expenseBill(packageId, expenseId)}`;
  },
};
