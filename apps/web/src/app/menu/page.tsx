'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CategoryDto, ProductDto } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { ProductCard } from '@/modules/menu/ProductCard';

export default function MenuPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ categories: CategoryDto[]; products: ProductDto[] }>('/menu')
      .then((res) => {
        setCategories(res.categories);
        setProducts(res.products);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load menu'))
      .finally(() => setLoading(false));
  }, []);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.dietaryTags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (selectedTag !== 'all' && !p.dietaryTags.includes(selectedTag)) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, selectedCategory, selectedTag, search]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
          Freshly Prepared Daily
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-brand-espresso sm:text-5xl">
          Menu &amp; Offerings
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-brand-umber">
          Prices and stock availability reflect live server state. Customize cup sizes, milk
          choices, and espresso additions on any beverage.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-brand-line bg-brand-ivory p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Menu categories">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedCategory === 'all'
                  ? 'bg-brand-espresso text-brand-cream'
                  : 'bg-brand-stone text-brand-umber hover:text-brand-espresso'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat.slug
                    ? 'bg-brand-espresso text-brand-cream'
                    : 'bg-brand-stone text-brand-umber hover:text-brand-espresso'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-umber"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coffee or pastries..."
              aria-label="Search menu items"
              className="w-full rounded-full border border-brand-line bg-white py-2 pl-9 pr-4 text-xs text-brand-espresso placeholder:text-brand-umber/60 focus:border-brand-roast focus:outline-none"
            />
          </div>
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-brand-line pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-umber">
              Dietary:
            </span>
            <button
              type="button"
              onClick={() => setSelectedTag('all')}
              className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                selectedTag === 'all'
                  ? 'bg-brand-sage text-white'
                  : 'bg-brand-cream text-brand-umber'
              }`}
            >
              Any
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                  selectedTag === tag
                    ? 'bg-brand-sage text-white'
                    : 'bg-brand-cream text-brand-umber'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-brand-stone/60" />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-brand-line bg-brand-ivory p-10 text-center">
          <p className="font-display text-2xl text-brand-espresso">No matching menu items</p>
          <p className="mt-2 text-sm text-brand-umber">
            Try clearing your dietary filter or search query.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
