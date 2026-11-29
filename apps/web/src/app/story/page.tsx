'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { PublicSettingsDto } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';

export default function StoryPage() {
  const [settings, setSettings] = useState<PublicSettingsDto | null>(null);

  useEffect(() => {
    apiFetch<PublicSettingsDto>('/settings/public')
      .then(setSettings)
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
        About the Cafe
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-espresso sm:text-5xl">
        Craft, Materiality &amp; Hospitality
      </h1>

      {settings?.isPlaceholderBranding && (
        <div className="mt-6 rounded-xl border border-brand-brass/60 bg-brand-stone/60 p-4 text-xs text-brand-umber">
          <strong>Placeholder Notice:</strong> Replace this story copy and confirm interior
          photography via Admin &gt; Settings once final brand assets are locked.
        </div>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-center">
        <div className="space-y-5 text-base leading-relaxed text-brand-umber md:col-span-7">
          <p>
            {settings?.storySummary ||
              '[PLACEHOLDER: Replace with your verified cafe origin story, roasting philosophy, and physical architectural inspiration.]'}
          </p>
          <p>
            Every element of this digital storefront is engineered to reflect the tactile warmth of
            the physical space—timber counters, calibrated extraction, and attentive table
            service—while keeping ordering and table bookings effortless across mobile and desktop.
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-brand-line md:col-span-5">
          <Image
            src="/images/coffee-pourover.jpg"
            alt="Gooseneck kettle pouring manual coffee into ceramic mug"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 40vw"
          />
        </div>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-5">
          <h2 className="font-display text-xl font-semibold text-brand-espresso">01. Sourcing</h2>
          <p className="mt-2 text-xs leading-relaxed text-brand-umber">
            Seasonal micro-lots roasted in small batches and rested for peak crema clarity.
          </p>
        </div>
        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-5">
          <h2 className="font-display text-xl font-semibold text-brand-espresso">02. Extraction</h2>
          <p className="mt-2 text-xs leading-relaxed text-brand-umber">
            Precision grind weight, water mineral balance, and temperature-stable espresso pulls.
          </p>
        </div>
        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-5">
          <h2 className="font-display text-xl font-semibold text-brand-espresso">03. Space</h2>
          <p className="mt-2 text-xs leading-relaxed text-brand-umber">
            Designed as a calm neighbourhood third place with dedicated seating for conversation and
            work.
          </p>
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-brand-line">
          <Image
            src="/images/cafe-dining-sunlit.jpg"
            alt="Sunlit cafe dining tables and arched windows"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-brand-line">
          <Image
            src="/images/cafe-interior-classic.jpg"
            alt="Warm timber interior bar and window seating"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-4">
        <Link
          href="/menu"
          className="rounded-full bg-brand-espresso px-6 py-3 text-sm font-semibold text-brand-cream hover:bg-brand-roast"
        >
          Explore Menu
        </Link>
        <Link
          href="/reservations"
          className="rounded-full border border-brand-line bg-brand-ivory px-6 py-3 text-sm font-semibold text-brand-espresso hover:border-brand-roast"
        >
          Book a Table
        </Link>
      </div>
    </div>
  );
}
