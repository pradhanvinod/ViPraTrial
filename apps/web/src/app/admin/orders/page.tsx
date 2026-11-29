'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ORDER_STATUS_TRANSITIONS, OrderStatus } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { formatDateTimeLocal, formatMoneyMinor } from '@/lib/format';

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  fulfilmentType: string;
  status: OrderStatus;
  paymentStatus: string;
  totalMinor: number;
  currency: string;
  createdAt: string;
  items: Array<{ id: string; productNameSnapshot: string; quantity: number }>;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const qs = filter !== 'ALL' ? `?status=${filter}` : '';
      const data = await apiFetch<AdminOrder[]>(`/admin/orders${qs}`);
      setOrders(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleTransition = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await apiFetch(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {['ALL', ...Object.values(OrderStatus)].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              filter === st
                ? 'bg-brand-espresso text-brand-cream'
                : 'border border-brand-line bg-brand-ivory text-brand-umber'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-brand-stone/60" />
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-8 text-center text-sm text-brand-umber">
          No orders in this status.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const allowedNext = ORDER_STATUS_TRANSITIONS[order.status] || [];
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-brand-line bg-brand-ivory p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-xl font-semibold text-brand-espresso">
                      {order.orderNumber} · {order.customerName}
                    </p>
                    <p className="text-xs text-brand-umber">
                      {order.customerPhone} · {order.fulfilmentType} ·{' '}
                      {formatDateTimeLocal(order.createdAt)}
                    </p>
                    <p className="mt-2 text-xs text-brand-espresso">
                      {order.items.map((i) => `${i.quantity}x ${i.productNameSnapshot}`).join(' · ')}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-semibold text-brand-espresso">
                      {formatMoneyMinor(order.totalMinor, order.currency)}
                    </p>
                    <p className="text-xs text-brand-umber">
                      {order.status} ({order.paymentStatus})
                    </p>
                  </div>
                </div>

                {allowedNext.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-line pt-3">
                    {allowedNext.map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() => handleTransition(order.id, next)}
                        className="rounded-full border border-brand-line bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-espresso hover:border-brand-roast"
                      >
                        Mark {next}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
