import { z } from 'zod';
import { chromium } from 'playwright';

const PORT = process.env.PORT || 8080;
const SELF = `http://127.0.0.1:${PORT}`; // the only app VoiceQA will ever test
export const SAFETY_NOTE = 'Guardrail: tests run only against the built-in synthetic demo shop. Absolute URLs and other hosts are refused, so production endpoints cannot be hit.';
export const lastRuns = [];                           // in-memory history for the status page
export const evidence = new Map();                    // screenshot id -> png buffer

export const stepSchema = z.object({
  action: z.enum(['navigate', 'fill', 'click', 'call_api', 'assert_text']),
  path: z.string().optional().describe('For navigate/call_api, e.g. /login or /api/products'),
  selector: z.string().optional().describe('CSS selector. Login page: #email, #otp, #submit'),
  value: z.string().optional().describe('For fill'),
  expected: z.string().optional().describe('For assert_text: text that must be visible'),
});

export async function runSteps(steps, title) {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const results = []; let shot = null; let failed = false;
  try {
    for (const [i, s] of steps.entries()) {
      let ok = true, detail = '';
      try {
        if ((s.path && !/^\/(?!\/)/.test(s.path))) throw new Error('Blocked by guardrail: only relative paths on the demo shop are allowed');
        if (s.action === 'navigate') { await page.goto(new URL(s.path || '/', SELF).toString()); detail = page.url(); }
        else if (s.action === 'fill') { await page.fill(s.selector, s.value ?? ''); detail = 'filled'; }
        else if (s.action === 'click') { await page.click(s.selector); await page.waitForLoadState('load'); detail = page.url(); }
        else if (s.action === 'call_api') { const r = await page.request.get(new URL(s.path, SELF).toString()); ok = r.ok(); detail = `status ${r.status()}`; }
        else if (s.action === 'assert_text') {
          const body = (await page.innerText('body')).toLowerCase();
          ok = body.includes(String(s.expected).toLowerCase()); detail = ok ? 'found' : `"${s.expected}" NOT visible on page`;
        }
      } catch (e) { ok = false; detail = String(e.message).split('\n')[0]; }
      results.push({ n: i + 1, step: s.action + (s.selector ? ` ${s.selector}` : s.path ? ` ${s.path}` : ''), ok, detail });
      if (!ok) { failed = true; break; }
    }
    if (failed) { const id = `ev-${Date.now()}`; evidence.set(id, await page.screenshot()); shot = `/evidence/${id}.png`; }
  } finally { await browser.close(); }
  const run = { at: new Date().toISOString(), title, status: failed ? 'FAILED' : 'PASSED', results, screenshot: shot };
  lastRuns.unshift(run); lastRuns.splice(20);
  return run;
}


export async function fileBug(title, details) {
  const { GITHUB_TOKEN, GITHUB_REPO } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_REPO) return `Bug recorded (GitHub not configured): ${title}`;
  const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/issues`, {
    method: 'POST', headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' },
    body: JSON.stringify({ title: `[VoiceQA] ${title}`, body: details, labels: ['bug'] }) });
  const j = await r.json();
  return r.ok ? `Bug filed: ${j.html_url}` : `GitHub error ${r.status}`;
}
