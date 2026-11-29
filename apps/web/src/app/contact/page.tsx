'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { PublicSettingsDto } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';

export default function ContactPage() {
  const [settings, setSettings] = useState<PublicSettingsDto | null>(null);

  useEffect(() => {
    apiFetch<PublicSettingsDto>('/settings/public')
      .then(setSettings)
      .catch(() => {});
  }, []);

  const hoursEntries = settings?.openingHours ? Object.entries(settings.openingHours) : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
        Visit &amp; Contact
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-espresso sm:text-5xl">
        Find Us in Person
      </h1>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div className="space-y-5 rounded-2xl border border-brand-line bg-brand-ivory p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            Location &amp; Direct Contact
          </h2>

          <div className="flex items-start gap-3 text-sm text-brand-umber">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-roast" aria-hidden="true" />
            <span>{settings?.address || '[PLACEHOLDER: Official Cafe Address]'}</span>
          </div>

          <div className="flex items-center gap-3 text-sm text-brand-umber">
            <Phone className="h-4 w-4 shrink-0 text-brand-roast" aria-hidden="true" />
            <span>{settings?.phone || '[PLACEHOLDER: +91 98000 00000]'}</span>
          </div>

          <div className="flex items-center gap-3 text-sm text-brand-umber">
            <Mail className="h-4 w-4 shrink-0 text-brand-roast" aria-hidden="true" />
            <span>{settings?.email || 'hello@pradhanscafe.invalid'}</span>
          </div>

          <div className="pt-4">
            <Link
              href="/reservations"
              className="inline-block rounded-full bg-brand-espresso px-6 py-2.5 text-xs font-semibold text-brand-cream hover:bg-brand-roast"
            >
              Reserve a Table
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-brand-roast" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-brand-espresso">
              Opening Hours
            </h2>
          </div>
          <p className="mt-1 text-xs text-brand-umber">
            Timezone: {settings?.timezone || 'Asia/Kolkata'}
          </p>

          <dl className="mt-5 divide-y divide-brand-line text-sm">
            {hoursEntries.length > 0 ? (
              hoursEntries.map(([day, val]) => (
                <div key={day} className="flex justify-between py-2.5 capitalize">
                  <dt className="font-medium text-brand-espresso">{day}</dt>
                  <dd className="text-brand-umber">
                    {val.closed ? 'Closed' : `${val.open} – ${val.close}`}
                  </dd>
                </div>
              ))
            ) : (
              <p className="py-4 text-brand-umber">Loading hours...</p>
            )}
          </dl>
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-brand-line">
          <Image
            src="/images/cafe-espresso-bar.jpg"
            alt="Espresso bar and oak service counter"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-brand-line">
          <Image
            src="/images/cafe-interior-modern.jpg"
            alt="Modern cafe lounge seating and timber ceiling"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>
      </div>
    </div>
  );
}
