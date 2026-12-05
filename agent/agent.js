// VoiceQA agent: speech/text -> Gemini plan (function calling) -> Playwright -> voice summary -> confirm -> bug.
import 'dotenv/config';
import fs from 'node:fs';
import readline from 'node:readline/promises';
import { GoogleGenAI } from '@google/genai';
import { createToolbox } from './tools.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM = `You are VoiceQA, a QA automation agent. The user speaks test scenarios in English, Tamil or Tanglish (Tamil written in English letters).
Understand the intent, then execute it with the provided tools, step by step. Valid test data for the demo shop: email qa@example.com, valid OTP 123456.
Always assert the expected outcome with assert_text. If an assertion fails, take a screenshot as evidence, do not retry more than once, and stop.
Finish with a short plain-English summary: what passed, what failed, at which step. Never file bugs yourself; the human confirms.`;

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };

async function getInstruction() {
  const text = flag('--text');
  if (text) return [{ text }];
  const audio = flag('--audio'); // e.g. recording.wav
  if (audio) {
    const data = fs.readFileSync(audio).toString('base64');
    return [{ text: 'Spoken test instruction (may be Tanglish):' }, { inlineData: { mimeType: 'audio/wav', data } }];
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const t = await rl.question('Test instruction> '); rl.close();
  return [{ text: t }];
}

async function speak(text) {
  console.log(`\n[VoiceQA says] ${text}`);
  if (process.env.NO_TTS === '1') return;
  try {
    const r = await ai.models.generateContent({
      model: process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts',
      contents: [{ parts: [{ text }] }],
      config: { responseModalities: ['AUDIO'] },
    });
    const b64 = r.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (b64) { // raw 24kHz 16-bit mono PCM -> wav
      const pcm = Buffer.from(b64, 'base64'); const h = Buffer.alloc(44);
      h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16);
      h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28);
      h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
      fs.mkdirSync('artifacts', { recursive: true });
      fs.writeFileSync('artifacts/summary.wav', Buffer.concat([h, pcm]));
      console.log('(voice summary saved to artifacts/summary.wav, play it during the demo)');
    }
  } catch (e) { console.log('(TTS skipped:', e.message, ')'); }
}

async function fileIssue(title, body) {
  const { GITHUB_TOKEN, GITHUB_REPO } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_REPO) { console.log('(No GITHUB_TOKEN/GITHUB_REPO set; printing bug instead)\n', title, '\n', body); return; }
  const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/issues`, {
    method: 'POST', headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' },
    body: JSON.stringify({ title, body, labels: ['bug', 'voiceqa'] }),
  });
  const j = await r.json(); console.log(r.ok ? `Bug filed: ${j.html_url}` : `Issue failed: ${r.status} ${JSON.stringify(j)}`);
}

async function main() {
  const instruction = await getInstruction();
  const tb = await createToolbox(APP_URL);
  const contents = [{ role: 'user', parts: instruction }];
  let summary = '';
  try {
    for (let turn = 0; turn < 14; turn++) {
      const res = await ai.models.generateContent({
        model: MODEL, contents,
        config: { systemInstruction: SYSTEM, tools: [{ functionDeclarations: tb.declarations }] },
      });
      const cand = res.candidates[0].content; contents.push(cand);
      const calls = cand.parts.filter((p) => p.functionCall);
      if (!calls.length) { summary = cand.parts.map((p) => p.text || '').join('').trim(); break; }
      const out = [];
      for (const { functionCall: fc } of calls) {
        console.log(`> ${fc.name}(${JSON.stringify(fc.args)})`);
        let result;
        try { result = await tb.impl[fc.name](fc.args || {}); } catch (e) { result = { ok: false, detail: String(e.message).split('\n')[0] }; }
        console.log(`  ${result.ok ? 'ok' : 'FAIL'}: ${result.detail}`);
        out.push({ functionResponse: { name: fc.name, response: result } });
      }
      contents.push({ role: 'user', parts: out });
    }
  } finally { await tb.close(); }

  const failed = tb.log.filter((s) => !s.ok);
  await speak(summary || 'The run finished without a summary.');
  if (failed.length) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const ans = process.env.AUTO_CONFIRM ? process.env.AUTO_CONFIRM : await rl.question('\nShall I file this as a bug? (yes/no) '); rl.close();
    if (/^(y|yes|aama|ok)/i.test(ans)) {
      const steps = tb.log.map((s, i) => `${i + 1}. ${s.step} -> ${s.ok ? 'ok' : 'FAIL'} (${s.detail})`).join('\n');
      await fileIssue(`[VoiceQA] ${failed[0].step} failed`, `Found by VoiceQA.\n\nSteps:\n${steps}\n\nSummary: ${summary}`);
    } else console.log('Okay, not filing.');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
