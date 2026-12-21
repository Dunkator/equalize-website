/* Playwright + axe-core (A11; plan §14.2): `npm run test:e2e`.
   scripts/build-e2e.cjs builds the production site (_site/) and a dev +
   Preview site (_site-dev/); both are served by the local Vercel emulation
   (scripts/local-preview.cjs), which applies the vercel.json headers including
   the CSP. Production specs use the default baseURL; framework specs use DEV.

   Browsers are installed locally (`npx playwright install chromium firefox
   webkit`) and never committed. Functional and axe suites run in all three;
   PDF and contrast suites are Chromium only (page.pdf(), the DevTools
   protocol); lab performance runs last in its own Chromium project, alone; Firefox and Safari print is a manual
   check each wave. Specs: tests/e2e/framework/ (Claude),
   tests/e2e/tools/<slug>.spec.cjs (tool owner). */
'use strict';
const { defineConfig, devices } = require('@playwright/test');

// CR-4 (Wave 1): EQUALIZE_E2E_PORT moves the pair (production, dev = +1), so two
// worktrees can run the suites on one machine at once. Default 4174/4175.
const PORT = Number(process.env.EQUALIZE_E2E_PORT) || 4174;
const LAB = '**/performance.spec.cjs';
const DEV_PORT = PORT + 1;
const server = (port, env = {}) => ({
  command: `node scripts/local-preview.cjs ${port}`,
  url: `http://127.0.0.1:${port}/robots.txt`,
  env,
  reuseExistingServer: false,
  timeout: 30000
});

module.exports = defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.cjs',
  fullyParallel: true,
  forbidOnly: true,
  retries: process.env.CI ? 1 : 0,
  // On CI, failures are also written as GitHub annotations (readable without signing in).
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, locale: 'en-GB', timezoneId: 'Europe/London' },
  // The dev server drops only upgrade-insecure-requests, which WebKit applies even
  // to plain-HTTP loopback (see scripts/local-preview.cjs); smoke.spec.cjs checks
  // that it is the only difference from production.
  webServer: [server(PORT), server(DEV_PORT, { EQUALIZE_SITE_ROOT: '_site-dev', EQUALIZE_E2E_PLAIN_HTTP: '1' })],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: LAB },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: LAB },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: LAB },
    // Lab timings run last, alone, so other workers cannot skew them.
    { name: 'lab', use: { ...devices['Desktop Chrome'] }, testMatch: LAB, fullyParallel: false, dependencies: ['chromium', 'firefox', 'webkit'] }
  ]
});
module.exports.DEV = `http://127.0.0.1:${DEV_PORT}`;
