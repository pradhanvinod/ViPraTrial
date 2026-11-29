'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { OrderStatus, PaymentStatus } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { formatDateTimeLocal, formatMoneyMinor } from '@/lib/format';

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  fulfilmentType: string;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  feeMinor: number;
  totalMinor: number;
  currency: string;
  createdAt: string;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    quantity: number;
    lineTotalMinor: number;
  }>;
}

const STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: OrderStatus.PLACED, label: 'Order Placed' },
  { status: OrderStatus.ACCEPTED, label: 'Barista Accepted' },
  { status: OrderStatus.PREPARING, label: 'Preparing' },
  { status: OrderStatus.READY, label: 'Ready' },
  { status: OrderStatus.COMPLETED, label: 'Completed' },
];

function OrderTrackingInner({ orderNumber }: { orderNumber: string }) {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    try {
      const qs = token ? `?token=${encodeURIComponent(token)}` : '';
      const data = await apiFetch<OrderDetail>(
        `/orders/${encodeURIComponent(orderNumber)}${qs}`,
      );
      setOrder(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch order');
    } finally {
      setLoading(false);
    }
  }, [orderNumber, token]);

  useEffect(() => {
    loadOrder();
    const timer = setInterval(loadOrder, 10000);
    return () => clearInterval(timer);
  }, [loadOrder]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="h-64 animate-pulse rounded-2xl bg-brand-stone/60" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-brand-espresso">
          Order Access Restricted
        </h1>
        <p className="mt-2 text-sm text-brand-umber">{error || 'Order could not be loaded.'}</p>
        <Link
          href="/menu"
          className="mt-6 inline-block rounded-full bg-brand-espresso px-6 py-2.5 text-sm font-semibold text-brand-cream"
        >
          Back to Menu
        </Link>
      </div>
    );
  }

  const activeIdx = STEPS.findIndex((s) => s.status === order.status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-line pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-roast">
              Order Reference
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-brand-espresso">
              {order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-brand-umber">
              Placed: {formatDateTimeLocal(order.createdAt)} · Mode: {order.fulfilmentType}
            </p>
          </div>
          <div className="text-right">
            <span className="inline-block rounded-full bg-brand-stone px-3 py-1 text-xs font-semibold text-brand-espresso">
              Status: {order.status}
            </span>
            <p className="mt-1 text-xs text-brand-umber">Payment: {order.paymentStatus}</p>
          </div>
        </div>

        {/* Lifecycle Progress */}
        {order.status !== OrderStatus.CANCELLED && order.status !== OrderStatus.PAYMENT_FAILED ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {STEPS.map((step, idx) => {
              const reached = activeIdx >= idx;
              return (
                <div
                  key={step.status}
                  className={`rounded-xl border p-3 text-center text-xs ${
                    reached
                      ? 'border-brand-roast bg-brand-stone font-semibold text-brand-espresso'
                      : 'border-brand-line bg-white text-brand-umber'
                  }`}
                >
                  {step.label}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            Order state: <strong>{order.status}</strong>. Please contact the cafe or retry payment if
            applicable.
          </div>
        )}

        <div className="mt-8 border-t border-brand-line pt-6">
          <h2 className="font-display text-xl font-semibold text-brand-espresso">Items</h2>
          <ul className="mt-3 divide-y divide-brand-line text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between py-2.5">
                <span>
                  {item.quantity} &times; {item.productNameSnapshot}
                </span>
                <span className="font-medium">
                  {formatMoneyMinor(item.lineTotalMinor, order.currency)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex justify-between border-t border-brand-line pt-4 text-base font-semibold text-brand-espresso">
            <span>Total</span>
            <span>{formatMoneyMinor(order.totalMinor, order.currency)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderTrackingPage({ params }: { params: { orderNumber: string } }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <div className="h-64 animate-pulse rounded-2xl bg-brand-stone/60" />
        </div>
      }
    >
      <OrderTrackingInner orderNumber={params.orderNumber} />
    </Suspense>
  );
}
