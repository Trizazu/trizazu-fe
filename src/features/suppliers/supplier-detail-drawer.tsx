'use client';

import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { Badge } from '@/components/ui/badge';
import { ApiClientError } from '@/core/api/http-client';
import { formatDateOnly, formatInr } from '@/features/packages/package-math';
import { categoryLabel } from './supplier-form';
import { suppliersService, type SupplierRecord } from './suppliers.service';

export function SupplierDetailDrawer({
  supplier,
  canEdit,
  canDelete,
  onClose,
  onEdit,
  onDelete,
}: {
  supplier: SupplierRecord | null;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onEdit: (supplier: SupplierRecord) => void;
  onDelete: (supplier: SupplierRecord) => void;
}) {
  const detailQuery = useQuery({
    queryKey: ['supplier', supplier?._id],
    queryFn: () => suppliersService.get(supplier!._id),
    enabled: Boolean(supplier?._id),
  });

  const detail = detailQuery.data;
  const transactions = detail?.transactions ?? [];

  return (
    <Drawer
      open={Boolean(supplier)}
      onClose={onClose}
      title={supplier?.name ?? 'Supplier'}
      subtitle={supplier ? categoryLabel(supplier.category) : undefined}
      widthClass="max-w-xl"
    >
      {supplier && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge tone="amber">{categoryLabel(supplier.category)}</Badge>
            <Badge tone="stone">
              {supplier.transactionCount} {supplier.transactionCount === 1 ? 'payment' : 'payments'}
            </Badge>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Destination" value={supplier.destination} />
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">Contact number</dt>
              <dd className="mt-1 text-sm">
                <a href={`tel:+91${supplier.mobile}`} className="font-medium text-[var(--brand-primary)] underline">
                  {supplier.mobile}
                </a>
              </dd>
            </div>
            <Field label="Total paid" value={formatInr(detail?.totalPaid ?? supplier.totalPaid)} />
            <Field
              label="Last payment"
              value={
                (detail?.lastAmount ?? supplier.lastAmount) == null
                  ? '—'
                  : formatInr(detail?.lastAmount ?? supplier.lastAmount ?? 0)
              }
            />
          </dl>

          <div>
            <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">Payment history</p>
            {detailQuery.isLoading ? (
              <p className="mt-2 text-sm text-[var(--text-secondary)]">Loading payments...</p>
            ) : detailQuery.isError ? (
              <p className="mt-2 text-sm text-[var(--danger)]">
                {detailQuery.error instanceof ApiClientError
                  ? detailQuery.error.message
                  : 'Could not load payments.'}
              </p>
            ) : transactions.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--text-muted)]">No payments recorded yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                {transactions.map((item) => (
                  <li key={item._id} className="flex items-start justify-between gap-3 px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.packageName}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {formatDateOnly(item.date)}
                        {item.destination ? ` · ${item.destination}` : ''}
                      </p>
                      {item.hasBill && (
                        <a
                          href={suppliersService.billHref(supplier._id, item._id)}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-block text-xs font-medium text-[var(--brand-primary)] underline"
                        >
                          {item.billOriginalName || 'View bill'}
                        </a>
                      )}
                    </div>
                    <p className="shrink-0 text-sm font-medium">{formatInr(item.amount)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
            {canEdit && (
              <Button type="button" variant="secondary" onClick={() => onEdit(supplier)}>
                Edit
              </Button>
            )}
            {canDelete && (
              <Button type="button" variant="danger" onClick={() => onDelete(supplier)}>
                Delete
              </Button>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{label}</dt>
      <dd className="mt-1 text-sm text-[var(--text-primary)]">{value}</dd>
    </div>
  );
}
