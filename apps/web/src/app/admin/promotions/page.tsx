'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CouponType } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';

interface CouponItem {
  id: string;
  code: string;
  description: string | null;
  type: CouponType;
  value: number;
  minOrderMinor: number;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
}

export default function AdminPromotionsPage() {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>(CouponType.PERCENT);
  const [value, setValue] = useState('10');
  const [minOrderRupees, setMinOrderRupees] = useState('200');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<CouponItem[]>('/admin/coupons');
      setCoupons(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load coupons');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const numericVal =
        type === CouponType.PERCENT ? Number(value) : Math.round(Number(value) * 100);
      await apiFetch('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code,
          type,
          value: numericVal,
          minOrderMinor: Math.round(Number(minOrderRupees) * 100),
        }),
      });
      setCode('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create coupon');
    }
  };

  const toggleActive = async (c: CouponItem) => {
    await apiFetch(`/admin/coupons/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-2xl border border-brand-line bg-brand-ivory p-5"
      >
        <h2 className="font-display text-2xl font-semibold text-brand-espresso">Create Coupon</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            required
            placeholder="CODE"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CouponType)}
            className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
          >
            <option value={CouponType.PERCENT}>Percent (%)</option>
            <option value={CouponType.FIXED}>Fixed (INR)</option>
          </select>
          <input
            required
            type="number"
            min="1"
            placeholder={type === CouponType.PERCENT ? 'Percent (e.g. 15)' : 'Amount INR'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
          />
          <input
            required
            type="number"
            min="0"
            placeholder="Min Order (INR)"
            value={minOrderRupees}
            onChange={(e) => setMinOrderRupees(e.target.value)}
            className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="rounded-full bg-brand-espresso px-5 py-2 text-xs font-semibold text-brand-cream"
        >
          Save Coupon
        </button>
      </form>

      <div className="space-y-3">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-line bg-brand-ivory p-4"
          >
            <div>
              <p className="font-semibold text-brand-espresso">{c.code}</p>
              <p className="text-xs text-brand-umber">
                {c.type === CouponType.PERCENT ? `${c.value}% off` : `INR ${c.value / 100} off`} ·
                Used {c.usedCount} times
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleActive(c)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                c.isActive ? 'bg-brand-sage text-white' : 'bg-brand-stone text-brand-umber'
              }`}
            >
              {c.isActive ? 'Active' : 'Paused'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
