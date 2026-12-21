/* Playwright + axe-core (A11): `npm run test:e2e`. Builds first, then serves
   _site/ with the local Vercel emulation (scripts/local-preview.cjs), which
   applies vercel.json headers including the CSP.

   Browsers are installed locally (`npx playwright install chromium`, later
   firefox and webkit) and never committed. Chromium only in Phase 1 step 1;
   Firefox and WebKit projects are added with the functional suites (plan §14.2).
   Specs: tests/e2e/framework/ (Claude), tests/e2e/tools/<slug>.spec.cjs (tool owner). */
'use strict';
const { defineConfig, devices } = require('@playwright/test');

const PORT = 4174;

module.exports = defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.cjs',
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `node scripts/local-preview.cjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/robots.txt`,
    reuseExistingServer: false,
    timeout: 30000
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
