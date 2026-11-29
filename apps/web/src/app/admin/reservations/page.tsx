'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ReservationStatus } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { formatDateTimeLocal } from '@/lib/format';

interface AdminReservation {
  id: string;
  reservationCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  partySize: number;
  slotStartUtc: string;
  status: ReservationStatus;
  specialRequest: string | null;
}

export default function AdminReservationsPage() {
  const [items, setItems] = useState<AdminReservation[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<AdminReservation[]>('/admin/reservations');
      setItems(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reservations');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: string, status: ReservationStatus) => {
    try {
      await apiFetch(`/admin/reservations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update reservation');
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-semibold text-brand-espresso">
        Table Reservations ({items.length})
      </h2>
      {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-8 text-center text-sm text-brand-umber">
          No reservations recorded yet.
        </div>
      ) : (
        items.map((r) => (
          <div key={r.id} className="rounded-2xl border border-brand-line bg-brand-ivory p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-display text-xl font-semibold text-brand-espresso">
                  {r.reservationCode} · {r.customerName} ({r.partySize} guests)
                </p>
                <p className="text-xs text-brand-umber">
                  {formatDateTimeLocal(r.slotStartUtc)} · {r.customerPhone} · {r.customerEmail}
                </p>
                {r.specialRequest && (
                  <p className="mt-1 text-xs text-brand-roast">Note: {r.specialRequest}</p>
                )}
              </div>
              <span className="rounded-full bg-brand-stone px-3 py-1 text-xs font-semibold">
                {r.status}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-line pt-3 text-xs">
              {[
                ReservationStatus.CONFIRMED,
                ReservationStatus.DECLINED,
                ReservationStatus.COMPLETED,
                ReservationStatus.NO_SHOW,
                ReservationStatus.CANCELLED,
              ].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => updateStatus(r.id, st)}
                  className="rounded-full border border-brand-line bg-white px-3 py-1.5 font-medium hover:border-brand-roast"
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
