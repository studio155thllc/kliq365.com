// @ts-check
import { test, expect } from '@playwright/test';

/** KLIQ-65: persistent mobile legal footer + bottom nav offset */

const LEGAL_LINK_LABELS = [
  'Privacy',
  'Consumer Health Privacy',
  'Terms',
  'Copyright',
  'Community',
  'Help',
  'Careers',
  'Advertising',
  'Ad Choices',
  'Cookies',
  'Appeals',
  'Accessibility',
  'More',
];

const MOBILE_VIEWPORT = { width: 390, height: 844 };

async function enterApp(page) {
  await page.addInitScript(() => {
    localStorage.setItem('kliq365-has-entered', 'true');
  });
}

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

test.describe('KLIQ-65 mobile legal footer', () => {
  test.use({ viewport: MOBILE_VIEWPORT });

  test.beforeEach(async ({ page }) => {
    await enterApp(page);
  });

  test('shows legal footer with all policy links on home', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load', timeout: 90_000 });
    await waitForSpaReady(page);
    await dismissCookieBannerIfPresent(page);

    const footer = page.getByRole('contentinfo', { name: 'Legal and policies' });
    await expect(footer).toBeVisible({ timeout: 15_000 });

    for (const label of LEGAL_LINK_LABELS) {
      await expect(footer.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
  });

  test('footer visible on discover, profile, groups; hidden on reels', async ({ page }) => {
    const footer = page.getByRole('contentinfo', { name: 'Legal and policies' });

    for (const path of ['/', '/discover', '/profile', '/groups']) {
      await page.goto(path, { waitUntil: 'load', timeout: 90_000 });
      await waitForSpaReady(page);
      await expect(footer).toBeVisible({ timeout: 15_000 });
    }

    await page.goto('/reels', { waitUntil: 'load', timeout: 90_000 });
    await waitForSpaReady(page);
    await expect(footer).toHaveCount(0);
  });

  test('bottom nav sits above legal footer without overlap', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load', timeout: 90_000 });
    await waitForSpaReady(page);
    await dismissCookieBannerIfPresent(page);

    const footer = page.getByRole('contentinfo', { name: 'Legal and policies' });
    await expect(footer).toBeVisible({ timeout: 15_000 });

    const homeNav = page.getByRole('link', { name: 'Home', exact: true });
    await expect(homeNav).toBeVisible();

    const layout = await page.evaluate(() => {
      const footerEl = document.querySelector('footer[aria-label="Legal and policies"]');
      const homeLink = document.querySelector('a[aria-label="Home"]');
      if (!footerEl || !homeLink) return null;
      const footerRect = footerEl.getBoundingClientRect();
      const navRect = homeLink.closest('div.absolute')?.getBoundingClientRect();
      if (!navRect) return null;
      return {
        footerTop: footerRect.top,
        navBottom: navRect.bottom,
        gap: footerRect.top - navRect.bottom,
      };
    });

    expect(layout).not.toBeNull();
    expect(layout.gap).toBeGreaterThanOrEqual(0);
  });

  test('privacy link in footer navigates to privacy page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load', timeout: 90_000 });
    await waitForSpaReady(page);
    await dismissCookieBannerIfPresent(page);

    const footer = page.getByRole('contentinfo', { name: 'Legal and policies' });
    await footer.getByRole('link', { name: 'Privacy', exact: true }).click();

    await page.waitForURL(/\/privacy/, { timeout: 15_000 });
    await expect(page).toHaveURL(/\/privacy/);
  });
});
