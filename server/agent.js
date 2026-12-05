// Gemini agent loop (function calling) used by the web UI. Works with a Gemini API key
// (GEMINI_API_KEY) or Vertex AI on Google Cloud (GOOGLE_GENAI_USE_VERTEXAI=true + GOOGLE_CLOUD_PROJECT + GOOGLE_CLOUD_LOCATION).
import { GoogleGenAI } from '@google/genai';
import { runSteps, fileBug, SAFETY_NOTE } from './core.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const ai = process.env.GOOGLE_GENAI_USE_VERTEXAI === 'true'
  ? new GoogleGenAI({ vertexai: true, project: process.env.GOOGLE_CLOUD_PROJECT, location: process.env.GOOGLE_CLOUD_LOCATION || 'us-central1' })
  : new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM = `You are VoiceQA, a voice QA automation agent for engineers who speak English, Tamil or Tanglish (Tamil in English letters). Keep replies short and speakable (1-3 sentences, no markdown).
Safety rules:
- You only test the built-in demo shop. ${SAFETY_NOTE}
- Speech may be noisy. If the request is unclear, garbled or could mean two things, do NOT run anything: say back what you understood and ask the user to confirm or repeat.
- Demo shop: /login has #email, #otp, #submit; /shop shows "Welcome to Demo Shop"; API /api/products. Test email qa@example.com, valid OTP 123456.
- Build steps for run_test and always end with an assert_text for the expected outcome.
- After a run, say what passed or failed and at which step. If it FAILED, call propose_bug, then read the bug title and summary back to the user and ask "Shall I file this as a bug?". Never call file_bug in the same turn as propose_bug. Only call file_bug in a later turn after the user clearly says yes.`;

const decl = [
  { name: 'run_test', description: 'Run an ordered list of browser/API steps on the demo shop. Stops at first failure.',
    parameters: { type: 'OBJECT', properties: { title: { type: 'STRING' }, steps: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      action: { type: 'STRING', enum: ['navigate', 'fill', 'click', 'call_api', 'assert_text'] }, path: { type: 'STRING' }, selector: { type: 'STRING' }, value: { type: 'STRING' }, expected: { type: 'STRING' } }, required: ['action'] } } }, required: ['title', 'steps'] } },
  { name: 'propose_bug', description: 'Draft a bug from a failed run. Does not file anything. Returns text to read back to the user.',
    parameters: { type: 'OBJECT', properties: { title: { type: 'STRING' }, details: { type: 'STRING' } }, required: ['title', 'details'] } },
  { name: 'file_bug', description: 'File the proposed bug. Only after the user said yes to the read-back in a previous turn.',
    parameters: { type: 'OBJECT', properties: { user_confirmed: { type: 'BOOLEAN' } }, required: ['user_confirmed'] } },
];

const sessions = new Map();
const YES = /^\s*(y|yes|yeah|yep|ok|okay|sure|please do|file it|aama|sari|seri)\b/i;

export async function chat(sessionId, text) {
  const s = sessions.get(sessionId) || { contents: [], pending: null, proposedTurn: -1, turn: 0 };
  sessions.set(sessionId, s); s.turn++;
  s.contents.push({ role: 'user', parts: [{ text }] });
  let lastRun = null;
  for (let i = 0; i < 8; i++) {
    const res = await ai.models.generateContent({ model: MODEL, contents: s.contents, config: { systemInstruction: SYSTEM, tools: [{ functionDeclarations: decl }] } });
    const content = res.candidates[0].content; s.contents.push(content);
    const calls = content.parts.filter((p) => p.functionCall);
    if (!calls.length) return { reply: content.parts.map((p) => p.text || '').join('').trim(), run: lastRun };
    const out = [];
    for (const { functionCall: fc } of calls) {
      let result;
      if (fc.name === 'run_test') { lastRun = await runSteps(fc.args.steps || [], fc.args.title || 'Test'); result = lastRun; }
      else if (fc.name === 'propose_bug') {
        s.pending = { title: fc.args.title, details: fc.args.details }; s.proposedTurn = s.turn;
        result = { read_back: `Bug: ${fc.args.title}. ${String(fc.args.details).slice(0, 300)}`, note: 'Read this to the user and ask for a yes. Do not file yet.' };
      } else if (fc.name === 'file_bug') {
        // Server-side guardrail: needs a proposal from an EARLIER turn and a clear yes in the user's latest message.
        if (!s.pending || s.proposedTurn >= s.turn || !YES.test(text)) result = { error: 'Not filed: the user has not said yes to the spoken read-back.' };
        else { result = { message: await fileBug(s.pending.title, `${s.pending.details}\n\nUser confirmed after read-back.`) }; s.pending = null; }
      } else result = { error: 'unknown tool' };
      out.push({ functionResponse: { name: fc.name, response: result } });
    }
    s.contents.push({ role: 'user', parts: out });
  }
  return { reply: 'I got stuck. Please try again.', run: lastRun };
}
