'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, Users } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatSlotTime } from '@/lib/format';

interface AvailabilitySlot {
  slotStartUtc: string;
  slotEndUtc: string;
  remainingCapacity: number;
  available: boolean;
}

interface AvailabilityResponse {
  date: string;
  partySize: number;
  autoConfirm: boolean;
  slots: AvailabilitySlot[];
}

interface CreatedReservation {
  reservationCode: string;
  status: string;
  slotStartUtc: string;
  partySize: number;
}

export default function ReservationsPage() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayIso);
  const [partySize, setPartySize] = useState(2);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<CreatedReservation | null>(null);

  useEffect(() => {
    setLoadingSlots(true);
    setSelectedSlot('');
    apiFetch<AvailabilityResponse>(
      `/reservations/availability?date=${encodeURIComponent(date)}&partySize=${partySize}`,
    )
      .then((res) => {
        setAvailability(res);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to check availability');
      })
      .finally(() => setLoadingSlots(false));
  }, [date, partySize]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) {
      setError('Please select an available time slot.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<CreatedReservation>('/reservations', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          partySize,
          slotStartUtc: selectedSlot,
          specialRequest: specialRequest || undefined,
        }),
      });
      setConfirmation(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reservation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
        Table Bookings
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-espresso sm:text-5xl">
        Reserve Your Table
      </h1>
      <p className="mt-3 text-sm text-brand-umber">
        Live capacity is validated on the server to prevent overbooking. Bookings are{' '}
        {availability?.autoConfirm
          ? 'confirmed immediately when capacity permits.'
          : 'submitted as requests for staff confirmation.'}
      </p>

      {confirmation ? (
        <div className="mt-8 rounded-2xl border border-brand-sage/40 bg-brand-ivory p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-sage">
            Reservation {confirmation.status}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-brand-espresso">
            Booking Code: {confirmation.reservationCode}
          </h2>
          <p className="mt-3 text-sm text-brand-umber">
            Party of {confirmation.partySize} at {formatSlotTime(confirmation.slotStartUtc)}.
          </p>
          <button
            type="button"
            onClick={() => setConfirmation(null)}
            className="mt-6 rounded-full bg-brand-espresso px-6 py-2.5 text-xs font-semibold text-brand-cream"
          >
            Make Another Booking
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-6 rounded-2xl border border-brand-line bg-brand-ivory p-6 sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-brand-espresso">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-brand-roast" /> Date
              </span>
              <input
                type="date"
                min={todayIso}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
              />
            </label>

            <label className="block text-xs font-semibold text-brand-espresso">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-brand-roast" /> Party Size
              </span>
              <select
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <p className="text-xs font-semibold text-brand-espresso">Available Time Slots</p>
            {loadingSlots ? (
              <div className="mt-3 h-20 animate-pulse rounded-xl bg-brand-stone/60" />
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {availability?.slots.map((slot) => {
                  const chosen = selectedSlot === slot.slotStartUtc;
                  return (
                    <button
                      key={slot.slotStartUtc}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot.slotStartUtc)}
                      className={`rounded-xl border px-3 py-2.5 text-center text-xs transition ${
                        !slot.available
                          ? 'cursor-not-allowed border-brand-line bg-brand-stone/50 text-brand-umber/50'
                          : chosen
                            ? 'border-brand-roast bg-brand-espresso font-semibold text-brand-cream'
                            : 'border-brand-line bg-white text-brand-espresso hover:border-brand-roast'
                      }`}
                    >
                      <div>{formatSlotTime(slot.slotStartUtc)}</div>
                      <div className="text-[10px] opacity-75">
                        {slot.available ? `${slot.remainingCapacity} seats left` : 'Full'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid gap-4 border-t border-brand-line pt-6 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-brand-espresso">
              Full Name
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-espresso">
              Phone Number
              <input
                required
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-espresso sm:col-span-2">
              Email Address
              <input
                required
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-espresso sm:col-span-2">
              Special Request (optional)
              <input
                value={specialRequest}
                onChange={(e) => setSpecialRequest(e.target.value)}
                placeholder="Window seating, quiet corner, birthday note..."
                className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
              />
            </label>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedSlot}
            className="w-full rounded-full bg-brand-espresso py-3.5 text-sm font-semibold text-brand-cream transition hover:bg-brand-roast disabled:cursor-not-allowed disabled:bg-brand-line disabled:text-brand-umber"
          >
            {submitting ? 'Submitting Request...' : 'Confirm Reservation Request'}
          </button>
        </form>
      )}
    </div>
  );
}
