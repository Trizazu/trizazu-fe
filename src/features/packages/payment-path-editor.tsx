'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/core/api/http-client';
import { Can } from '@/core/auth/can.component';
import { cn } from '@/core/utils/cn';
import {
  PAYMENT_PATH_FIELD_LABELS,
  paymentPathService,
  type PaymentPathCopy,
  type PaymentPathFieldRule,
  type PaymentPathFields,
  type PaymentPathRecord,
  type PaymentPathTemplate,
} from './payment-path.service';

const TEMPLATES: Array<{ id: PaymentPathTemplate; label: string; hint: string }> = [
  { id: 'CLASSIC', label: 'Classic', hint: 'Stacked trip summary, form and QR' },
  { id: 'COMPACT', label: 'Compact', hint: 'Tighter layout for phone checkout' },
  { id: 'TICKET', label: 'Ticket', hint: 'Boarding-pass style pay page' },
];

export function PaymentPathEditor({
  packageId,
  packageName,
  locked,
}: {
  packageId: string;
  packageName: string;
  locked: boolean;
}) {
  const queryClient = useQueryClient();
  const pathQuery = useQuery({
    queryKey: ['package-payment-path', packageId],
    queryFn: () => paymentPathService.get(packageId),
  });
  const [draft, setDraft] = useState<PaymentPathRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (pathQuery.data) setDraft(pathQuery.data);
  }, [pathQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!draft) throw new Error('Payment path is not loaded');
      return paymentPathService.save(packageId, {
        template: draft.template,
        senderWhatsappNumber: draft.senderWhatsappNumber.trim(),
        fields: draft.fields,
        copy: draft.copy,
      });
    },
    onSuccess: async (next) => {
      setDraft(next);
      setError(null);
      setSaved(true);
      queryClient.setQueryData(['package-payment-path', packageId], next);
    },
    onError: (err) => {
      setSaved(false);
      setError(err instanceof ApiClientError ? err.message : 'Could not save the payment path.');
    },
  });

  if (pathQuery.isLoading || !draft) {
    return (
      <p className={cn('text-sm', pathQuery.isError ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]')}>
        {pathQuery.isError ? 'Could not load the payment path.' : 'Loading payment path...'}
      </p>
    );
  }

  const updateField = (key: keyof PaymentPathFields, patch: Partial<PaymentPathFieldRule>) => {
    setSaved(false);
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current.fields[key], ...patch };
      if (!next.enabled) next.required = false;
      return { ...current, fields: { ...current.fields, [key]: next } };
    });
  };

  const updateCopy = (key: keyof PaymentPathCopy, value: string | boolean) => {
    setSaved(false);
    setDraft((current) => (current ? { ...current, copy: { ...current.copy, [key]: value } } : current));
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
      <div className="space-y-5">
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            Pay page template
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                disabled={locked}
                onClick={() => {
                  setSaved(false);
                  setDraft((current) => (current ? { ...current, template: template.id } : current));
                }}
                className={cn(
                  'rounded-2xl border px-4 py-3 text-left',
                  draft.template === template.id
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]',
                )}
              >
                <p className="text-sm font-medium">{template.label}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{template.hint}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            Traveller fields
          </p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Seat count stays locked to the hold. These fields only change what the customer fills on this package pay page.
          </p>
          <div className="mt-4 space-y-3">
            {PAYMENT_PATH_FIELD_LABELS.map((field) => (
              <div
                key={field.key}
                className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium">{field.label}</p>
                  <p className="text-xs text-[var(--text-muted)]">{field.hint}</p>
                </div>
                <div className="flex gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.fields[field.key].enabled}
                      disabled={locked}
                      onChange={(event) => updateField(field.key, { enabled: event.target.checked })}
                    />
                    Show
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.fields[field.key].required}
                      disabled={locked || !draft.fields[field.key].enabled}
                      onChange={(event) => updateField(field.key, { required: event.target.checked })}
                    />
                    Required
                  </label>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            Pay page copy
          </p>
          <Input
            label="Headline"
            value={draft.copy.headline}
            disabled={locked}
            onChange={(event) => updateCopy('headline', event.target.value)}
          />
          <Input
            label="Intro"
            value={draft.copy.intro}
            disabled={locked}
            onChange={(event) => updateCopy('intro', event.target.value)}
          />
          <Input
            label="Thank-you title"
            value={draft.copy.thankYouTitle}
            disabled={locked}
            onChange={(event) => updateCopy('thankYouTitle', event.target.value)}
          />
          <Input
            label="Thank-you message"
            value={draft.copy.thankYouMessage}
            disabled={locked}
            onChange={(event) => updateCopy('thankYouMessage', event.target.value)}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft.copy.showTicket}
              disabled={locked}
              onChange={(event) => updateCopy('showTicket', event.target.checked)}
            />
            Show the booking ticket after payment
          </label>
        </section>

        <section className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            WhatsApp sender
          </p>
          <Input
            label="Sender WhatsApp number"
            inputMode="numeric"
            placeholder="9876543210"
            value={draft.senderWhatsappNumber}
            disabled={locked}
            onChange={(event) => {
              setSaved(false);
              setDraft((current) =>
                current ? { ...current, senderWhatsappNumber: event.target.value.replace(/\D/g, '').slice(0, 10) } : current,
              );
            }}
          />
          <p className="text-xs text-[var(--text-muted)]">
            Stored for this package so later WhatsApp delivery can use it. Meta is not connected yet, so messages are not sent from this number.
          </p>
        </section>

        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        {saved && <p className="text-sm text-[var(--brand-primary)]">Payment path saved for {packageName.trim()}.</p>}
        {!locked && (
          <Can module="manage_packages" action="edit">
            <Button type="button" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              Save payment path
            </Button>
          </Can>
        )}
      </div>

      <PaymentPathPreview draft={draft} packageName={packageName} />
    </div>
  );
}

function PaymentPathPreview({ draft, packageName }: { draft: PaymentPathRecord; packageName: string }) {
  const ticket = draft.template === 'TICKET';
  return (
    <section
      className={cn(
        'h-fit space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6',
        ticket && 'border-dashed',
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">Pay page preview</p>
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">Operator</p>
        <h2 className="font-display mt-1 text-2xl">{packageName}</h2>
        <p className="mt-2 text-sm font-medium">{draft.copy.headline}</p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{draft.copy.intro}</p>
      </div>
      <div className={cn('space-y-2', draft.template === 'COMPACT' && 'text-sm')}>
        {PAYMENT_PATH_FIELD_LABELS.filter((field) => draft.fields[field.key].enabled).map((field) => (
          <div key={field.key} className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm">
            {field.label}
            {draft.fields[field.key].required ? ' *' : ''}
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-[var(--bg-subtle)] px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
        Package QR appears here on each booking link
      </div>
      <div className="rounded-2xl border border-[var(--border-subtle)] px-4 py-4">
        <p className="font-display text-lg">{draft.copy.thankYouTitle}</p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{draft.copy.thankYouMessage}</p>
        {draft.copy.showTicket ? (
          <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">Ticket shown after payment</p>
        ) : null}
      </div>
    </section>
  );
}
