// @ts-check
import { defineConfig, devices } from '@playwright/test';

// Phase 1 validated matrix: Chromium and Firefox only.
// (WebKit is not installed in this environment and is out of the Phase 1 matrix.)

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  // AUD-P2A-03: global 120 s per-test budget. The app loads CodeMirror,
  // js-yaml, marked and DOMPurify from CDNs, so the page-load event can
  // exceed the 30 s default under parallel CDN latency — a boot-budget
  // flake class, never an assertion failure (auditor runs B/C/E/F).
  // Test-only; no assertion is affected. The Phase 2 security spec keeps
  // its own test.setTimeout(120000) (QA-P2A-04), which now matches this.
  timeout: 120000,
  use: {
    trace: 'on-first-retry',
    acceptDownloads: true,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],
});
