'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserRole } from '@pradhans-cafe/shared-types';
import { useAuth } from '@/modules/authentication/AuthContext';

const ADMIN_NAV = [
  { href: '/admin', label: 'Analytics' },
  { href: '/admin/orders', label: 'Orders Queue' },
  { href: '/admin/menu', label: 'Menu & 3D Assets' },
  { href: '/admin/reservations', label: 'Reservations' },
  { href: '/admin/promotions', label: 'Coupons' },
  { href: '/admin/settings', label: 'Settings & Staff' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="h-72 animate-pulse rounded-2xl bg-brand-stone/60" />
      </div>
    );
  }

  const authorized =
    user &&
    (user.role === UserRole.ADMIN ||
      user.role === UserRole.MANAGER ||
      user.role === UserRole.STAFF);

  if (!authorized) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-brand-espresso">
          Staff &amp; Owner Access Required
        </h1>
        <p className="mt-2 text-sm text-brand-umber">
          Please sign in with an authorized staff, manager, or admin account. Customer accounts
          cannot access business operations.
        </p>
        <Link
          href="/account"
          className="mt-6 inline-block rounded-full bg-brand-espresso px-6 py-2.5 text-sm font-semibold text-brand-cream"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-brand-line pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-roast">
            Business Operations ({user.role})
          </p>
          <h1 className="font-display text-3xl font-semibold text-brand-espresso">
            Admin Console
          </h1>
        </div>
        <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
          {ADMIN_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-brand-espresso text-brand-cream'
                    : 'border border-brand-line bg-brand-ivory text-brand-umber hover:text-brand-espresso'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {children}
    </div>
  );
}
