import { test, expect } from '@playwright/test';

test.describe('Background Editor', () => {
  test('applies plain CSS background', async ({ page }) => {
    await page.goto('/');

    // Open Start -> System Settings
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByRole('button', { name: 'System Settings' }).click();

    const win = page.getByText('Background Editor');
    await expect(win).toBeVisible();

    // Switch to plain CSS provider
    await page.getByLabel('Provider').selectOption('none');
    await page.getByRole('textbox', { name: 'CSS Background' }).fill('linear-gradient(90deg, #ff0000 0%, #000 100%)');
    await page.getByRole('button', { name: 'Apply', exact: true }).click();

    // Verify body background updated
    const bgImg = await page.evaluate(() => getComputedStyle(document.body).backgroundImage);
    expect(bgImg).toContain('linear-gradient(90deg');
  });

  test('applies vanta waves + pixelated', async ({ page }) => {
    await page.goto('/');

    // Open Start -> System Settings
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByRole('button', { name: 'System Settings' }).click();

    // Switch to vanta and enable pixelated
    await page.getByLabel('Provider').selectOption('vanta');
    await page.getByText('Pixelated').click();
    await page.getByRole('button', { name: 'Apply', exact: true }).click();

    // Verify a canvas was mounted for the background
    const hasCanvas = await page.evaluate(() => !!document.querySelector('#vanta-bg canvas'));
    expect(hasCanvas).toBeTruthy();

    // Also verify System settings actually updated
    const sys = await page.evaluate(() => (window as any).System.get());
    expect(sys.background.provider).toBe('vanta');
  });
});
