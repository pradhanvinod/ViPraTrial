'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { formatMoneyMinor } from '@/lib/format';

interface AnalyticsSummary {
  grossSalesMinor: number;
  netSalesMinor: number;
  paidOrderCount: number;
  averageOrderValueMinor: number;
  activeKitchenOrdersCount: number;
  cancelledOrderCount: number;
  popularProducts: Array<{ name: string; quantitySold: number; revenueMinor: number }>;
  reservationsByStatus: Array<{ status: string; count: number }>;
}

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AnalyticsSummary>('/admin/analytics')
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load analytics'));
  }, []);

  if (error) {
    return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  }

  if (!summary) {
    return <div className="h-48 animate-pulse rounded-2xl bg-brand-stone/60" />;
  }

  const metrics = [
    { label: 'Gross Sales', value: formatMoneyMinor(summary.grossSalesMinor) },
    { label: 'Net Sales (Pre-Tax)', value: formatMoneyMinor(summary.netSalesMinor) },
    { label: 'Paid Orders', value: String(summary.paidOrderCount) },
    { label: 'Average Order Value', value: formatMoneyMinor(summary.averageOrderValueMinor) },
    { label: 'Active Kitchen Queue', value: String(summary.activeKitchenOrdersCount) },
    { label: 'Cancelled Orders', value: String(summary.cancelledOrderCount) },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-2xl border border-brand-line bg-brand-ivory p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-umber">
              {m.label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-brand-espresso">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6">
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            Popular Products
          </h2>
          {summary.popularProducts.length === 0 ? (
            <p className="mt-3 text-sm text-brand-umber">No completed sales recorded yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-brand-line text-sm">
              {summary.popularProducts.map((p) => (
                <li key={p.name} className="flex justify-between py-2.5">
                  <span>{p.name}</span>
                  <span className="font-semibold">
                    {p.quantitySold} sold · {formatMoneyMinor(p.revenueMinor)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6">
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            Reservations Breakdown
          </h2>
          {summary.reservationsByStatus.length === 0 ? (
            <p className="mt-3 text-sm text-brand-umber">No reservations yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-brand-line text-sm">
              {summary.reservationsByStatus.map((r) => (
                <li key={r.status} className="flex justify-between py-2.5">
                  <span>{r.status}</span>
                  <span className="font-semibold">{r.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
