'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Box } from 'lucide-react';
import { ProductDto } from '@pradhans-cafe/shared-types';
import { formatMoneyMinor } from '@/lib/format';

export function ProductCard({
  product,
  currency = 'INR',
}: {
  product: ProductDto;
  currency?: string;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-brand-line bg-brand-ivory transition hover:border-brand-brass">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-stone">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 768px) 100vw, 33vw"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center">
            <span className="font-display text-lg text-brand-roast">
              {product.categoryName || 'Artisan Craft'}
            </span>
            <span className="mt-1 text-[11px] uppercase tracking-widest text-brand-umber">
              Photo pending upload
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {!product.isAvailable && (
            <span className="rounded-full bg-brand-espresso px-2.5 py-0.5 text-[11px] font-semibold text-brand-cream">
              Sold Out
            </span>
          )}
          {product.modelUrl && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-ivory/95 px-2.5 py-0.5 text-[11px] font-semibold text-brand-roast">
              <Box className="h-3 w-3" aria-hidden="true" />
              3D
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl font-semibold text-brand-espresso">
            <Link href={`/product/${product.slug}`} className="hover:text-brand-roast">
              {product.name}
            </Link>
          </h3>
          <span className="shrink-0 text-sm font-semibold text-brand-espresso">
            {formatMoneyMinor(product.basePriceMinor, currency)}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-brand-umber">
          {product.description}
        </p>

        {product.dietaryTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.dietaryTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-brand-stone px-2.5 py-0.5 text-[11px] font-medium text-brand-umber"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-5">
          <Link
            href={`/product/${product.slug}`}
            className={`block w-full rounded-full py-2.5 text-center text-xs font-semibold transition ${
              product.isAvailable
                ? 'bg-brand-espresso text-brand-cream hover:bg-brand-roast'
                : 'border border-brand-line bg-brand-stone text-brand-umber'
            }`}
          >
            {product.isAvailable ? 'Customize & Order' : 'View Details (Unavailable)'}
          </Link>
        </div>
      </div>
    </article>
  );
}
