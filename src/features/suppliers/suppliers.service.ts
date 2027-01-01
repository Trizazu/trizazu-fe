import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';

export interface SupplierCategoryRecord {
  _id: string;
  code: string;
  label: string;
}

export interface SupplierRecord {
  _id: string;
  name: string;
  category: string;
  destination: string;
  mobile: string;
  transactionCount: number;
  totalPaid: number;
  lastAmount: number | null;
  lastPaidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierTransaction {
  _id: string;
  packageId: string;
  packageName: string;
  destination: string;
  amount: number;
  date: string;
  hasBill: boolean;
  billOriginalName: string;
  createdAt: string;
}

export interface SupplierDetail extends SupplierRecord {
  transactions: SupplierTransaction[];
}

export interface SupplierPayload {
  name: string;
  category: string;
  destination: string;
  mobile: string;
}

export interface SupplierSaveResult {
  supplier: SupplierRecord;
  nameWarning: string | null;
}

export const suppliersService = {
  list() {
    return unwrap<SupplierRecord[]>(httpClient.get(API_ENDPOINTS.suppliers.base));
  },
  listCategories() {
    return unwrap<SupplierCategoryRecord[]>(httpClient.get(API_ENDPOINTS.suppliers.categories));
  },
  createCategory(label: string) {
    return unwrap<SupplierCategoryRecord>(httpClient.post(API_ENDPOINTS.suppliers.categories, { label }));
  },
  removeCategory(id: string) {
    return unwrap<{ deleted: boolean }>(httpClient.delete(API_ENDPOINTS.suppliers.category(id)));
  },
  get(id: string) {
    return unwrap<SupplierDetail>(httpClient.get(API_ENDPOINTS.suppliers.byId(id)));
  },
  create(payload: SupplierPayload) {
    return unwrap<SupplierSaveResult>(httpClient.post(API_ENDPOINTS.suppliers.base, payload));
  },
  update(id: string, payload: SupplierPayload) {
    return unwrap<SupplierSaveResult>(httpClient.patch(API_ENDPOINTS.suppliers.byId(id), payload));
  },
  remove(id: string) {
    return unwrap<{ deleted: boolean }>(httpClient.delete(API_ENDPOINTS.suppliers.byId(id)));
  },
  billHref(supplierId: string, expenseId: string) {
    return `/api/bff${API_ENDPOINTS.suppliers.bill(supplierId, expenseId)}`;
  },
};
