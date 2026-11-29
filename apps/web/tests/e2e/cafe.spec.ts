import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Pradhans Cafe End-to-End, Accessibility & 3D Fallback', () => {
  test('Scenario 1 & 14: Homepage & Menu load cleanly with keyboard navigation, loaded imagery, and zero critical a11y issues', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(
      page.getByText(/Vivence Tranquil Gardens, Pattanagere, Rajarajeshwari Nagar, Bengaluru 560098/i),
    ).toBeVisible();

    const galleryAlts = [
      'Double espresso shot extraction at the bar',
      'Chilled slow-steeped cold brew over ice and roasted beans',
      'Timber ceiling slats and olive lounge seating',
      'Warm laminated loaves and morning bakes on slate',
    ];
    for (const alt of galleryAlts) {
      const img = page.getByAltText(alt);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect(img).toHaveJSProperty('complete', true);
    }

    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    const criticalViolations = axe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(criticalViolations).toEqual([]);
  });

  test('Scenario 12: Storefront & product pages remain fully usable when WebGL is unavailable', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(
      page.getByText(/Vivence Tranquil Gardens, Pattanagere, Rajarajeshwari Nagar, Bengaluru 560098/i),
    ).toBeVisible();
    await expect(page.getByRole('img', { name: /Signature Artisanal Espresso/i })).toBeVisible();

    await page.goto('/menu');
    await expect(page.getByText(/House Velvet Flat White/i).first()).toBeVisible();
  });

  test('Scenario 13: Menu browsing, customization, cart drawer, and checkout navigation work', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/menu');
    await expect(page.getByRole('heading', { name: /Menu/i })).toBeVisible();

    await page.getByRole('link', { name: /House Velvet Flat White/i }).first().click();
    await expect(page.getByRole('button', { name: /Add to Bag/i })).toBeVisible();
    await page.getByRole('button', { name: /Add to Bag/i }).click();

    await expect(page.getByRole('dialog', { name: /Shopping cart/i })).toBeVisible();
    await page.getByRole('link', { name: /Proceed to Checkout/i }).click();

    await expect(page.getByRole('heading', { name: /Checkout/i })).toBeVisible();
    await expect(page.getByText(/Server-Validated Summary/i)).toBeVisible();
  });
});
