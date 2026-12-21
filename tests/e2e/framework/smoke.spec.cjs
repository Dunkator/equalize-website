/* Phase 1 step 1: proves the e2e toolchain (server with vercel.json headers,
   browser, axe) before any framework page exists. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { axeViolations } = require('../helpers/axe.cjs');

const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'vercel.json'), 'utf8'));
const csp = vercel.headers.find(h => h.source === '/(.*)').headers.find(h => h.key === 'Content-Security-Policy').value;

test('local server applies the production CSP and the homepage loads', async ({ page }) => {
  const response = await page.goto('/');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-security-policy']).toBe(csp);
  await expect(page.locator('h1')).toHaveCount(1);
});

test('dev gallery and fixtures are absent from this (production-mode) build', async ({ request }) => {
  expect((await request.get('/dev/')).status()).toBe(404);
});

test('axe runner reports violations and passes clean markup', async ({ page }) => {
  await page.setContent('<!DOCTYPE html><html lang="en-GB"><head><title>Clean</title></head><body><main><h1>Clean</h1><img src="data:," alt="Empty"></main></body></html>');
  expect(await axeViolations(page)).toEqual([]);
  await page.setContent('<!DOCTYPE html><html lang="en-GB"><head><title>Bad</title></head><body><main><h1>Bad</h1><img src="data:,"></main></body></html>');
  expect((await axeViolations(page)).some(v => v.startsWith('image-alt'))).toBe(true);
});

test('dev e2e server: same CSP as production except upgrade-insecure-requests (plain-HTTP loopback)', async ({ request }) => {
  const { DEV } = require('../helpers/site.cjs');
  const { withoutUpgrade } = require('../../../scripts/local-preview.cjs');
  expect(csp.split(';').map(d => d.trim())).toContain('upgrade-insecure-requests');
  const devCsp = (await request.get(DEV + '/dev/')).headers()['content-security-policy'];
  expect(devCsp).toBe(withoutUpgrade(csp));
  expect(devCsp.split('; ').length).toBe(csp.split(';').map(d => d.trim()).filter(Boolean).length - 1);
});
