'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/core/auth/auth.provider';
import { financeService } from '@/features/finance/finance.service';
import { packagesService } from '@/features/packages/packages.service';
import { suppliersService, type SupplierCategoryRecord } from './suppliers.service';

export function useSupplierCategories() {
  const { can, isSuperAdmin } = useAuth();
  return useQuery({
    queryKey: ['supplier-categories'],
    queryFn: async (): Promise<SupplierCategoryRecord[]> => {
      if (can('manage_suppliers', 'read')) return suppliersService.listCategories();
      if (can('manage_packages', 'read')) return packagesService.listCategories();
      if (can('manage_finance', 'read')) return financeService.listCategories();
      return [];
    },
    enabled:
      !isSuperAdmin &&
      (can('manage_suppliers', 'read') || can('manage_packages', 'read') || can('manage_finance', 'read')),
  });
}

export function categoryLabelMap(categories: SupplierCategoryRecord[] | undefined) {
  return Object.fromEntries((categories ?? []).map((item) => [item.code, item.label]));
}
