// @ts-check
import { test, expect } from '@playwright/test';

/**
 * Consumer (non–creator-tooling) smoke: register as a normal user (role user),
 * open Discover, and do not use Creator Studio routes.
 */

async function waitForSpaReady(page) {
  await page.waitForFunction(
    () => {
      const main = document.getElementById('main');
      return main && main.children.length > 0;
    },
    { timeout: 90_000 }
  );
}

async function dismissCookieBannerIfPresent(page) {
  const accept = page.getByRole('button', { name: /accept all/i });
  try {
    await accept.waitFor({ state: 'visible', timeout: 3000 });
    await accept.click();
  } catch {
    /* already consented or no banner */
  }
}

test.describe('consumer user flow', () => {
  test('register, role user, discover — not studio', async ({ page }) => {
    const id = Date.now();
    const email = `e2e_consumer_${id}@test.local`;
    const username = `e2euser${id}`;

    await page.goto('/register', { waitUntil: 'load', timeout: 90_000 });
    await waitForSpaReady(page);
    await dismissCookieBannerIfPresent(page);

    await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible({ timeout: 15_000 });

    await page.locator('#name').fill('E2E Consumer');
    await page.locator('#email').fill(email);
    await page.locator('#username').fill(username);
    await page.locator('#password').fill('testpass99');

    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/profile(\/|$|\?)/, { timeout: 45_000 });
    await waitForSpaReady(page);
    await expect(page).not.toHaveURL(/\/studio/);

    const role = await page.evaluate(() => {
      try {
        const raw = localStorage.getItem('kliq365-sync-storage');
        if (!raw) return null;
        return JSON.parse(raw)?.state?.user?.role ?? null;
      } catch {
        return null;
      }
    });
    expect(role).toBe('user');

    await page.goto('/discover', { waitUntil: 'load', timeout: 90_000 });
    await waitForSpaReady(page);
    await expect(page).toHaveURL(/\/discover/);
    await expect(page.getByRole('heading', { name: /^Discover$/i })).toBeVisible();

    await expect(page).not.toHaveURL(/\/studio/);
  });

  test('login page loads (sanity)', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load', timeout: 90_000 });
    await waitForSpaReady(page);
    await dismissCookieBannerIfPresent(page);
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible({ timeout: 15_000 });
  });
});
