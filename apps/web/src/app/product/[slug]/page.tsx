'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProductDto } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { ProductDetailClient } from '@/modules/product/ProductDetailClient';

export default function ProductPage({ params }: { params: { slug: string } }) {
  const [product, setProduct] = useState<ProductDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ProductDto>(`/products/${encodeURIComponent(params.slug)}`)
      .then(setProduct)
      .catch((err) => setError(err instanceof Error ? err.message : 'Product not found'))
      .finally(() => setLoading(false));
  }, [params.slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="h-[460px] animate-pulse rounded-2xl bg-brand-stone/60" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-brand-espresso">
          Product Unavailable
        </h1>
        <p className="mt-2 text-sm text-brand-umber">{error || 'This item could not be found.'}</p>
        <Link
          href="/menu"
          className="mt-6 inline-block rounded-full bg-brand-espresso px-6 py-2.5 text-sm font-semibold text-brand-cream"
        >
          Return to Menu
        </Link>
      </div>
    );
  }

  return <ProductDetailClient product={product} />;
}
