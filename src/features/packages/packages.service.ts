import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';
import { PaginatedResponse } from '../agencies/agencies.service';
import type { SupplierCategory } from '../suppliers/supplier-form';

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
  createdAt: string;
}

export interface ExpenseRecord {
  _id: string;
  packageId: string;
  supplierId: string | null;
  supplierName: string;
  category: SupplierCategory | null;
  destination: string;
  mobile: string;
  description: string;
  amount: number;
  date: string;
  hasBill: boolean;
  billOriginalName: string;
  createdAt: string;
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
}

export interface CreateExpensePayload {
  supplierName: string;
  category: SupplierCategory;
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
  get(id: string) {
    return unwrap<PackageRecord>(httpClient.get(API_ENDPOINTS.packages.byId(id)));
  },
  create(payload: CreatePackagePayload) {
    return unwrap<PackageRecord>(httpClient.post(API_ENDPOINTS.packages.base, payload));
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
