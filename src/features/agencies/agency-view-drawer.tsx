'use client';

import { Badge } from '@/components/ui/badge';
import { Drawer } from '@/components/ui/drawer';
import { formatDate, initials } from '@/core/utils/greeting';
import { businessTypeLabel, moduleLabel } from '@/core/utils/modules';
import { AgencyRecord } from './agencies.service';

export function AgencyViewDrawer({
  agency,
  open,
  loading,
  onClose,
}: {
  agency: AgencyRecord | null;
  open: boolean;
  loading?: boolean;
  onClose: () => void;
}) {
  const address = agency?.address ?? {};
  const addressText =
    [address.line1, address.line2, address.city, address.state, address.pincode, address.country]
      .filter(Boolean)
      .join(', ') || '—';

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={agency?.agencyName ?? 'Agency details'}
      subtitle={agency ? `${agency.agencyCode} · onboarded ${formatDate(agency.createdAt)}` : 'Loading client details'}
      widthClass="max-w-xl"
    >
      {loading && !agency ? (
        <p className="text-sm text-[var(--text-muted)]">Loading agency details...</p>
      ) : agency ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-soft)] font-display text-lg text-[var(--brand-primary)]">
              {initials(agency.agencyName)}
            </span>
            <div>
              <p className="font-medium text-[var(--text-primary)]">{agency.agencyName}</p>
              <p className="text-xs text-[var(--text-muted)]">{businessTypeLabel(agency.businessType)}</p>
              <div className="mt-2">
                <Badge tone={agency.status === 'ACTIVE' ? 'emerald' : 'danger'}>{agency.status}</Badge>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Detail label="Legal name" value={agency.legalName || '—'} />
            <Detail label="Agency email" value={agency.email} />
            <Detail label="Phone" value={agency.phone} />
            <Detail label="Website" value={agency.website || '—'} />
            <Detail label="GST" value={agency.gstNumber || '—'} />
            <Detail label="PAN" value={agency.panNumber || '—'} />
            <Detail label="Currency" value={agency.currency || 'INR'} />
            <Detail label="Timezone" value={agency.timezone || 'Asia/Kolkata'} />
            <div className="col-span-2">
              <Detail label="Address" value={addressText} />
            </div>
          </dl>

          <div>
            <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">Enabled modules</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(agency.enabledModules ?? []).map((mod) => (
                <Badge key={mod} tone="emerald">
                  {moduleLabel(mod)}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">Agency not found.</p>
      )}
    </Drawer>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{label}</dt>
      <dd className="mt-1 text-[var(--text-primary)]">{value}</dd>
    </div>
  );
}
