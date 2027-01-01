'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/core/api/http-client';
import { cn } from '@/core/utils/cn';
import { formatHoldRemaining } from '@/features/bookings/booking-math';
import {
  checkoutService,
  type CheckoutOrderView,
  type PublicCheckoutView,
  type PublicPaymentPath,
} from '@/features/checkout/checkout.service';
import { formatDateOnly, formatInr } from '@/features/packages/package-math';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function messageFrom(error: unknown, fallback: string) {
  return error instanceof ApiClientError ? error.message : fallback;
}

function isIndianMobile(value: string) {
  return /^[6-9]\d{9}$/.test(value.trim());
}

async function loadCheckoutScript() {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[data-razorpay-checkout]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Could not load Razorpay Checkout')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Razorpay Checkout'));
    document.body.appendChild(script);
  });
}

export default function PublicCheckoutPage() {
  const params = useParams<{ token: string }>();
  const token = Array.isArray(params.token) ? params.token[0] : params.token;
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [instagramId, setInstagramId] = useState('');
  const [passengers, setPassengers] = useState<Record<number, string>>({});
  const [passengerPhones, setPassengerPhones] = useState<Record<number, string>>({});
  const [hydrated, setHydrated] = useState(false);
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);

  const checkoutQuery = useQuery({
    queryKey: ['public-checkout', token],
    queryFn: () => checkoutService.get(token),
    enabled: Boolean(token),
    retry: false,
    refetchInterval: (query) => {
      const status = query.state.data?.checkoutStatus;
      return status === 'OPEN' ? 3000 : false;
    },
  });

  const checkout = checkoutQuery.data;
  const path = checkout?.paymentPath;

  useEffect(() => {
    if (!checkout || hydrated) return;
    setCustomerName(checkout.customerName || '');
    setMobile(checkout.mobile || '');
    setEmail(checkout.email || '');
    setEmergencyContact(checkout.emergencyContact || '');
    setInstagramId(checkout.instagramId || '');
    setPassengers(
      Object.fromEntries(checkout.seats.map((seat) => [seat.seatNumber, seat.passengerName || ''])),
    );
    setPassengerPhones(
      Object.fromEntries(checkout.seats.map((seat) => [seat.seatNumber, seat.passengerPhone || ''])),
    );
    setHydrated(true);
  }, [checkout, hydrated]);

  const saveMutation = useMutation({
    mutationFn: () =>
      checkoutService.saveTravellers(token, {
        customerName: customerName.trim() || undefined,
        mobile: mobile.trim() || undefined,
        email: email.trim() || undefined,
        emergencyContact: emergencyContact.trim() || undefined,
        instagramId: instagramId.trim() || undefined,
        passengers: (checkout?.seats ?? []).map((seat) => ({
          seatNumber: seat.seatNumber,
          passengerName: (passengers[seat.seatNumber] ?? '').trim() || undefined,
          passengerPhone: (passengerPhones[seat.seatNumber] ?? '').trim() || undefined,
        })),
      }),
    onSuccess: async () => {
      setNotice({ tone: 'success', text: 'Traveller details saved.' });
      await checkoutQuery.refetch();
    },
    onError: (error) => setNotice({ tone: 'error', text: messageFrom(error, 'Could not save traveller details.') }),
  });

  const payMutation = useMutation({
    mutationFn: () => checkoutService.createOrder(token),
    onSuccess: async (order) => {
      try {
        await openRazorpay(order);
      } catch (error) {
        setNotice({ tone: 'error', text: error instanceof Error ? error.message : 'Could not open Razorpay Checkout.' });
      }
    },
    onError: (error) => setNotice({ tone: 'error', text: messageFrom(error, 'Could not start payment.') }),
  });

  const remaining = useMemo(
    () => formatHoldRemaining(checkout?.holdExpiresAt, Date.now()),
    [checkout?.holdExpiresAt],
  );

  const submitTravellers = (event: FormEvent) => {
    event.preventDefault();
    if (!path) return;
    const error = validatePath(path, {
      customerName,
      mobile,
      email,
      emergencyContact,
      instagramId,
      seats: checkout?.seats ?? [],
      passengers,
      passengerPhones,
    });
    if (error) {
      setNotice({ tone: 'error', text: error });
      return;
    }
    saveMutation.mutate();
  };

  const openRazorpay = async (order: CheckoutOrderView) => {
    await loadCheckoutScript();
    if (!window.Razorpay) throw new Error('Razorpay Checkout is unavailable.');
    const razorpay = new window.Razorpay({
      key: order.publicToken,
      amount: order.amount,
      currency: order.currency,
      name: order.operatorName,
      description: order.packageName,
      order_id: order.orderId,
      prefill: {
        name: order.customerName,
        email: order.email,
        contact: order.mobile,
      },
      handler: () => {
        setPaymentSubmitted(true);
        setNotice({
          tone: 'success',
          text: 'Payment submitted. The booking stays pending until Razorpay confirms the payment.',
        });
      },
      modal: {
        ondismiss: () => {
          setNotice({ tone: 'error', text: 'Payment was not completed. You can try again while the hold is active.' });
        },
      },
    });
    razorpay.open();
  };

  const compact = path?.template === 'COMPACT';
  const ticket = path?.template === 'TICKET';

  return (
    <main className="min-h-screen bg-[var(--bg-app)] px-4 py-8 text-[var(--text-primary)]">
      <div className={cn('mx-auto w-full space-y-5', compact ? 'max-w-md' : 'max-w-lg')}>
        {checkoutQuery.isLoading ? (
          <p className="text-sm text-[var(--text-secondary)]">Loading payment details...</p>
        ) : checkoutQuery.isError || !checkout || !path ? (
          <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-soft)]">
            <h1 className="font-display text-2xl">Payment link unavailable</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {checkoutQuery.error instanceof ApiClientError
                ? checkoutQuery.error.message
                : 'This payment link is invalid or no longer available.'}
            </p>
          </section>
        ) : checkout.checkoutStatus === 'CONFIRMED' ? (
          <ThankYouScreen checkout={checkout} path={path} />
        ) : (
          <>
            <header className={cn('space-y-2', ticket && 'rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5')}>
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">{checkout.operatorName}</p>
              <h1 className="font-display text-3xl">{checkout.packageName}</h1>
              <p className="text-sm text-[var(--text-secondary)]">
                {checkout.destination} · {formatDateOnly(checkout.departureDate)}
              </p>
              <p className="text-sm font-medium">{path.copy.headline}</p>
              <p className="text-sm text-[var(--text-secondary)]">{path.copy.intro}</p>
            </header>

            {notice && (
              <div
                className={
                  notice.tone === 'success'
                    ? 'rounded-2xl bg-[var(--brand-soft)] px-4 py-3 text-sm text-[var(--brand-primary)]'
                    : 'rounded-2xl bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]'
                }
              >
                {notice.text}
              </div>
            )}

            <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
              <dl className="space-y-3 text-sm">
                <Row label="Seats" value={checkout.seats.map((seat) => seat.seatNumber).join(', ')} />
                <Row label="Amount" value={formatInr(checkout.amount)} />
                <Row label="Hold" value={checkout.checkoutStatus === 'OPEN' ? remaining || 'Active' : checkout.checkoutStatus} />
              </dl>
            </section>

            {checkout.checkoutStatus === 'OPEN' && token ? (
              <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-center shadow-[var(--shadow-soft)]">
                <img
                  src={checkoutService.qrSvgUrl(token)}
                  alt="Payment QR"
                  className={cn('mx-auto rounded-2xl object-cover', compact ? 'h-56 w-44' : 'h-72 w-56')}
                />
                <p className="mt-3 text-sm text-[var(--text-secondary)]">
                  Scan this QR to open checkout. The booking confirms only after Razorpay captures the payment.
                </p>
              </section>
            ) : null}

            {checkout.checkoutStatus === 'EXPIRED' ? (
              <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <h2 className="font-display text-xl">This hold has expired</h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  The reserved seats have been released. Ask the operator for a new payment link.
                </p>
              </section>
            ) : paymentSubmitted ? (
              <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <h2 className="font-display text-xl">Payment submitted</h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  Razorpay received the payment attempt. The operator will see the booking as confirmed after payment verification.
                </p>
              </section>
            ) : (
              <>
                <form
                  onSubmit={submitTravellers}
                  className={cn(
                    'space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]',
                    ticket && 'border-dashed',
                  )}
                >
                  <h2 className="font-display text-xl">Traveller details</h2>
                  {path.fields.leadName.enabled ? (
                    <Input
                      label={path.fields.leadName.required ? 'Lead traveller *' : 'Lead traveller'}
                      value={customerName}
                      onChange={(event) => setCustomerName(event.target.value)}
                    />
                  ) : null}
                  {path.fields.leadPhone.enabled ? (
                    <Input
                      label={path.fields.leadPhone.required ? 'Mobile *' : 'Mobile'}
                      inputMode="numeric"
                      value={mobile}
                      onChange={(event) => setMobile(event.target.value)}
                    />
                  ) : null}
                  {path.fields.email.enabled ? (
                    <Input
                      label={path.fields.email.required ? 'Email *' : 'Email'}
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  ) : null}
                  {path.fields.emergencyContact.enabled ? (
                    <Input
                      label={path.fields.emergencyContact.required ? 'Emergency contact *' : 'Emergency contact'}
                      value={emergencyContact}
                      onChange={(event) => setEmergencyContact(event.target.value)}
                    />
                  ) : null}
                  {path.fields.instagramId.enabled ? (
                    <Input
                      label={path.fields.instagramId.required ? 'Instagram ID *' : 'Instagram ID'}
                      value={instagramId}
                      onChange={(event) => setInstagramId(event.target.value)}
                    />
                  ) : null}
                  {path.fields.passengerNames.enabled
                    ? checkout.seats.map((seat) => (
                        <Input
                          key={`name-${seat.seatNumber}`}
                          label={
                            path.fields.passengerNames.required
                              ? `Seat ${seat.seatNumber} passenger *`
                              : `Seat ${seat.seatNumber} passenger`
                          }
                          value={passengers[seat.seatNumber] ?? ''}
                          onChange={(event) =>
                            setPassengers((current) => ({ ...current, [seat.seatNumber]: event.target.value }))
                          }
                        />
                      ))
                    : null}
                  {path.fields.passengerPhones.enabled
                    ? checkout.seats.map((seat) => (
                        <Input
                          key={`phone-${seat.seatNumber}`}
                          label={
                            path.fields.passengerPhones.required
                              ? `Seat ${seat.seatNumber} phone *`
                              : `Seat ${seat.seatNumber} phone`
                          }
                          inputMode="numeric"
                          value={passengerPhones[seat.seatNumber] ?? ''}
                          onChange={(event) =>
                            setPassengerPhones((current) => ({ ...current, [seat.seatNumber]: event.target.value }))
                          }
                        />
                      ))
                    : null}
                  <Button type="submit" loading={saveMutation.isPending} className="w-full">
                    Save traveller details
                  </Button>
                </form>

                <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
                  {!checkout.paymentsEnabled ? (
                    <p className="text-sm text-[var(--text-secondary)]">
                      This operator has not connected Razorpay yet. Payment cannot be collected on this link.
                    </p>
                  ) : checkout.travellerDetailsPending ? (
                    <p className="text-sm text-[var(--text-secondary)]">Save traveller details to continue to payment.</p>
                  ) : (
                    <Button className="w-full" loading={payMutation.isPending} onClick={() => payMutation.mutate()}>
                      Pay {formatInr(checkout.amount)}
                    </Button>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function ThankYouScreen({ checkout, path }: { checkout: PublicCheckoutView; path: PublicPaymentPath }) {
  const ticket = checkout.ticket;
  return (
    <>
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">{checkout.operatorName}</p>
        <h1 className="font-display text-3xl">{path.copy.thankYouTitle}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{path.copy.thankYouMessage}</p>
      </header>
      {path.copy.showTicket ? (
        <section className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">Booking ticket</p>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Package" value={checkout.packageName} />
            <Row label="Destination" value={checkout.destination} />
            <Row
              label="Travel dates"
              value={`${formatDateOnly(checkout.departureDate)} – ${formatDateOnly(checkout.returnDate)}`}
            />
            <Row label="Lead traveller" value={checkout.customerName || 'Traveller'} />
            <Row label="Seats" value={checkout.seats.map((seat) => seat.seatNumber).join(', ')} />
            <Row label="Amount" value={formatInr(ticket?.amountPaid ?? checkout.amount)} />
            <Row label="Status" value="Confirmed" />
            {ticket?.receiptNumber ? <Row label="Receipt" value={ticket.receiptNumber} /> : null}
          </dl>
          <ul className="mt-4 space-y-2 text-sm">
            {checkout.seats.map((seat) => (
              <li key={seat.seatNumber}>
                Seat {seat.seatNumber}: {seat.passengerName || '—'}
                {seat.passengerPhone ? ` · ${seat.passengerPhone}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {checkout.receiptUrl ? (
        <a className="inline-flex text-sm font-medium text-[var(--brand-primary)]" href={checkout.receiptUrl}>
          View booking receipt
        </a>
      ) : null}
    </>
  );
}

function validatePath(
  path: PublicPaymentPath,
  values: {
    customerName: string;
    mobile: string;
    email: string;
    emergencyContact: string;
    instagramId: string;
    seats: { seatNumber: number }[];
    passengers: Record<number, string>;
    passengerPhones: Record<number, string>;
  },
) {
  if (path.fields.leadName.required && !values.customerName.trim()) return 'Enter the lead traveller name.';
  if (path.fields.leadPhone.required && !isIndianMobile(values.mobile)) return 'Enter a 10-digit Indian mobile number.';
  if (path.fields.email.required && !values.email.trim()) return 'Enter an email address.';
  if (path.fields.emergencyContact.required && !values.emergencyContact.trim()) return 'Enter an emergency contact.';
  if (path.fields.instagramId.required && !values.instagramId.trim()) return 'Enter an Instagram ID.';
  if (path.fields.passengerNames.required && values.seats.some((seat) => !(values.passengers[seat.seatNumber] ?? '').trim())) {
    return 'Enter a name for every reserved seat.';
  }
  if (
    path.fields.passengerPhones.required &&
    values.seats.some((seat) => !isIndianMobile(values.passengerPhones[seat.seatNumber] ?? ''))
  ) {
    return 'Enter a phone number for every reserved seat.';
  }
  return null;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[var(--text-muted)]">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
