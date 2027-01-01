import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';
import type { CreateExpensePayload, ExpenseRecord, PackageFinanceStatus } from '@/features/packages/packages.service';
import type { SupplierCategoryRecord } from '@/features/suppliers/suppliers.service';

export type TripTaxBase = 'REVENUE' | 'PROFIT' | 'ALL_EXPENSES' | 'CATEGORY' | 'EXPENSE';

export interface TaxRateRecord {
  _id: string;
  name: string;
  percent: number;
}

export interface TripTaxRecord {
  _id: string;
  taxRateId: string | null;
  name: string;
  percent: number;
  baseType: TripTaxBase;
  category: string | null;
  expenseId: string | null;
  baseAmount: number;
  amount: number;
}

export interface FinanceTripCard {
  _id: string;
  name: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  financeStatus: PackageFinanceStatus;
  financeMovedAt: string | null;
  financeSettledAt: string | null;
  revenueCollected: number;
  actualExpenses: number;
  grossProfit: number;
  totalTax: number;
  netProfit: number;
}

export interface FinanceBalanceSheet {
  revenueCollected: number;
  actualExpenses: number;
  grossProfit: number;
  expensesByCategory: Array<{ category: string; amount: number }>;
  taxes: TripTaxRecord[];
  totalTax: number;
  netProfit: number;
  profitMargin: number | null;
}

export interface FinanceTripDetail extends FinanceTripCard {
  expenses: ExpenseRecord[];
  taxes: TripTaxRecord[];
  categories: SupplierCategoryRecord[];
  balanceSheet: FinanceBalanceSheet;
}

export interface CreateTripTaxPayload {
  taxRateId?: string;
  name: string;
  percent: number;
  baseType: TripTaxBase;
  category?: string;
  expenseId?: string;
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

const multipart = {
  timeout: 30000,
  transformRequest: [
    (data: unknown, headers?: { delete?: (key: string) => void } & Record<string, unknown>) => {
      if (headers && typeof headers.delete === 'function') headers.delete('Content-Type');
      else if (headers) delete headers['Content-Type'];
      return data;
    },
  ],
};

export const financeService = {
  listCategories() {
    return unwrap<SupplierCategoryRecord[]>(httpClient.get(API_ENDPOINTS.finance.categories));
  },
  listTaxRates() {
    return unwrap<TaxRateRecord[]>(httpClient.get(API_ENDPOINTS.finance.taxRates));
  },
  createTaxRate(payload: { name: string; percent: number }) {
    return unwrap<TaxRateRecord>(httpClient.post(API_ENDPOINTS.finance.taxRates, payload));
  },
  updateTaxRate(id: string, payload: { name: string; percent: number }) {
    return unwrap<TaxRateRecord>(httpClient.patch(API_ENDPOINTS.finance.taxRate(id), payload));
  },
  removeTaxRate(id: string) {
    return unwrap<{ deleted: boolean }>(httpClient.delete(API_ENDPOINTS.finance.taxRate(id)));
  },
  listOpenTrips() {
    return unwrap<FinanceTripCard[]>(httpClient.get(API_ENDPOINTS.finance.openPackages));
  },
  listTrips() {
    return unwrap<FinanceTripCard[]>(httpClient.get(API_ENDPOINTS.finance.packages));
  },
  markComplete(packageId: string) {
    return unwrap<FinanceTripDetail>(httpClient.post(API_ENDPOINTS.finance.complete(packageId)));
  },
  getTrip(packageId: string) {
    return unwrap<FinanceTripDetail>(httpClient.get(API_ENDPOINTS.finance.trip(packageId)));
  },
  settle(packageId: string) {
    return unwrap<FinanceTripDetail>(httpClient.post(API_ENDPOINTS.finance.settle(packageId)));
  },
  reopen(packageId: string) {
    return unwrap<FinanceTripDetail | { returnedToPackages: boolean; packageId: string }>(
      httpClient.post(API_ENDPOINTS.finance.reopen(packageId)),
    );
  },
  addExpense(packageId: string, payload: CreateExpensePayload) {
    return unwrap<ExpenseRecord>(
      httpClient.post(API_ENDPOINTS.finance.expenses(packageId), expenseFormData(payload), multipart),
    );
  },
  removeExpense(packageId: string, expenseId: string) {
    return unwrap<{ deleted: boolean }>(
      httpClient.delete(API_ENDPOINTS.finance.expense(packageId, expenseId)),
    );
  },
  billHref(packageId: string, expenseId: string) {
    return `/api/bff${API_ENDPOINTS.finance.expenseBill(packageId, expenseId)}`;
  },
  addTax(packageId: string, payload: CreateTripTaxPayload) {
    return unwrap<TripTaxRecord>(httpClient.post(API_ENDPOINTS.finance.taxes(packageId), payload));
  },
  updateTax(packageId: string, taxId: string, payload: { name?: string; percent?: number }) {
    return unwrap<TripTaxRecord>(httpClient.patch(API_ENDPOINTS.finance.tax(packageId, taxId), payload));
  },
  removeTax(packageId: string, taxId: string) {
    return unwrap<{ deleted: boolean }>(httpClient.delete(API_ENDPOINTS.finance.tax(packageId, taxId)));
  },
};
