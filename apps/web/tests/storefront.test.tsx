import React, { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { CartProvider, useCart } from '../src/modules/cart/CartContext';
import { SceneErrorBoundary } from '../src/modules/3d/SceneErrorBoundary';
import { CanvasFallback } from '../src/modules/3d/CanvasFallback';

function CartHarness() {
  const { items, addItem, updateQuantity, estimatedSubtotalMinor, itemCount } = useCart();
  return (
    <div>
      <button
        type="button"
        onClick={() =>
          addItem({
            productId: 'p1',
            slug: 'flat-white',
            name: 'Flat White',
            unitBaseMinor: 24000,
            selectedModifiers: [
              { id: 'm1', groupName: 'Size', name: 'Large', priceDeltaMinor: 5000 },
            ],
            quantity: 1,
          })
        }
      >
        Add Drink
      </button>
      <div data-testid="count">{itemCount}</div>
      <div data-testid="subtotal">{estimatedSubtotalMinor}</div>
      {items.map((item) => (
        <button
          key={item.lineKey}
          type="button"
          onClick={() => updateQuantity(item.lineKey, item.quantity + 1)}
        >
          Increment
        </button>
      ))}
    </div>
  );
}

function ThrowingScene(): React.ReactElement {
  throw new Error('WebGL context lost');
}

describe('Frontend Storefront & 3D Resilience', () => {
  it('Cart calculates customized item subtotal and updates quantities cleanly', () => {
    const { getByText, getByTestId } = render(
      <CartProvider>
        <CartHarness />
      </CartProvider>,
    );

    act(() => {
      getByText('Add Drink').click();
    });
    expect(getByTestId('count').textContent).toBe('1');
    expect(getByTestId('subtotal').textContent).toBe('29000');

    act(() => {
      getByText('Increment').click();
    });
    expect(getByTestId('count').textContent).toBe('2');
    expect(getByTestId('subtotal').textContent).toBe('58000');
  });

  it('Scenario 12: Missing/crashing 3D WebGL scene falls back cleanly without breaking UI', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { getByText } = render(
      <SceneErrorBoundary
        fallback={<CanvasFallback title="Fallback Espresso View" />}
      >
        <ThrowingScene />
      </SceneErrorBoundary>,
    );
    expect(getByText('Fallback Espresso View')).toBeTruthy();
    spy.mockRestore();
  });
});
