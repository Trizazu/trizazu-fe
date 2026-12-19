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
  PackageFormErrors,
  PackageFormValues,
  validatePackageForm,
} from '@/features/packages/package-math';
import { packagesService } from '@/features/packages/packages.service';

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
};

export default function CreatePackagePage() {
  const { isSuperAdmin, can } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<PackageFormValues>(emptyForm);
  const [errors, setErrors] = useState<PackageFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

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
      }),
    onSuccess: (created) => {
      router.push(`/packages/${created._id}`);
    },
    onError: (err) => {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not create the package.');
    },
  });

  if (isSuperAdmin) return null;

  const update = (key: keyof PackageFormValues, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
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
            </div>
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
