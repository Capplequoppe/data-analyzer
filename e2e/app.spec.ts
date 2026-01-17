import { test, expect } from '@playwright/test';

test.describe('Data Lens Application', () => {
  test('should display the application title', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Data Lens')).toBeVisible();
  });

  test('should display the description', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByText(/Browser-based data analysis tool powered by DuckDB/i)
    ).toBeVisible();
  });
});
