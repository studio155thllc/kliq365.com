// @ts-check
import { defineConfig, devices } from '@playwright/test';

/**
 * E2E tests for the Vite SPA. Starts `npm run dev` unless reuseExistingServer is set.
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  timeout: 120_000,
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:4173',
    trace: 'on-first-retry',
    viewport: { width: 1280, height: 720 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Preview serves the production bundle (reliable SPA load). Dev on :3000 often conflicts with a local Vite.
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
