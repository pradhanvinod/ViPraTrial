'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { FulfilmentType } from '@pradhans-cafe/shared-types';

export interface CartModifierSelection {
  id: string;
  groupName: string;
  name: string;
  priceDeltaMinor: number;
}

export interface CartItem {
  lineKey: string;
  productId: string;
  slug: string;
  name: string;
  imageUrl?: string | null;
  unitBaseMinor: number;
  selectedModifiers: CartModifierSelection[];
  unitPriceMinor: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  fulfilmentType: FulfilmentType;
  setFulfilmentType: (mode: FulfilmentType) => void;
  couponCode: string;
  setCouponCode: (code: string) => void;
  addItem: (item: Omit<CartItem, 'lineKey' | 'unitPriceMinor'>) => void;
  updateQuantity: (lineKey: string, quantity: number) => void;
  removeItem: (lineKey: string) => void;
  clearCart: () => void;
  itemCount: number;
  estimatedSubtotalMinor: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'pradhans_cafe_cart_v1';

function buildLineKey(productId: string, modifiers: CartModifierSelection[]): string {
  const sortedIds = modifiers
    .map((m) => m.id)
    .sort()
    .join(',');
  return `${productId}::${sortedIds}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [fulfilmentType, setFulfilmentType] = useState<FulfilmentType>(FulfilmentType.PICKUP);
  const [couponCode, setCouponCode] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { items?: CartItem[]; fulfilmentType?: FulfilmentType };
        if (Array.isArray(parsed.items)) setItems(parsed.items);
        if (parsed.fulfilmentType) setFulfilmentType(parsed.fulfilmentType);
      }
    } catch {
      // Ignore corrupt storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, fulfilmentType }));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, fulfilmentType, hydrated]);

  const addItem = useCallback((incoming: Omit<CartItem, 'lineKey' | 'unitPriceMinor'>) => {
    const lineKey = buildLineKey(incoming.productId, incoming.selectedModifiers);
    const modDelta = incoming.selectedModifiers.reduce((acc, m) => acc + m.priceDeltaMinor, 0);
    const unitPriceMinor = incoming.unitBaseMinor + modDelta;

    setItems((prev) => {
      const existing = prev.find((i) => i.lineKey === lineKey);
      if (existing) {
        return prev.map((i) =>
          i.lineKey === lineKey
            ? { ...i, quantity: Math.min(20, i.quantity + incoming.quantity) }
            : i,
        );
      }
      return [...prev, { ...incoming, lineKey, unitPriceMinor }];
    });
    setIsDrawerOpen(true);
  }, []);

  const updateQuantity = useCallback((lineKey: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.lineKey !== lineKey));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.lineKey === lineKey ? { ...i, quantity: Math.min(20, quantity) } : i)),
    );
  }, []);

  const removeItem = useCallback((lineKey: string) => {
    setItems((prev) => prev.filter((i) => i.lineKey !== lineKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCouponCode('');
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((acc, i) => acc + i.quantity, 0);
    const estimatedSubtotalMinor = items.reduce(
      (acc, i) => acc + i.unitPriceMinor * i.quantity,
      0,
    );
    return {
      items,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      fulfilmentType,
      setFulfilmentType,
      couponCode,
      setCouponCode,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      itemCount,
      estimatedSubtotalMinor,
    };
  }, [items, isDrawerOpen, fulfilmentType, couponCode, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
