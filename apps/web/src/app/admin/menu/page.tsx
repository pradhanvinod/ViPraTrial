'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CategoryDto, ProductDto } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { formatMoneyMinor } from '@/lib/format';

export default function AdminMenuPage() {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // New Category form
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');

  // New Product form
  const [prodName, setProdName] = useState('');
  const [prodSlug, setProdSlug] = useState('');
  const [prodCatId, setProdCatId] = useState('');
  const [prodPriceRupees, setProdPriceRupees] = useState('250');
  const [prodDesc, setProdDesc] = useState('');
  const [prodModelUrl, setProdModelUrl] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [prods, cats] = await Promise.all([
        apiFetch<ProductDto[]>('/admin/products'),
        apiFetch<CategoryDto[]>('/admin/categories'),
      ]);
      setProducts(prods);
      setCategories(cats);
      if (cats[0] && !prodCatId) setProdCatId(cats[0].id);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load menu');
    }
  }, [prodCatId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: catName, slug: catSlug }),
      });
      setCatName('');
      setCatSlug('');
      setNotice('Category created');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create category');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          categoryId: prodCatId,
          name: prodName,
          slug: prodSlug,
          description: prodDesc,
          basePriceMinor: Math.round(Number(prodPriceRupees) * 100),
          modelUrl: prodModelUrl.trim() || null,
          isAvailable: true,
        }),
      });
      setProdName('');
      setProdSlug('');
      setProdDesc('');
      setProdModelUrl('');
      setNotice('Product created');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
    }
  };

  const toggleAvailability = async (product: ProductDto) => {
    try {
      await apiFetch(`/admin/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !product.isAvailable }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Availability update failed');
    }
  };

  const updatePrice = async (product: ProductDto, newPriceRupees: string) => {
    const minor = Math.round(Number(newPriceRupees) * 100);
    if (Number.isNaN(minor) || minor < 0) return;
    try {
      await apiFetch(`/admin/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ basePriceMinor: minor }),
      });
      setNotice(`Updated price for ${product.name}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Price update failed');
    }
  };

  const handleUploadAsset = async (
    productId: string,
    field: 'imageUrl' | 'modelUrl',
    file: File | undefined,
  ) => {
    if (!file) return;
    try {
      const form = new FormData();
      form.append('file', file);
      const uploaded = await apiFetch<{ url: string }>('/admin/media/upload', {
        method: 'POST',
        body: form,
      });
      await apiFetch(`/admin/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: uploaded.url }),
      });
      setNotice(`Uploaded & linked ${field} asset`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  return (
    <div className="space-y-8">
      {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreateCategory}
          className="space-y-3 rounded-2xl border border-brand-line bg-brand-ivory p-5"
        >
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            Add Menu Category
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Category Name"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="slug-name"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-brand-espresso px-5 py-2 text-xs font-semibold text-brand-cream"
          >
            Create Category
          </button>
        </form>

        <form
          onSubmit={handleCreateProduct}
          className="space-y-3 rounded-2xl border border-brand-line bg-brand-ivory p-5"
        >
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">Add Product</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={prodCatId}
              onChange={(e) => setProdCatId(e.target.value)}
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              min="1"
              placeholder="Price (INR)"
              value={prodPriceRupees}
              onChange={(e) => setProdPriceRupees(e.target.value)}
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Product Name"
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="product-slug"
              value={prodSlug}
              onChange={(e) => setProdSlug(e.target.value)}
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs"
            />
            <input
              placeholder="Optional .glb model URL"
              value={prodModelUrl}
              onChange={(e) => setProdModelUrl(e.target.value)}
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs sm:col-span-2"
            />
            <textarea
              required
              rows={2}
              placeholder="Description"
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-xs sm:col-span-2"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-brand-espresso px-5 py-2 text-xs font-semibold text-brand-cream"
          >
            Create Product
          </button>
        </form>
      </div>

      {/* Product Inventory Table */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl font-semibold text-brand-espresso">
          Menu Products ({products.length})
        </h2>
        {products.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-line bg-brand-ivory p-4"
          >
            <div>
              <p className="font-medium text-brand-espresso">{p.name}</p>
              <p className="text-xs text-brand-umber">
                Slug: <code>{p.slug}</code> · Price: {formatMoneyMinor(p.basePriceMinor)} · 3D:{' '}
                {p.modelUrl ? 'Assigned' : 'Procedural fallback'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => toggleAvailability(p)}
                className={`rounded-full px-3.5 py-1.5 font-semibold ${
                  p.isAvailable
                    ? 'bg-brand-sage text-white'
                    : 'bg-brand-stone text-brand-umber'
                }`}
              >
                {p.isAvailable ? 'In Stock' : 'Sold Out'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const val = window.prompt(
                    `New price (INR) for ${p.name}:`,
                    String(p.basePriceMinor / 100),
                  );
                  if (val !== null) updatePrice(p, val);
                }}
                className="rounded-full border border-brand-line bg-white px-3 py-1.5 font-medium"
              >
                Edit Price
              </button>

              <label className="cursor-pointer rounded-full border border-brand-line bg-white px-3 py-1.5 font-medium">
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleUploadAsset(p.id, 'imageUrl', e.target.files?.[0])}
                />
              </label>

              <label className="cursor-pointer rounded-full border border-brand-line bg-white px-3 py-1.5 font-medium">
                Assign GLB
                <input
                  type="file"
                  accept=".glb,.gltf"
                  className="sr-only"
                  onChange={(e) => handleUploadAsset(p.id, 'modelUrl', e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
