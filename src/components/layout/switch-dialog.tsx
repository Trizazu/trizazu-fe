'use client';

import { ArrowRight, Building2, ShieldCheck, UserRound } from 'lucide-react';
import { businessTypeLabel, moduleLabel } from '@/core/utils/modules';
import { AgencyRecord } from '@/features/agencies/agencies.service';
import { Button } from '../ui/button';
import { Modal } from '../ui/modal';

export function SwitchDialog({
  agency,
  open,
  loading,
  onClose,
  onConfirm,
}: {
  agency: AgencyRecord | null;
  open: boolean;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!agency) return null;

  const city = [agency.address?.city, agency.address?.state].filter(Boolean).join(', ');

  return (
    <Modal open={open} onClose={onClose}>
      <div className="relative overflow-hidden bg-[#13261e] px-6 py-6 text-stone-100">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-400/15 blur-2xl" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">
          Switch account
        </p>
        <h2 className="font-display mt-1 text-2xl">Enter {agency.agencyName}</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-emerald-100/70">
          You will see this client portal as their owner. Super Admin stays attached, so you can switch back at any time.
        </p>
      </div>
      <div className="space-y-4 px-6 py-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="rounded-2xl bg-[var(--bg-subtle)] px-3 py-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">From</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-primary)]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-medium">Super Admin</span>
                <span className="block text-[11px] text-[var(--text-muted)]">Platform</span>
              </span>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[var(--accent-amber-strong)]" />
          <div className="rounded-2xl bg-[var(--accent-amber-soft)] px-3 py-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--accent-amber)]">To</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/70 text-[var(--accent-amber)] dark:bg-black/20">
                <UserRound className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{agency.agencyName}</span>
                <span className="block text-[11px] text-[var(--text-muted)]">Owner view</span>
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-primary)]">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-medium text-[var(--text-primary)]">{agency.agencyName}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {agency.agencyCode} · {businessTypeLabel(agency.businessType)}
                {city ? ` · ${city}` : ''}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {agency.email} · {agency.phone}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {agency.enabledModules.slice(0, 6).map((mod) => (
              <span
                key={mod}
                className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
              >
                {moduleLabel(mod)}
              </span>
            ))}
            {agency.enabledModules.length > 6 && (
              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                +{agency.enabledModules.length - 6} more
              </span>
            )}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Support actions happen inside this client workspace. Staff, modules, and permissions stay scoped to {agency.agencyName}.
        </p>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Stay as Super Admin
          </Button>
          <Button variant="amber" loading={loading} onClick={onConfirm}>
            Switch into client <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
