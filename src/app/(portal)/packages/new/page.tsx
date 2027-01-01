'use client';

import { useMutation } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import {
  applyPackageField,
  formatInr,
  PackageFormErrors,
  PackageFormValues,
  validatePackageForm,
} from '@/features/packages/package-math';
import { packagesService, type ProfitabilityRecord } from '@/features/packages/packages.service';

const emptyForm: PackageFormValues = {
  name: '',
  destination: '',
  days: '',
  nights: '',
  departureDate: '',
  returnDate: '',
  totalSeats: '',
  expectedTotalCost: '',
  sellingPricePerSeat: '',
  minimumSellingPricePerSeat: '',
};

export default function CreatePackagePage() {
  const { isSuperAdmin, can } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<PackageFormValues>(emptyForm);
  const [errors, setErrors] = useState<PackageFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ProfitabilityRecord | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const createMutation = useMutation({
    mutationFn: () =>
      packagesService.create({
        name: form.name.trim(),
        destination: form.destination.trim(),
        days: Number(form.days),
        nights: Number(form.nights),
        departureDate: form.departureDate,
        returnDate: form.returnDate,
        totalSeats: Number(form.totalSeats),
        expectedTotalCost: Number(form.expectedTotalCost),
        sellingPricePerSeat: Number(form.sellingPricePerSeat),
        minimumSellingPricePerSeat: Number(form.minimumSellingPricePerSeat),
      }),
    onSuccess: (created) => {
      router.push(`/packages/${created._id}`);
    },
    onError: (err) => {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not create the package.');
    },
  });

  useEffect(() => {
    const seats = Number(form.totalSeats);
    const base = Number(form.sellingPricePerSeat);
    const minimum = Number(form.minimumSellingPricePerSeat);
    const expenses = Number(form.expectedTotalCost);
    const ready =
      Number.isInteger(seats) &&
      seats > 0 &&
      base > 0 &&
      minimum > 0 &&
      minimum <= base &&
      expenses > 0;
    if (!ready) {
      setPreview(null);
      setPreviewError(null);
      return;
    }

    const timer = window.setTimeout(() => {
      packagesService
        .previewProfitability({
          totalSeats: seats,
          sellingPricePerSeat: base,
          minimumSellingPricePerSeat: minimum,
          expectedTotalCost: expenses,
        })
        .then((result) => {
          setPreview(result);
          setPreviewError(null);
        })
        .catch((err) => {
          setPreview(null);
          setPreviewError(err instanceof ApiClientError ? err.message : 'Could not calculate profitability.');
        });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [form.totalSeats, form.sellingPricePerSeat, form.minimumSellingPricePerSeat, form.expectedTotalCost]);

  if (isSuperAdmin) return null;

  const update = (key: keyof PackageFormValues, value: string) => {
    setForm((current) => applyPackageField(current, key, value));
    setErrors((current) => ({
      ...current,
      [key]: undefined,
      ...(key === 'days' || key === 'nights' || key === 'returnDate'
        ? { days: undefined, nights: undefined, departureDate: undefined, returnDate: undefined }
        : {}),
      ...(key === 'departureDate' ? { returnDate: undefined } : {}),
    }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validatePackageForm(form);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;
    createMutation.mutate();
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/packages"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" /> Packages
        </Link>
        <PageHeader
          eyebrow="Workspace"
          title="Create package"
          description="Enter the trip details and the price you will sell each seat for. Nothing is saved until you create the package."
        />

        {!can('manage_packages', 'add') ? (
          <p className="text-sm text-[var(--text-secondary)]">You cannot create packages.</p>
        ) : (
          <form
            noValidate
            onSubmit={submit}
            className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6"
          >
            {formError && (
              <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
                {formError}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Package name"
                  value={form.name}
                  error={errors.name}
                  onChange={(event) => update('name', event.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Destination"
                  value={form.destination}
                  error={errors.destination}
                  onChange={(event) => update('destination', event.target.value)}
                />
              </div>
              <Input
                label="Number of days"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={form.days}
                error={errors.days}
                onChange={(event) => update('days', event.target.value)}
              />
              <Input
                label="Number of nights"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={form.nights}
                error={errors.nights}
                onChange={(event) => update('nights', event.target.value)}
              />
              <Input
                label="Departure date"
                type="date"
                value={form.departureDate}
                error={errors.departureDate}
                onChange={(event) => update('departureDate', event.target.value)}
              />
              <Input
                label="Return date"
                type="date"
                min={form.departureDate || undefined}
                value={form.returnDate}
                error={errors.returnDate}
                onChange={(event) => update('returnDate', event.target.value)}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Total number of seats"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={form.totalSeats}
                  error={errors.totalSeats}
                  onChange={(event) => update('totalSeats', event.target.value)}
                />
              </div>
              <Input
                label="Expected total trip cost (₹)"
                type="number"
                inputMode="decimal"
                min={0.01}
                step={0.01}
                value={form.expectedTotalCost}
                error={errors.expectedTotalCost}
                onChange={(event) => update('expectedTotalCost', event.target.value)}
              />
              <Input
                label="Selling price per seat (₹)"
                type="number"
                inputMode="decimal"
                min={0.01}
                step={0.01}
                value={form.sellingPricePerSeat}
                error={errors.sellingPricePerSeat}
                onChange={(event) => update('sellingPricePerSeat', event.target.value)}
              />
              <Input
                label="Minimum selling price per seat (₹)"
                type="number"
                inputMode="decimal"
                min={0.01}
                step={0.01}
                value={form.minimumSellingPricePerSeat}
                error={errors.minimumSellingPricePerSeat}
                onChange={(event) => update('minimumSellingPricePerSeat', event.target.value)}
              />
            </div>
            {previewError && (
              <p className="text-xs text-[var(--danger)]">{previewError}</p>
            )}
            {preview && (
              <div className="space-y-3 rounded-2xl bg-[var(--bg-subtle)] p-4">
                <p className="text-xs font-medium text-[var(--text-secondary)]">Profitability preview</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <PreviewFigure label="Maximum potential revenue" value={formatInr(preview.maximumPotentialRevenue)} />
                  <PreviewFigure label="Expected expenses" value={formatInr(preview.expectedExpenses)} />
                  <PreviewFigure label="Expected profit" value={formatInr(preview.expectedProfit)} />
                  <PreviewFigure label="Expected profit margin" value={`${preview.expectedProfitMargin}%`} />
                  <PreviewFigure label="Break-even seats" value={String(preview.breakEvenSeats)} />
                  <PreviewFigure
                    label="Best revenue scenario"
                    value={`${preview.bestRevenueScenario.label} · ${formatInr(preview.bestRevenueScenario.revenue)}`}
                  />
                </div>
                <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                  {preview.scenarios.map((scenario) => (
                    <li key={scenario.label}>
                      {scenario.label}: {scenario.seats} seats · {formatInr(scenario.revenue)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Link href="/packages">
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" loading={createMutation.isPending}>
                Create package
              </Button>
            </div>
          </form>
        )}
      </div>
    </PageTransition>
  );
}

function PreviewFigure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}
