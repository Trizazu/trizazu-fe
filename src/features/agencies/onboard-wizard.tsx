'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ApiClientError } from '@/core/api/http-client';
import {
  agenciesService,
  BUSINESS_TYPES,
} from '@/features/agencies/agencies.service';
import { rolesService } from '@/features/roles/roles.service';

const STEPS = [
  { id: 1, title: 'Business', hint: 'Who this client is' },
  { id: 2, title: 'Location', hint: 'Where they operate' },
  { id: 3, title: 'Owner login', hint: 'Email they will use' },
  { id: 4, title: 'Access', hint: 'Modules and review' },
];

export function OnboardWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    agencyName: '',
    legalName: '',
    businessType: 'TOUR_OPERATOR',
    email: '',
    phone: '',
    website: '',
    gstNumber: '',
    panNumber: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    ownerPassword: '',
    enabledModules: [] as string[],
  });

  const schemaQuery = useQuery({
    queryKey: ['access-control-schema'],
    queryFn: () => rolesService.getSchema(),
  });

  const agencyModules = useMemo(
    () =>
      (schemaQuery.data?.modules ?? []).filter(
        (m) => m.key !== 'manage_agencies' && m.key !== 'manage_roles',
      ),
    [schemaQuery.data],
  );

  const selectedModules =
    form.enabledModules.length > 0
      ? form.enabledModules
      : schemaQuery.data?.defaultAgencyModules ?? [];

  const createMutation = useMutation({
    mutationFn: () =>
      agenciesService.create({
        agencyName: form.agencyName,
        legalName: form.legalName || undefined,
        email: form.email,
        phone: form.phone,
        website: form.website || undefined,
        businessType: form.businessType,
        gstNumber: form.gstNumber || undefined,
        panNumber: form.panNumber || undefined,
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
        enabledModules: selectedModules,
        owner: {
          fullName: form.ownerName,
          email: form.ownerEmail,
          phone: form.ownerPhone || form.phone,
          password: form.ownerPassword,
        },
      }),
    onSuccess: (res) => {
      router.push('/agencies?created=1');
    },
    onError: (err) => {
      setError(err instanceof ApiClientError ? err.message : 'Could not create agency');
    },
  });

  const canNext = () => {
    if (step === 1) return form.agencyName && form.email && form.phone;
    if (step === 2) return true;
    if (step === 3) return form.ownerName && form.ownerEmail && form.ownerPassword.length >= 8;
    return true;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="h-fit rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)]">
        {STEPS.map((item) => {
          const done = step > item.id;
          const active = step === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => item.id < step && setStep(item.id)}
              className={`mb-1 flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left ${
                active ? 'bg-[var(--brand-soft)]' : ''
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                  done || active
                    ? 'bg-[var(--brand-primary)] text-white dark:text-stone-950'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : item.id}
              </span>
              <span>
                <span className="block text-sm font-medium text-[var(--text-primary)]">
                  {item.title}
                </span>
                <span className="block text-[11px] text-[var(--text-muted)]">{item.hint}</span>
              </span>
            </button>
          );
        })}
      </aside>

      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-soft)]">
        {error && (
          <div className="mb-4 rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Agency name *" value={form.agencyName} onChange={(e) => setForm({ ...form, agencyName: e.target.value })} />
            <Input label="Legal name" value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
            <Select label="Business type" value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })}>
              {BUSINESS_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </Select>
            <Input label="Website" placeholder="https://" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            <Input label="Agency email *" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="GST number" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
            <Input label="PAN number" value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} />
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Address line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
            <Input label="Address line 2" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} />
            <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <Input label="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            <Input label="Pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
            <Input label="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            <Input label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            <Input label="Timezone" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Owner full name *" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
            <Input label="Owner phone" value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} />
            <Input label="Login email *" type="email" value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} />
            <Input label="Initial password *" type="password" minLength={8} value={form.ownerPassword} onChange={(e) => setForm({ ...form, ownerPassword: e.target.value })} />
            <p className="md:col-span-2 text-xs text-[var(--text-muted)]">
              This email is the owner login. After sign-in they can add staff from their Team page.
            </p>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="grid gap-3 md:grid-cols-2">
              {agencyModules.map((mod) => {
                const checked = selectedModules.includes(mod.key);
                return (
                  <label
                    key={mod.key}
                    className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-subtle)] px-4 py-3"
                  >
                    <span>
                      <span className="block text-sm font-medium">{mod.label}</span>
                      <span className="block text-[11px] text-[var(--text-muted)]">{mod.key}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setForm({
                          ...form,
                          enabledModules: checked
                            ? selectedModules.filter((k) => k !== mod.key)
                            : [...selectedModules, mod.key],
                        })
                      }
                      className="h-4 w-4 accent-[var(--brand-primary)]"
                    />
                  </label>
                );
              })}
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-4 text-sm">
              <p className="font-medium">{form.agencyName || 'Untitled agency'}</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Owner login: {form.ownerEmail || '—'} · {selectedModules.length} modules
              </p>
            </div>
          </div>
        )}

        <div className="mt-8 flex justify-between">
          <Button variant="secondary" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
          {step < 4 ? (
            <Button disabled={!canNext()} onClick={() => setStep((s) => s + 1)}>
              Continue
            </Button>
          ) : (
            <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>
              Create agency & owner login
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
