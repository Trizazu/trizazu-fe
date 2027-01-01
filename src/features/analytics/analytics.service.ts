import { API_ENDPOINTS } from '@/core/api/endpoints';
import { httpClient, unwrap } from '@/core/api/http-client';
import type { FinanceBalanceSheet, FinanceTripCard, TripTaxRecord } from '@/features/finance/finance.service';
import type { ExpenseRecord } from '@/features/packages/packages.service';
import type { SupplierCategoryRecord } from '@/features/suppliers/suppliers.service';

export interface CategoryAmount {
  category: string;
  amount: number;
}

export interface AnalyticsTripCard extends FinanceTripCard {
  days: number;
  nights: number;
  totalSeats: number;
  bookedSeats: number;
  seatsLeft: number;
  occupancy: number;
  bookingsCount: number;
  travellers: number;
  confirmedRevenue: number;
  pendingCollection: number;
  profitMargin: number | null;
  expensesByCategory: CategoryAmount[];
}

export interface AnalyticsOverview {
  totals: {
    trips: number;
    totalSeats: number;
    bookedSeats: number;
    occupancy: number;
    travellers: number;
    revenueCollected: number;
    actualExpenses: number;
    grossProfit: number;
    totalTax: number;
    netProfit: number;
    profitMargin: number | null;
  };
  moneySplit: {
    expenses: number;
    tax: number;
    profit: number;
  };
  expensesByCategory: CategoryAmount[];
  trips: AnalyticsTripCard[];
  categories: SupplierCategoryRecord[];
}

export interface AnalyticsTripDetail extends AnalyticsTripCard {
  expenses: ExpenseRecord[];
  taxes: TripTaxRecord[];
  categories: SupplierCategoryRecord[];
  balanceSheet: FinanceBalanceSheet;
}

export const analyticsService = {
  overview() {
    return unwrap<AnalyticsOverview>(httpClient.get(API_ENDPOINTS.analytics.overview));
  },
  trip(packageId: string) {
    return unwrap<AnalyticsTripDetail>(httpClient.get(API_ENDPOINTS.analytics.trip(packageId)));
  },
};
