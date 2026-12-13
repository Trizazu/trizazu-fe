'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { rolesService } from '@/features/roles/roles.service';
import { AgencyRecord, BUSINESS_TYPES } from './agencies.service';

export function AgencyEditDrawer({
  agency,
  open,
  loading,
  error,
  onClose,
  onSave,
}: {
  agency: AgencyRecord | null;
  open: boolean;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onSave: (payload: {
    agencyName: string;
    legalName: string;
    email: string;
    phone: string;
    website: string;
    gstNumber: string;
    panNumber: string;
    businessType: string;
    currency: string;
    timezone: string;
    address: {
      line1: string;
      line2: string;
      city: string;
      state: string;
      country: string;
      pincode: string;
    };
    enabledModules: string[];
  }) => void;
}) {
  const [form, setForm] = useState({
    agencyName: '',
    legalName: '',
    email: '',
    phone: '',
    website: '',
    gstNumber: '',
    panNumber: '',
    businessType: 'TOUR_OPERATOR',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    line1: '',
    line2: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
  });
  const [enabledModules, setEnabledModules] = useState<string[]>([]);

  const schemaQuery = useQuery({
    queryKey: ['access-control-schema'],
    queryFn: () => rolesService.getSchema(),
    enabled: open,
  });

  const agencyModules = useMemo(
    () =>
      (schemaQuery.data?.modules ?? []).filter(
        (m) => m.key !== 'manage_agencies' && m.key !== 'manage_roles',
      ),
    [schemaQuery.data],
  );

  useEffect(() => {
    if (!agency) return;
    setForm({
      agencyName: agency.agencyName ?? '',
      legalName: agency.legalName ?? '',
      email: agency.email ?? '',
      phone: agency.phone ?? '',
      website: agency.website ?? '',
      gstNumber: agency.gstNumber ?? '',
      panNumber: agency.panNumber ?? '',
      businessType: agency.businessType ?? 'TOUR_OPERATOR',
      currency: agency.currency ?? 'INR',
      timezone: agency.timezone ?? 'Asia/Kolkata',
      line1: agency.address?.line1 ?? '',
      line2: agency.address?.line2 ?? '',
      city: agency.address?.city ?? '',
      state: agency.address?.state ?? '',
      country: agency.address?.country ?? 'India',
      pincode: agency.address?.pincode ?? '',
    });
    setEnabledModules(agency.enabledModules ?? []);
  }, [agency]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Edit ${agency?.agencyName ?? 'agency'}`}
      subtitle="Update client business details and module access."
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            agencyName: form.agencyName,
            legalName: form.legalName,
            email: form.email,
            phone: form.phone,
            website: form.website,
            gstNumber: form.gstNumber,
            panNumber: form.panNumber,
            businessType: form.businessType,
            currency: form.currency,
            timezone: form.timezone,
            address: {
              line1: form.line1,
              line2: form.line2,
              city: form.city,
              state: form.state,
              country: form.country,
              pincode: form.pincode,
            },
            enabledModules,
          });
        }}
      >
        {error && (
          <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
            {error}
          </div>
        )}
        <Input label="Agency name *" required value={form.agencyName} onChange={(e) => setForm({ ...form, agencyName: e.target.value })} />
        <Input label="Legal name" value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
        <Select label="Business type" value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })}>
          {BUSINESS_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </Select>
        <Input label="Agency email *" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Phone *" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Input label="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
        <Input label="GST number" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
        <Input label="PAN number" value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} />
        <Input label="Address line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
        <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        <Input label="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
        <Input label="Pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
        <div>
          <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Sidebar modules</p>
          <div className="grid gap-2">
            {agencyModules.map((mod) => {
              const checked = enabledModules.includes(mod.key);
              return (
                <label
                  key={mod.key}
                  className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-subtle)] px-4 py-3"
                >
                  <span className="text-sm">{mod.label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setEnabledModules((prev) =>
                        checked ? prev.filter((key) => key !== mod.key) : [...prev, mod.key],
                      )
                    }
                    className="h-4 w-4 accent-[var(--brand-primary)]"
                  />
                </label>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Save changes
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
