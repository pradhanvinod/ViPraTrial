'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import { ProductDto } from '@pradhans-cafe/shared-types';
import { formatMoneyMinor } from '@/lib/format';
import { CartModifierSelection, useCart } from '@/modules/cart/CartContext';
import { CanvasFallback } from '@/modules/3d/CanvasFallback';

const LazyProductCanvas = dynamic(
  async () => {
    const [{ CafeCanvas }, { ProductViewer3D }] = await Promise.all([
      import('@/modules/3d/CafeCanvas'),
      import('@/modules/3d/ProductViewer3D'),
    ]);
    return function Product3DWrapper({
      modelUrl,
      categorySlug,
      posterUrl,
      title,
      sizeScale,
    }: {
      modelUrl?: string | null;
      categorySlug?: string;
      posterUrl?: string | null;
      title: string;
      sizeScale: number;
    }) {
      return (
        <CafeCanvas
          fallbackTitle={title}
          posterUrl={posterUrl}
          cameraPosition={[0, 1.15, 3.2]}
          fov={36}
          ariaLabel={`Interactive 3D view of ${title}`}
        >
          <ProductViewer3D
            modelUrl={modelUrl}
            categorySlug={categorySlug}
            sizeScale={sizeScale}
          />
        </CafeCanvas>
      );
    };
  },
  {
    ssr: false,
    loading: () => <CanvasFallback title="Loading 3D product preview..." />,
  },
);

export function ProductDetailClient({ product }: { product: ProductDto }) {
  const { addItem } = useCart();

  // Initialize default required selections (first option of each required group)
  const initialSelections = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const group of product.modifierGroups) {
      if (group.required || group.minSelect > 0) {
        const first = group.options[0];
        if (first) map[group.id] = [first.id];
      } else {
        map[group.id] = [];
      }
    }
    return map;
  }, [product]);

  const [selections, setSelections] = useState<Record<string, string[]>>(initialSelections);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const toggleOption = (groupId: string, optionId: string, maxSelect: number) => {
    setError(null);
    setSelections((prev) => {
      const current = prev[groupId] || [];
      if (maxSelect === 1) {
        return { ...prev, [groupId]: current.includes(optionId) ? [] : [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }
      if (current.length >= maxSelect) {
        return { ...prev, [groupId]: [...current.slice(1), optionId] };
      }
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const selectedModifiers = useMemo<CartModifierSelection[]>(() => {
    const list: CartModifierSelection[] = [];
    for (const group of product.modifierGroups) {
      const ids = selections[group.id] || [];
      for (const opt of group.options) {
        if (ids.includes(opt.id)) {
          list.push({
            id: opt.id,
            groupName: group.name,
            name: opt.name,
            priceDeltaMinor: opt.priceDeltaMinor,
          });
        }
      }
    }
    return list;
  }, [product.modifierGroups, selections]);

  const unitTotalMinor = useMemo(
    () =>
      product.basePriceMinor +
      selectedModifiers.reduce((acc, m) => acc + m.priceDeltaMinor, 0),
    [product.basePriceMinor, selectedModifiers],
  );

  const isLarge = selectedModifiers.some((m) => m.name.toLowerCase().includes('large'));

  const handleAddToCart = () => {
    if (!product.isAvailable) return;
    for (const group of product.modifierGroups) {
      const count = (selections[group.id] || []).length;
      const minReq = Math.max(group.minSelect, group.required ? 1 : 0);
      if (count < minReq) {
        setError(`Please select at least ${minReq} option(s) for ${group.name}.`);
        return;
      }
    }

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      unitBaseMinor: product.basePriceMinor,
      selectedModifiers,
      quantity,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/menu"
        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-roast hover:text-brand-espresso"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Menu
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:items-start">
        <div>
          <LazyProductCanvas
            modelUrl={product.modelUrl}
            categorySlug={product.categorySlug}
            posterUrl={product.posterUrl || product.imageUrl}
            title={product.name}
            sizeScale={isLarge ? 1.15 : 1}
          />
          <p className="mt-2.5 text-center text-xs text-brand-umber">
            Drag to rotate 360&deg; · Scroll to zoom
          </p>
        </div>

        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-roast">
            {product.categoryName || 'Signature Selection'}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-brand-espresso sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-brand-umber">{product.description}</p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-2xl font-semibold text-brand-espresso">
              {formatMoneyMinor(unitTotalMinor)}
            </span>
            {!product.isAvailable && (
              <span className="rounded-full bg-brand-espresso px-3 py-1 text-xs font-semibold text-brand-cream">
                Currently Unavailable
              </span>
            )}
          </div>

          {product.modifierGroups.length > 0 && (
            <div className="mt-8 space-y-6 border-t border-brand-line pt-6">
              {product.modifierGroups.map((group) => {
                const chosen = selections[group.id] || [];
                return (
                  <fieldset key={group.id}>
                    <legend className="flex items-center justify-between text-sm font-semibold text-brand-espresso">
                      <span>{group.name}</span>
                      <span className="text-xs font-normal text-brand-umber">
                        {group.required ? 'Required' : `Optional (up to ${group.maxSelect})`}
                      </span>
                    </legend>
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      {group.options.map((opt) => {
                        const active = chosen.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleOption(group.id, opt.id, group.maxSelect)}
                            aria-pressed={active}
                            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                              active
                                ? 'border-brand-roast bg-brand-stone text-brand-espresso'
                                : 'border-brand-line bg-white text-brand-umber hover:border-brand-brass'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {active && <Check className="h-3.5 w-3.5 text-brand-roast" />}
                              {opt.name}
                            </span>
                            <span>
                              {opt.priceDeltaMinor > 0
                                ? `+${formatMoneyMinor(opt.priceDeltaMinor)}`
                                : 'Included'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          )}

          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center rounded-full border border-brand-line bg-white px-2 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="px-3 py-1 text-sm font-semibold text-brand-espresso"
              >
                -
              </button>
              <span className="px-3 text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="px-3 py-1 text-sm font-semibold text-brand-espresso"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!product.isAvailable}
              onClick={handleAddToCart}
              className="flex-1 rounded-full bg-brand-espresso px-6 py-3 text-sm font-semibold text-brand-cream transition hover:bg-brand-roast disabled:cursor-not-allowed disabled:bg-brand-line disabled:text-brand-umber"
            >
              {product.isAvailable
                ? `Add to Bag · ${formatMoneyMinor(unitTotalMinor * quantity)}`
                : 'Currently Sold Out'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
