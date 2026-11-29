'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useCart } from './CartContext';
import { formatMoneyMinor } from '@/lib/format';

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    estimatedSubtotalMinor,
  } = useCart();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawerOpen) {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-brand-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-brand-line px-6 py-4">
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">Your Bag</h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-brand-umber hover:bg-brand-stone hover:text-brand-espresso"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-xl text-brand-espresso">Your bag is empty</p>
              <p className="mt-2 text-sm text-brand-umber">
                Explore freshly brewed espresso, pour-overs, and morning bakes.
              </p>
              <Link
                href="/menu"
                onClick={closeDrawer}
                className="mt-6 inline-block rounded-full bg-brand-espresso px-6 py-2.5 text-sm font-semibold text-brand-cream hover:bg-brand-roast"
              >
                Browse Menu
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.lineKey}
                  className="rounded-xl border border-brand-line bg-brand-cream/50 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-brand-espresso">{item.name}</p>
                      {item.selectedModifiers.length > 0 && (
                        <p className="mt-1 text-xs text-brand-umber">
                          {item.selectedModifiers.map((m) => m.name).join(' · ')}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.lineKey)}
                      aria-label={`Remove ${item.name}`}
                      className="text-brand-umber hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-brand-line bg-brand-ivory">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.lineKey, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 text-brand-espresso hover:text-brand-roast"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.lineKey, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 text-brand-espresso hover:text-brand-roast"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="text-sm font-semibold text-brand-espresso">
                      {formatMoneyMinor(item.unitPriceMinor * item.quantity)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-brand-line bg-brand-cream px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-brand-umber">Estimated Subtotal</span>
              <span className="font-semibold text-brand-espresso">
                {formatMoneyMinor(estimatedSubtotalMinor)}
              </span>
            </div>
            <p className="mt-1 text-xs text-brand-umber">
              Final taxes, discounts, and fees are calculated on our server at checkout.
            </p>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="mt-4 block w-full rounded-full bg-brand-espresso py-3 text-center text-sm font-semibold text-brand-cream transition hover:bg-brand-roast"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
