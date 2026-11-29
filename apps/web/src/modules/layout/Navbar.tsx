'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, ShoppingBag, ShieldCheck, User, X } from 'lucide-react';
import { UserRole } from '@pradhans-cafe/shared-types';
import { useCart } from '@/modules/cart/CartContext';
import { useAuth } from '@/modules/authentication/AuthContext';

const NAV_LINKS = [
  { href: '/menu', label: 'Menu' },
  { href: '/reservations', label: 'Reservations' },
  { href: '/story', label: 'Our Story' },
  { href: '/contact', label: 'Visit Us' },
];

export function Navbar({ cafeName = "[PLACEHOLDER: Pradhan's Cafe]" }: { cafeName?: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount, openDrawer } = useCart();
  const { user } = useAuth();

  const isStaff =
    user &&
    (user.role === UserRole.ADMIN ||
      user.role === UserRole.MANAGER ||
      user.role === UserRole.STAFF);

  return (
    <header className="sticky top-0 z-40 border-b border-brand-line bg-brand-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-brand-espresso focus:outline-none focus:ring-2 focus:ring-brand-roast"
        >
          {cafeName.replace('[PLACEHOLDER: ', '').replace(']', '')}
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-brand-umber transition hover:text-brand-espresso focus:outline-none focus:ring-2 focus:ring-brand-roast"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {isStaff && (
            <Link
              href="/admin"
              className="hidden items-center gap-1.5 rounded-full border border-brand-line bg-brand-ivory px-3 py-1.5 text-xs font-medium text-brand-roast hover:border-brand-roast sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </Link>
          )}

          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-brand-ivory px-3 py-1.5 text-xs font-medium text-brand-espresso hover:border-brand-roast"
            aria-label={user ? `${user.name.split(' ')[0]} account` : 'Sign in'}
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{user ? user.name.split(' ')[0] : 'Sign in'}</span>
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            className="relative inline-flex items-center gap-2 rounded-full bg-brand-espresso px-4 py-1.5 text-xs font-semibold text-brand-cream transition hover:bg-brand-roast focus:outline-none focus:ring-2 focus:ring-brand-roast focus:ring-offset-2"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cart</span>
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-brass px-1.5 text-[11px] font-bold text-brand-espresso">
              {itemCount}
              <span className="sr-only"> items</span>
            </span>
          </button>

          <button
            type="button"
            className="inline-flex items-center justify-center rounded-lg border border-brand-line p-2 text-brand-espresso md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-brand-line bg-brand-ivory px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-2 text-sm font-medium text-brand-espresso hover:bg-brand-stone"
              >
                {link.label}
              </Link>
            ))}
            {isStaff && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-2 text-sm font-medium text-brand-roast hover:bg-brand-stone"
              >
                Admin Dashboard
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
