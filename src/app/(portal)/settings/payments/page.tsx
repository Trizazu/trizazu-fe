'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { cn } from '@/core/utils/cn';
import { formatDate } from '@/core/utils/greeting';
import { paymentsService, type PaymentIntegrationStatus } from '@/features/payments/payments.service';

const RESULT_COPY: Record<string, { tone: 'success' | 'error'; text: string }> = {
  connected: { tone: 'success', text: 'Razorpay is connected for this agency.' },
  denied: { tone: 'error', text: 'Razorpay authorization was cancelled.' },
  invalid_state: { tone: 'error', text: 'This Razorpay return link is invalid. Start the connection again.' },
  expired_state: { tone: 'error', text: 'This Razorpay connection request expired. Start again.' },
  reused_state: { tone: 'error', text: 'This Razorpay connection request was already used. Start again.' },
  error: { tone: 'error', text: 'Razorpay could not complete the connection. Try again.' },
};

function messageFrom(error: unknown, fallback: string) {
  return error instanceof ApiClientError ? error.message : fallback;
}

function statusLabel(status: PaymentIntegrationStatus) {
  if (status === 'CONNECTED') return 'Connected';
  if (status === 'CONNECTING') return 'Connecting';
  if (status === 'REVOKED') return 'Revoked';
  if (status === 'REAUTHORIZATION_REQUIRED') return 'Reconnect required';
  if (status === 'ERROR') return 'Error';
  return 'Disconnected';
}

function statusTone(status: PaymentIntegrationStatus): 'emerald' | 'amber' | 'stone' | 'danger' {
  if (status === 'CONNECTED') return 'emerald';
  if (status === 'CONNECTING' || status === 'REAUTHORIZATION_REQUIRED') return 'amber';
  if (status === 'REVOKED' || status === 'ERROR') return 'danger';
  return 'stone';
}

export default function PaymentSettingsPage() {
  const { isSuperAdmin, can } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [disconnectOpen, setDisconnectOpen] = useState(false);

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  useEffect(() => {
    const result = searchParams.get('razorpay');
    if (result && RESULT_COPY[result]) setNotice(RESULT_COPY[result]);
  }, [searchParams]);

  const integrationsQuery = useQuery({
    queryKey: ['payment-integrations'],
    queryFn: () => paymentsService.list(),
    enabled: !isSuperAdmin && can('manage_settings', 'read'),
  });

  const connectMutation = useMutation({
    mutationFn: () => paymentsService.connectRazorpay(),
    onSuccess: (result) => {
      window.location.assign(result.authorizationUrl);
    },
    onError: (error) => setNotice({ tone: 'error', text: messageFrom(error, 'Could not start Razorpay authorization.') }),
  });

  const disconnectMutation = useMutation({
    mutationFn: () => paymentsService.disconnectRazorpay(),
    onSuccess: async () => {
      setDisconnectOpen(false);
      setNotice({ tone: 'success', text: 'Razorpay disconnected. Existing booking payments were kept.' });
      await queryClient.invalidateQueries({ queryKey: ['payment-integrations'] });
    },
    onError: (error) => setNotice({ tone: 'error', text: messageFrom(error, 'Could not disconnect Razorpay.') }),
  });

  if (isSuperAdmin) return null;

  const data = integrationsQuery.data;
  const razorpay = data?.razorpay;
  const canEdit = can('manage_settings', 'edit');
  const needsReconnect =
    razorpay?.status === 'REVOKED' ||
    razorpay?.status === 'REAUTHORIZATION_REQUIRED' ||
    razorpay?.status === 'ERROR';

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Settings"
          title="Payments"
          description="Connect the agency Razorpay account that will collect customer payments."
        />

        {!can('manage_settings', 'read') ? (
          <p className="text-sm text-[var(--text-secondary)]">You do not have access to payment settings.</p>
        ) : integrationsQuery.isLoading ? (
          <p className="text-sm text-[var(--text-secondary)]">Loading payment integrations...</p>
        ) : integrationsQuery.isError || !data || !razorpay ? (
          <p className="text-sm text-[var(--danger)]">
            {integrationsQuery.error instanceof ApiClientError
              ? integrationsQuery.error.message
              : 'Could not load payment integrations.'}
          </p>
        ) : (
          <>
            {notice && (
              <div
                className={cn(
                  'rounded-2xl px-4 py-3 text-sm',
                  notice.tone === 'success'
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)]'
                    : 'bg-[var(--danger-soft)] text-[var(--danger)]',
                )}
              >
                {notice.text}
              </div>
            )}

            {!data.oauthConfigured && (
              <div className="rounded-2xl bg-[var(--accent-amber-soft)] px-4 py-3 text-sm text-[var(--accent-amber)]">
                Razorpay OAuth is waiting on a Technology Partner application. Connect stays unavailable until Razorpay issues client credentials.
              </div>
            )}

            <section className="grid gap-4 lg:grid-cols-3">
              <article className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] lg:col-span-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0C2451] text-sm font-semibold text-white">
                      R
                    </span>
                    <div>
                      <h2 className="font-display text-xl">Razorpay</h2>
                      <p className="text-xs text-[var(--text-secondary)]">Merchant account</p>
                    </div>
                  </div>
                  <Badge tone={statusTone(razorpay.status)}>{statusLabel(razorpay.status)}</Badge>
                </div>

                <dl className="mt-5 space-y-3 text-sm">
                  <Row label="Account" value={razorpay.razorpayAccountId || 'Not connected'} />
                  <Row label="Mode" value={razorpay.mode === 'live' ? 'Live' : razorpay.mode === 'test' ? 'Test' : '—'} />
                  <Row
                    label="Last connected"
                    value={razorpay.connectedAt ? formatDate(razorpay.connectedAt) : '—'}
                  />
                </dl>

                {razorpay.lastError && (
                  <p className="mt-4 text-xs text-[var(--danger)]">{razorpay.lastError}</p>
                )}

                {canEdit && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {razorpay.status !== 'CONNECTED' && (
                      <Button
                        loading={connectMutation.isPending}
                        disabled={!data.oauthConfigured}
                        onClick={() => connectMutation.mutate()}
                      >
                        {needsReconnect ? 'Reconnect Razorpay' : 'Connect Razorpay'}
                      </Button>
                    )}
                    {razorpay.status === 'CONNECTED' && (
                      <Button variant="secondary" onClick={() => setDisconnectOpen(true)}>
                        Disconnect
                      </Button>
                    )}
                  </div>
                )}
              </article>

              <ComingSoonCard name="PhonePe" />
              <ComingSoonCard name="Paytm" />
            </section>
          </>
        )}

        <ConfirmDialog
          open={disconnectOpen}
          title="Disconnect Razorpay"
          description="New Razorpay payments will stop for this agency. Existing booking payments stay in the records."
          confirmLabel="Disconnect"
          loading={disconnectMutation.isPending}
          onClose={() => setDisconnectOpen(false)}
          onConfirm={() => disconnectMutation.mutate()}
        />
      </div>
    </PageTransition>
  );
}

function ComingSoonCard({ name }: { name: string }) {
  return (
    <article className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl">{name}</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Payment collection is not available yet.</p>
        </div>
        <Badge>Coming Soon</Badge>
      </div>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[var(--text-muted)]">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
