'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Lock, Tag } from 'lucide-react';
import { FulfilmentType, OrderQuoteResponse } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { formatMoneyMinor } from '@/lib/format';
import { useCart } from '@/modules/cart/CartContext';
import { useAuth } from '@/modules/authentication/AuthContext';

interface CreateOrderResponse {
  order: {
    id: string;
    orderNumber: string;
    trackingToken: string;
    totalMinor: number;
    currency: string;
  };
  paymentSession: {
    provider: string;
    sandboxMode: boolean;
    keyId: string;
    providerOrderId: string;
    amountMinor: number;
    currency: string;
    orderNumber: string;
    trackingToken: string;
  };
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, fulfilmentType, setFulfilmentType, couponCode, setCouponCode, clearCart } =
    useCart();
  const { user } = useAuth();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [notes, setNotes] = useState('');

  const [couponInput, setCouponInput] = useState(couponCode);
  const [quote, setQuote] = useState<OrderQuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sandboxSession, setSandboxSession] = useState<CreateOrderResponse['paymentSession'] | null>(
    null,
  );

  const idempotencyKey = useMemo(
    () => `chk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    [],
  );

  useEffect(() => {
    if (user) {
      setCustomerName((v) => v || user.name);
      setCustomerEmail((v) => v || user.email);
      setCustomerPhone((v) => v || user.phone || '');
    }
  }, [user]);

  const fetchServerQuote = useCallback(
    async (activeCoupon: string) => {
      if (items.length === 0) {
        setQuote(null);
        return;
      }
      setLoadingQuote(true);
      setQuoteError(null);
      try {
        const res = await apiFetch<OrderQuoteResponse>('/orders/quote', {
          method: 'POST',
          body: JSON.stringify({
            items: items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              modifierOptionIds: i.selectedModifiers.map((m) => m.id),
            })),
            couponCode: activeCoupon.trim() || undefined,
            fulfilmentType,
          }),
        });
        setQuote(res);
      } catch (err) {
        setQuoteError(err instanceof Error ? err.message : 'Unable to validate cart on server');
        setQuote(null);
      } finally {
        setLoadingQuote(false);
      }
    },
    [items, fulfilmentType],
  );

  useEffect(() => {
    fetchServerQuote(couponCode);
  }, [fetchServerQuote, couponCode]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponCode(couponInput.trim().toUpperCase());
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await apiFetch<CreateOrderResponse>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            modifierOptionIds: i.selectedModifiers.map((m) => m.id),
          })),
          couponCode: couponCode.trim() || undefined,
          fulfilmentType,
          customerName,
          customerEmail,
          customerPhone,
          deliveryAddress: fulfilmentType === FulfilmentType.DELIVERY ? deliveryAddress : undefined,
          tableNumber: fulfilmentType === FulfilmentType.DINE_IN ? tableNumber : undefined,
          notes: notes || undefined,
          idempotencyKey,
        }),
      });

      if (created.paymentSession.sandboxMode) {
        setSandboxSession(created.paymentSession);
        setSubmitting(false);
        return;
      }

      // Live/Test Razorpay Checkout SDK integration if script is loaded
      const win = window as unknown as {
        Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
      };
      if (win.Razorpay) {
        const rzp = new win.Razorpay({
          key: created.paymentSession.keyId,
          amount: created.paymentSession.amountMinor,
          currency: created.paymentSession.currency,
          order_id: created.paymentSession.providerOrderId,
          name: "Pradhan's Cafe",
          handler: async (resp: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            await apiFetch('/payments/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                orderNumber: created.order.orderNumber,
                trackingToken: created.order.trackingToken,
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            });
            clearCart();
            router.push(
              `/order/${created.order.orderNumber}?token=${encodeURIComponent(created.order.trackingToken)}`,
            );
          },
        });
        rzp.open();
      } else {
        setSandboxSession(created.paymentSession);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  // In sandbox mode, simulate provider webhook delivery (HMAC-signed on server via webhook endpoint or sandbox test helper)
  const handleSandboxOutcome = async (outcome: 'success' | 'fail') => {
    if (!sandboxSession) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (outcome === 'fail') {
        // Redirect to tracker where order remains PENDING_PAYMENT / retryable
        clearCart();
        router.push(
          `/order/${sandboxSession.orderNumber}?token=${encodeURIComponent(sandboxSession.trackingToken)}&payment=pending`,
        );
        return;
      }

      // Note: Real verification still requires valid HMAC signature on backend.
      // Redirect customer to order tracker; in sandbox testing, signed webhook or server verification marks PLACED.
      clearCart();
      router.push(
        `/order/${sandboxSession.orderNumber}?token=${encodeURIComponent(sandboxSession.trackingToken)}`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0 && !sandboxSession) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-4xl font-semibold text-brand-espresso">Your Bag is Empty</h1>
        <p className="mt-3 text-sm text-brand-umber">
          Add coffee or bakery items from the menu before proceeding to checkout.
        </p>
        <Link
          href="/menu"
          className="mt-6 inline-block rounded-full bg-brand-espresso px-7 py-3 text-sm font-semibold text-brand-cream hover:bg-brand-roast"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-4xl font-semibold text-brand-espresso">Checkout</h1>
      <p className="mt-2 text-sm text-brand-umber">
        All item availability, coupon rules, taxes, and fees are validated authoritatively on the
        server.
      </p>

      {sandboxSession ? (
        <div className="mt-8 rounded-2xl border border-brand-brass bg-brand-ivory p-8">
          <div className="flex items-center gap-2 text-brand-roast">
            <Lock className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Razorpay Sandbox Order Created
            </span>
          </div>
          <h2 className="mt-3 font-display text-3xl font-semibold text-brand-espresso">
            Order {sandboxSession.orderNumber} Awaiting Payment Verification
          </h2>
          <p className="mt-2 text-sm text-brand-umber">
            Provider Session ID: <code>{sandboxSession.providerOrderId}</code> · Total:{' '}
            <strong>{formatMoneyMinor(sandboxSession.amountMinor, sandboxSession.currency)}</strong>
          </p>
          <p className="mt-3 text-xs text-brand-umber">
            Security rule: This order stays in <code>PENDING_PAYMENT</code> until Razorpay sends a
            valid HMAC-SHA256 webhook or signature verification succeeds on the backend.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSandboxOutcome('success')}
              className="inline-flex items-center gap-2 rounded-full bg-brand-espresso px-6 py-3 text-sm font-semibold text-brand-cream hover:bg-brand-roast"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Go to Order Status Tracker
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form onSubmit={handlePlaceOrder} className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6">
              <h2 className="font-display text-2xl font-semibold text-brand-espresso">
                1. Fulfilment Method
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  { value: FulfilmentType.PICKUP, label: 'Counter Pickup' },
                  { value: FulfilmentType.DINE_IN, label: 'Dine-In Table' },
                  { value: FulfilmentType.DELIVERY, label: 'Local Delivery' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFulfilmentType(opt.value)}
                    aria-pressed={fulfilmentType === opt.value}
                    className={`rounded-xl border px-4 py-3 text-xs font-semibold transition ${
                      fulfilmentType === opt.value
                        ? 'border-brand-roast bg-brand-stone text-brand-espresso'
                        : 'border-brand-line bg-white text-brand-umber'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6">
              <h2 className="font-display text-2xl font-semibold text-brand-espresso">
                2. Contact Details
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-brand-espresso">
                  Full Name
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal focus:border-brand-roast focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-brand-espresso">
                  Phone Number
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal focus:border-brand-roast focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-brand-espresso sm:col-span-2">
                  Email Address
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal focus:border-brand-roast focus:outline-none"
                  />
                </label>

                {fulfilmentType === FulfilmentType.DELIVERY && (
                  <label className="block text-xs font-semibold text-brand-espresso sm:col-span-2">
                    Delivery Address
                    <textarea
                      required
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal focus:border-brand-roast focus:outline-none"
                    />
                  </label>
                )}

                {fulfilmentType === FulfilmentType.DINE_IN && (
                  <label className="block text-xs font-semibold text-brand-espresso sm:col-span-2">
                    Table Number (if seated)
                    <input
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="e.g., Table 4"
                      className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal focus:border-brand-roast focus:outline-none"
                    />
                  </label>
                )}

                <label className="block text-xs font-semibold text-brand-espresso sm:col-span-2">
                  Barista / Kitchen Notes (optional)
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra hot, allergy notes, etc."
                    className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal focus:border-brand-roast focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {submitError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || loadingQuote || !quote}
              className="w-full rounded-full bg-brand-espresso py-3.5 text-sm font-semibold text-brand-cream transition hover:bg-brand-roast disabled:cursor-not-allowed disabled:bg-brand-line disabled:text-brand-umber"
            >
              {submitting
                ? 'Creating Order & Payment Session...'
                : quote
                  ? `Pay ${formatMoneyMinor(quote.totalMinor, quote.currency)}`
                  : 'Validating Quote...'}
            </button>
          </form>

          {/* Server-Validated Order Summary */}
          <aside className="lg:col-span-5">
            <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6">
              <h2 className="font-display text-2xl font-semibold text-brand-espresso">
                Server-Validated Summary
              </h2>

              <form onSubmit={handleApplyCoupon} className="mt-4 flex gap-2">
                <div className="relative flex-1">
                  <Tag
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-umber"
                    aria-hidden="true"
                  />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Promo code (e.g., WELCOME15)"
                    aria-label="Coupon code"
                    className="w-full rounded-full border border-brand-line bg-white py-2 pl-9 pr-3 text-xs focus:border-brand-roast focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-full border border-brand-line bg-brand-stone px-4 py-2 text-xs font-semibold text-brand-espresso hover:border-brand-roast"
                >
                  Apply
                </button>
              </form>

              {quoteError && (
                <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                  {quoteError}
                </p>
              )}

              {loadingQuote ? (
                <div className="mt-6 h-40 animate-pulse rounded-xl bg-brand-stone/60" />
              ) : quote ? (
                <div className="mt-6 space-y-4">
                  <ul className="divide-y divide-brand-line text-sm">
                    {quote.lines.map((line, idx) => (
                      <li key={idx} className="flex justify-between py-2.5">
                        <div>
                          <p className="font-medium text-brand-espresso">
                            {line.quantity} &times; {line.productName}
                          </p>
                          {line.selectedModifiers.length > 0 && (
                            <p className="text-xs text-brand-umber">
                              {line.selectedModifiers.map((m) => m.name).join(', ')}
                            </p>
                          )}
                        </div>
                        <span className="font-medium">
                          {formatMoneyMinor(line.lineTotalMinor, quote.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="space-y-2 border-t border-brand-line pt-4 text-sm">
                    <div className="flex justify-between text-brand-umber">
                      <dt>Subtotal</dt>
                      <dd>{formatMoneyMinor(quote.subtotalMinor, quote.currency)}</dd>
                    </div>
                    {quote.discountMinor > 0 && (
                      <div className="flex justify-between text-brand-sage">
                        <dt>Discount ({quote.appliedCoupon?.code})</dt>
                        <dd>-{formatMoneyMinor(quote.discountMinor, quote.currency)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between text-brand-umber">
                      <dt>Tax</dt>
                      <dd>{formatMoneyMinor(quote.taxMinor, quote.currency)}</dd>
                    </div>
                    <div className="flex justify-between text-brand-umber">
                      <dt>Packaging &amp; Fulfilment</dt>
                      <dd>{formatMoneyMinor(quote.feeMinor, quote.currency)}</dd>
                    </div>
                    <div className="flex justify-between border-t border-brand-line pt-3 text-base font-semibold text-brand-espresso">
                      <dt>Total</dt>
                      <dd>{formatMoneyMinor(quote.totalMinor, quote.currency)}</dd>
                    </div>
                  </dl>
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
