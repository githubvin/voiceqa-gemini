# VoiceQA

A voice-driven test automation agent that understands Tanglish. Speak a test scenario in English, Tamil or code-switched Tanglish. VoiceQA plans it with Gemini, runs it as a real browser and API test with Playwright, tells you the result by voice, and generates a bug report only after you confirm.

Built for the Build with Google Gemini hackathon (Hack2skill), Problem Statement 02: workflow automation. Repo: https://github.com/githubvin/voiceqa-gemini

> "Login pannu, invalid OTP kudu, error message varudha nu check pannu"

## How it works

1. You speak (or type) a test scenario.
2. Gemini extracts the test intent and plans steps using function calling.
3. Playwright tools run each step on the app under test: navigate, fill, click, call API, assert text, screenshot.
4. The agent checks each expected outcome. On a failure it captures a screenshot and stops.
5. It reads a pass/fail summary aloud (Gemini speech output).
6. If something failed, it asks "Shall I file this as a bug?" Only after you say yes does it generate the bug report with repro steps and evidence (filed as a GitHub Issue only if GITHUB_TOKEN and GITHUB_REPO are set; the hosted demo has no token).

```
voice/text -> Gemini (plan + function calls) -> Playwright tools -> demo app / APIs
                    ^                                  |
                    +------ results, retry once -------+
                                   |
                       voice summary -> human confirm -> bug report (GitHub Issue if a token is set)
```

## Gemini and Google Cloud usage

- Gemini model with function calling for planning and tool use (`agent/agent.js`).
- Gemini audio input for Tanglish speech, and Gemini speech output for the voice summary.
- Runs locally for the demo. The agent service is a plain Node process that can be containerised for Cloud Run.

## Demo app and seeded bug

`app/server.js` is a small synthetic shop with an email + OTP login. The valid OTP is `123456`. The seeded bug: a wrong OTP shows no error message. VoiceQA catches it. All data is fake. No real system is touched.

## Run it

Requirements: Node 20+, a Gemini API key.

```bash
npm install
npx playwright install chromium
cp .env.example .env      # add GEMINI_API_KEY
npm run app               # terminal 1, demo shop on :3000
npm run demo              # terminal 2, runs the Tanglish scenario
```

Other inputs:

```bash
node agent/agent.js --text "valid OTP kudutha shop page varudha nu check pannu"
node agent/agent.js --audio recording.wav     # spoken instruction
HEADED=1 npm run demo                         # watch the browser
NO_TTS=1 npm run demo                         # skip voice output
```

To file the bug as a GitHub Issue, set `GITHUB_TOKEN` and `GITHUB_REPO` in `.env`. Without them the bug report is printed.

## Scenarios

| Spoken | Expected |
|---|---|
| "Valid OTP kudutha shop page varudha nu check pannu" | Pass: shop page loads |
| "Login pannu, invalid OTP kudu, error message varudha nu check pannu" | Fail: no error shown (seeded bug), bug offered |
| "Products API work aagudha nu check pannu" | Pass: /api/products returns 200 |

## Limits

Prototype scope: one demo app, a handful of scenarios, one retry. Not a general test platform yet.

## License

MIT

## Gemini Enterprise + Cloud Run setup (runner)

`server/index.js` is the VoiceQA Runner: an MCP server at `/mcp` exposing `run_test` (Playwright steps with screenshot on failure) and `file_bug` (only with explicit user confirmation), plus the demo shop at `/login` and a status page at `/status`.

```bash
npm install && npx playwright install chromium
PORT=8080 node server/index.js            # local test
gcloud run deploy voiceqa-runner --source . --region asia-south1 --allow-unauthenticated \
  --memory 2Gi --set-env-vars RUNNER_TOKEN=<random>,GITHUB_REPO=<owner/repo>
```

In Gemini Enterprise, create an agent in Agent Designer and add the runner's `https://<cloud-run-url>/mcp` as an MCP tool. Agent instructions: see `docs/AGENT-INSTRUCTIONS.md`.

## Web UI on Cloud Run (primary deployable shape)

`GET /` is a voice UI: mic (Chrome speech recognition, English/Tanglish or Tamil) or typing. The server runs a Gemini function-calling agent (`server/agent.js`) that calls the same Playwright runner and reads results back aloud.

Auth for Gemini: the deployed demo uses a Google AI Studio API key (Gemini API, free tier, model `gemini-2.5-flash`):
- `GOOGLE_GENAI_USE_VERTEXAI=false GEMINI_API_KEY=<key>` (set it as a Cloud Run env var or secret, never commit it).
- Vertex AI is also supported by the code (`GOOGLE_GENAI_USE_VERTEXAI=true GOOGLE_CLOUD_PROJECT=<project> GOOGLE_CLOUD_LOCATION=us-central1`, uses the Cloud Run service account), but it was not used for the demo deployment.

Live demo: https://voiceqa-938833176278.us-central1.run.app (Cloud Run, us-central1). Bug filing in the hosted demo produces a drafted bug report after confirmation; it is not connected to a live GitHub token.

## Safety guardrails

- Tests run only on the built-in synthetic demo shop. Absolute URLs and other hosts are refused by the runner, so production endpoints cannot be hit.
- Bugs are never filed silently: the agent drafts the bug, reads title and summary back aloud, and asks. The server only files after a clear "yes/aama" in a later turn (checked in code, not just in the prompt).
- Noisy or unclear speech: the agent does not run anything. It says what it understood and asks to confirm or repeat.
