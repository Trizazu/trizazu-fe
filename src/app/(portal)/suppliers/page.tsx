'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Store } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Select } from '@/components/ui/select';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { cn } from '@/core/utils/cn';
import { formatInr } from '@/features/packages/package-math';
import { SupplierDetailDrawer } from '@/features/suppliers/supplier-detail-drawer';
import { SupplierFormDrawer } from '@/features/suppliers/supplier-form-drawer';
import { SupplierIdentityValues, categoryLabel } from '@/features/suppliers/supplier-form';
import { SupplierRecord, SupplierSaveResult, suppliersService } from '@/features/suppliers/suppliers.service';
import { categoryLabelMap, useSupplierCategories } from '@/features/suppliers/use-supplier-categories';
import { Input } from '@/components/ui/input';

type Notice = { tone: 'success' | 'warning' | 'error'; text: string };
type SortMode = 'recent' | 'name';

function messageFrom(error: unknown, fallback: string) {
  return error instanceof ApiClientError ? error.message : fallback;
}

function savedNotice(action: 'added' | 'updated', result: SupplierSaveResult): Notice {
  if (result.nameWarning) {
    return { tone: 'warning', text: `Supplier ${action}. ${result.nameWarning}` };
  }
  return { tone: 'success', text: action === 'added' ? 'Supplier added.' : 'Supplier updated.' };
}

export default function SuppliersPage() {
  const { isSuperAdmin, user, can } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [destination, setDestination] = useState('ALL');
  const [sort, setSort] = useState<SortMode>('recent');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SupplierRecord | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<SupplierRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SupplierRecord | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryLabelInput, setCategoryLabelInput] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [deleteCategoryId, setDeleteCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const suppliersQuery = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => suppliersService.list(),
    enabled: !isSuperAdmin && can('manage_suppliers', 'read'),
  });

  const categoriesQuery = useSupplierCategories();
  const categories = categoriesQuery.data ?? [];
  const labels = categoryLabelMap(categories);
  const suppliers = suppliersQuery.data ?? [];

  const replaceInCache = (supplier: SupplierRecord) => {
    queryClient.setQueryData<SupplierRecord[]>(['suppliers'], (current) => {
      const items = current ?? [];
      const without = items.filter((item) => item._id !== supplier._id);
      return [supplier, ...without];
    });
    setViewing((current) => (current?._id === supplier._id ? supplier : current));
  };

  const saveMutation = useMutation({
    mutationFn: (values: SupplierIdentityValues) => {
      const payload = {
        name: values.name,
        category: values.category as SupplierRecord['category'],
        destination: values.destination,
        mobile: values.mobile,
      };
      return editing ? suppliersService.update(editing._id, payload) : suppliersService.create(payload);
    },
    onSuccess: async (result) => {
      replaceInCache(result.supplier);
      setFormOpen(false);
      setEditing(null);
      setFormError(null);
      setNotice(savedNotice(editing ? 'updated' : 'added', result));
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
    onError: (error) => setFormError(messageFrom(error, 'Could not save the supplier.')),
  });

  const deleteMutation = useMutation({
    mutationFn: () => suppliersService.remove(deleteTarget!._id),
    onSuccess: async () => {
      const id = deleteTarget?._id;
      queryClient.setQueryData<SupplierRecord[]>(['suppliers'], (current) =>
        (current ?? []).filter((item) => item._id !== id),
      );
      if (viewing?._id === id) setViewing(null);
      setDeleteTarget(null);
      setNotice({ tone: 'success', text: 'Supplier deleted.' });
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
    onError: (error) => {
      setDeleteTarget(null);
      setNotice({ tone: 'error', text: messageFrom(error, 'Could not delete the supplier.') });
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: () => suppliersService.createCategory(categoryLabelInput.trim()),
    onSuccess: async () => {
      setCategoryLabelInput('');
      setCategoryError(null);
      setCategoryOpen(false);
      setNotice({ tone: 'success', text: 'Category added.' });
      await queryClient.invalidateQueries({ queryKey: ['supplier-categories'] });
    },
    onError: (error) => setCategoryError(messageFrom(error, 'Could not add the category.')),
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: () => suppliersService.removeCategory(deleteCategoryId!),
    onSuccess: async () => {
      setDeleteCategoryId(null);
      setNotice({ tone: 'success', text: 'Category deleted.' });
      await queryClient.invalidateQueries({ queryKey: ['supplier-categories'] });
    },
    onError: (error) => {
      setDeleteCategoryId(null);
      setNotice({ tone: 'error', text: messageFrom(error, 'Could not delete the category.') });
    },
  });

  const destinations = useMemo(() => {
    return [...new Set(suppliers.map((item) => item.destination))].sort((a, b) =>
      a.localeCompare(b, 'en', { sensitivity: 'base' }),
    );
  }, [suppliers]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = suppliers.filter((item) => {
      if (category !== 'ALL' && item.category !== category) return false;
      if (destination !== 'ALL' && item.destination !== destination) return false;
      if (!query) return true;
      return item.name.toLowerCase().includes(query) || item.mobile.includes(query);
    });
    return filtered.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [category, destination, search, sort, suppliers]);

  if (isSuperAdmin) return null;

  const filtersOn = Boolean(search.trim()) || category !== 'ALL' || destination !== 'ALL';
  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setFormOpen(true);
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow={user?.agency?.agencyName ?? 'Workspace'}
          title="Suppliers"
          description="Hotels, drivers, transport and other people you pay. Open a supplier to see every payment."
          actions={
            <>
              {can('manage_suppliers', 'add') && (
                <Button variant="secondary" onClick={() => { setCategoryError(null); setCategoryOpen(true); }}>
                  Add category
                </Button>
              )}
              {can('manage_suppliers', 'add') && (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Add supplier
                </Button>
              )}
            </>
          }
        />

        {notice && (
          <div
            className={cn(
              'rounded-2xl px-4 py-3 text-sm',
              notice.tone === 'error' && 'bg-[var(--danger-soft)] text-[var(--danger)]',
              notice.tone === 'success' && 'bg-[var(--brand-soft)] text-[var(--brand-primary)]',
              notice.tone === 'warning' && 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]',
            )}
          >
            {notice.text}
          </div>
        )}

        {can('manage_suppliers', 'read') && categories.length > 0 && (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">Categories</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map((item) => (
                <span
                  key={item._id}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                >
                  {item.label}
                  {can('manage_suppliers', 'delete') && (
                    <button
                      type="button"
                      className="text-[var(--danger)]"
                      onClick={() => setDeleteCategoryId(item._id)}
                      aria-label={`Delete ${item.label}`}
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
          </section>
        )}

        {!can('manage_suppliers', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to suppliers.</p>
        ) : suppliersQuery.isLoading ? (
          <div className="h-40 animate-pulse rounded-3xl bg-[var(--bg-subtle)]" />
        ) : suppliersQuery.isError ? (
          <p className="text-sm text-[var(--danger)]">
            {suppliersQuery.error instanceof ApiClientError ? suppliersQuery.error.message : 'Could not load suppliers.'}
          </p>
        ) : suppliers.length === 0 ? (
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-14 text-center shadow-[var(--shadow-soft)]">
            <Store className="mx-auto h-6 w-6 text-[var(--brand-primary)]" />
            <p className="mt-3 text-sm font-medium">No suppliers yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Add a supplier here, or record a package expense and they will appear automatically.
            </p>
            {can('manage_suppliers', 'add') && (
              <Button className="mt-4" size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" /> Add supplier
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">Search</label>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Name or contact number"
                  className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-soft)]"
                />
              </div>
              <Select label="Category" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="ALL">All categories</option>
                {categories.map((item) => (
                  <option key={item._id} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </Select>
              <Select label="Destination" value={destination} onChange={(event) => setDestination(event.target.value)}>
                <option value="ALL">All destinations</option>
                {destinations.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
              <Select label="Sort" value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                <option value="recent">Recently added</option>
                <option value="name">Name (A–Z)</option>
              </Select>
            </div>

            {visible.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] px-6 py-12 text-center">
                <p className="text-sm font-medium">No suppliers match these filters</p>
                <Button
                  className="mt-4"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setCategory('ALL');
                    setDestination('ALL');
                  }}
                >
                  Clear filters
                </Button>
              </div>
            ) : (
              <>
                <div className="hidden overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)] md:block">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[880px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                          {['Supplier', 'Category', 'Destination', 'Contact', 'Payments', 'Total paid'].map((header) => (
                            <th key={header} className="whitespace-nowrap px-4 py-3">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {visible.map((supplier) => (
                          <tr
                            key={supplier._id}
                            tabIndex={0}
                            onClick={() => setViewing(supplier)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') setViewing(supplier);
                            }}
                            className="cursor-pointer hover:bg-[var(--bg-subtle)]/40"
                          >
                            <td className="px-4 py-3.5 font-medium">{supplier.name}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">{categoryLabel(supplier.category, labels)}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">{supplier.destination}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">{supplier.mobile}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">{supplier.transactionCount}</td>
                            <td className="whitespace-nowrap px-4 py-3.5">{formatInr(supplier.totalPaid)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-3 md:hidden">
                  {visible.map((supplier) => (
                    <button
                      key={supplier._id}
                      type="button"
                      onClick={() => setViewing(supplier)}
                      className="w-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-soft)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{supplier.name}</p>
                          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                            {categoryLabel(supplier.category, labels)} · {supplier.destination}
                          </p>
                        </div>
                        <p className="text-sm font-medium">{formatInr(supplier.totalPaid)}</p>
                      </div>
                      <p className="mt-3 text-sm">{supplier.mobile}</p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {supplier.transactionCount} {supplier.transactionCount === 1 ? 'payment' : 'payments'}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            )}
            {filtersOn && visible.length > 0 && (
              <p className="text-xs text-[var(--text-muted)]">
                {visible.length} of {suppliers.length} suppliers
              </p>
            )}
          </>
        )}

        <SupplierFormDrawer
          open={formOpen}
          supplier={editing}
          loading={saveMutation.isPending}
          error={formError}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={(values) => saveMutation.mutate(values)}
        />
        <SupplierDetailDrawer
          supplier={viewing}
          canEdit={can('manage_suppliers', 'edit')}
          canDelete={can('manage_suppliers', 'delete')}
          onClose={() => setViewing(null)}
          onEdit={(supplier) => {
            setViewing(null);
            setEditing(supplier);
            setFormError(null);
            setFormOpen(true);
          }}
          onDelete={setDeleteTarget}
        />
        {categoryOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <button type="button" className="absolute inset-0 bg-black/45" onClick={() => setCategoryOpen(false)} aria-label="Close" />
            <form
              className="relative z-10 w-full max-w-md space-y-4 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--solid)] p-6 shadow-[var(--shadow-soft)]"
              onSubmit={(event) => {
                event.preventDefault();
                if (!categoryLabelInput.trim()) {
                  setCategoryError('Enter a category name');
                  return;
                }
                createCategoryMutation.mutate();
              }}
            >
              <h2 className="font-display text-2xl">Add category</h2>
              <p className="text-sm text-[var(--text-secondary)]">Use any name that matches how you buy for a trip. Hotels, fuel, guides, permits.</p>
              <Input
                label="Category name"
                value={categoryLabelInput}
                error={categoryError ?? undefined}
                onChange={(event) => setCategoryLabelInput(event.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setCategoryOpen(false)}>Cancel</Button>
                <Button type="submit" loading={createCategoryMutation.isPending}>Add category</Button>
              </div>
            </form>
          </div>
        )}
        <ConfirmDialog
          open={Boolean(deleteCategoryId)}
          title="Delete category"
          description="This category will be removed if no supplier or expense is using it."
          confirmLabel="Delete category"
          loading={deleteCategoryMutation.isPending}
          onClose={() => setDeleteCategoryId(null)}
          onConfirm={() => deleteCategoryMutation.mutate()}
        />
        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete supplier"
          description={`${deleteTarget?.name ?? 'This supplier'} will be permanently removed from the directory.`}
          confirmLabel="Delete supplier"
          loading={deleteMutation.isPending}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate()}
        />
      </div>
    </PageTransition>
  );
}
