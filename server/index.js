// VoiceQA Runner: an MCP server (for a Gemini Enterprise agent) that runs Playwright tests,
// plus the synthetic demo shop and a small status page, all on one port (Cloud Run friendly).
import http from 'node:http';
import fs from 'node:fs';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { shopHandler } from '../app/server.js';
import { runSteps, stepSchema, lastRuns, evidence, fileBug } from './core.js';
import { chat } from './agent.js';
import { UI } from './ui.js';

const PORT = process.env.PORT || 8080;
const TOKEN = process.env.RUNNER_TOKEN || '';  // optional shared secret for /mcp (Bearer)
function buildMcp() {
  const mcp = new McpServer({ name: 'voiceqa-runner', version: '0.1.0' });
  mcp.tool('run_test',
    'Run a browser/API test on the demo shop. Pass ordered steps. Demo data: email qa@example.com, valid OTP 123456. Stops at the first failing step and captures a screenshot.',
    { title: z.string().describe('Short scenario name'), steps: z.array(stepSchema).min(1).max(20) },
    async ({ title, steps }) => ({ content: [{ type: 'text', text: JSON.stringify(await runSteps(steps, title), null, 2) }] }));
  mcp.tool('file_bug',
    'File a bug as a GitHub Issue. Before calling, you MUST read the bug title and summary back to the user aloud and get a clear yes. Pass the exact read-back text in read_back and set user_confirmed=true only after that yes.',
    { title: z.string(), details: z.string(), read_back: z.string().describe('Exact text read to the user'), user_confirmed: z.boolean() },
    async ({ title, details, read_back, user_confirmed }) => {
      if (!user_confirmed || !read_back) return { content: [{ type: 'text', text: 'Not filed: needs a spoken read-back and the user\'s yes.' }] };
      return { content: [{ type: 'text', text: await fileBug(title, `${details}\n\nRead back to user before filing: ${read_back}`) }] };
    });
  return mcp;
}

const readJson = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve(undefined); } }); });
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/mcp') {
    if (TOKEN && req.headers.authorization !== `Bearer ${TOKEN}`) { res.statusCode = 401; return res.end('unauthorized'); }
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('POST only'); }
    const mcp = buildMcp(); const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => { transport.close(); mcp.close(); });
    await mcp.connect(transport);
    return transport.handleRequest(req, res, await readJson(req));
  }
  if (url.startsWith('/evidence/')) {
    const png = evidence.get(url.slice(10).replace('.png', ''));
    if (!png) { res.statusCode = 404; return res.end(); } res.setHeader('content-type', 'image/png'); return res.end(png);
  }
  if (url === '/status') {
    res.setHeader('content-type', 'text/html');
    return res.end(`<!doctype html><meta charset=utf-8><title>VoiceQA Runner</title><body style="font-family:sans-serif;max-width:720px;margin:30px auto">
<h1>VoiceQA Runner</h1><p>MCP endpoint: <code>/mcp</code>. Demo app under test: <a href="/login">/login</a>. Voice UI: <a href="/">/</a>. Last runs:</p>
${lastRuns.map((r) => `<h3>${esc(r.title)}: ${r.status} <small>${r.at}</small></h3><ol>${r.results.map((x) => `<li>${x.ok ? 'ok' : 'FAIL'} ${esc(x.step)}: ${esc(x.detail)}</li>`).join('')}</ol>${r.screenshot ? `<img src="${r.screenshot}" width=420>` : ''}`).join('') || '<p>No runs yet.</p>'}</body>`);
  }
  if (url === '/' || url === '/voiceqa') { res.setHeader('content-type', 'text/html'); return res.end(UI); }
  if (url === '/api/chat' && req.method === 'POST') {
    const body = await readJson(req) || {};
    res.setHeader('content-type', 'application/json');
    try { return res.end(JSON.stringify(await chat(String(body.sessionId || 'x'), String(body.text || '').slice(0, 1000)))); }
    catch (e) { res.statusCode = 500; return res.end(JSON.stringify({ reply: 'Agent error: ' + String(e.message).slice(0, 200) })); }
  }
  if (url === '/healthz') return res.end('ok');
  return shopHandler(req, res);
}).listen(PORT, () => console.log(`VoiceQA Runner on :${PORT} (MCP /mcp, status /status, demo shop /login)`));
