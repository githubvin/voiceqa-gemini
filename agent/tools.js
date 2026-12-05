// Playwright-backed tools the Gemini agent can call. One browser per run.
import { chromium } from 'playwright';
import fs from 'node:fs';

export async function createToolbox(baseUrl) {
  const browser = await chromium.launch({ headless: process.env.HEADED !== '1' });
  const page = await browser.newPage();
  fs.mkdirSync('artifacts', { recursive: true });
  const log = [];
  const rec = (step, ok, detail) => { const e = { step, ok, detail }; log.push(e); return e; };

  const impl = {
    async navigate({ path = '/' }) {
      await page.goto(new URL(path, baseUrl).toString());
      return rec(`navigate ${path}`, true, page.url());
    },
    async fill({ selector, value }) {
      await page.fill(selector, value);
      return rec(`fill ${selector}`, true, 'ok');
    },
    async click({ selector }) {
      await page.click(selector);
      await page.waitForLoadState('load');
      return rec(`click ${selector}`, true, page.url());
    },
    async call_api({ path }) {
      const r = await page.request.get(new URL(path, baseUrl).toString());
      return rec(`GET ${path}`, r.ok(), `status ${r.status()}`);
    },
    async assert_text({ expected }) {
      const body = await page.innerText('body');
      const ok = body.toLowerCase().includes(String(expected).toLowerCase());
      return rec(`assert page shows "${expected}"`, ok, ok ? 'found' : 'NOT FOUND on page');
    },
    async screenshot({ name = 'evidence' }) {
      const p = `artifacts/${name}-${Date.now()}.png`;
      await page.screenshot({ path: p });
      return rec('screenshot', true, p);
    },
  };

  const declarations = [
    { name: 'navigate', description: 'Open a path on the app under test, e.g. /login', parameters: { type: 'OBJECT', properties: { path: { type: 'STRING' } }, required: ['path'] } },
    { name: 'fill', description: 'Type a value into an input by CSS selector. Login page inputs: #email, #otp', parameters: { type: 'OBJECT', properties: { selector: { type: 'STRING' }, value: { type: 'STRING' } }, required: ['selector', 'value'] } },
    { name: 'click', description: 'Click an element by CSS selector. Login button: #submit', parameters: { type: 'OBJECT', properties: { selector: { type: 'STRING' } }, required: ['selector'] } },
    { name: 'call_api', description: 'GET an API path, e.g. /api/products, and report status', parameters: { type: 'OBJECT', properties: { path: { type: 'STRING' } }, required: ['path'] } },
    { name: 'assert_text', description: 'Check that the current page visibly contains the expected text', parameters: { type: 'OBJECT', properties: { expected: { type: 'STRING' } }, required: ['expected'] } },
    { name: 'screenshot', description: 'Capture evidence of the current page', parameters: { type: 'OBJECT', properties: { name: { type: 'STRING' } } } },
  ];

  return { impl, declarations, log, page, close: () => browser.close() };
}
