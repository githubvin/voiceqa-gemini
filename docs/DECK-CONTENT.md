# Prototype deck content (map onto the official 12-slide template once we have it)

Slide order follows the Dec 1 filled deck: team, brief, opportunity, features, process flow, wireframe/mock, architecture, tech stack, Gemini usage, cost estimate, demo plan.

1. Team: Vinoth Kumar Sevagamurthy, individual entry. PS 02, Voice-Driven Agentic Workflow Automation. Project: VoiceQA.
2. Prototype brief: use docs/PROTOTYPE-BRIEF.txt (916 chars).
3. Opportunity: QA test intent lives in conversations, in Tanglish, not code. Scripting one test takes about 30 minutes; VoiceQA turns it into a 30-second instruction. Estimate: ~5 hours saved per engineer per sprint at 10 tests (REPLACE with the user's real numbers). Extends to ops workflows: same voice, act, confirm pattern for frontline teams.
4. Features: Tanglish/Tamil/English voice input; Gemini plans steps; real Playwright browser + API tests; screenshot evidence; spoken pass/fail summary; spoken read-back before any bug report is generated; GitHub Issue creation when a token is configured.
5. Process flow: speak -> Gemini understands and plans -> run_test on allow-listed demo app -> result read aloud -> if failed, bug drafted and read back -> user says yes -> bug report generated.
6. Screens: shots/ui.png (voice UI), shots/status.png (runner status with a failed run and evidence), shots/shop-login.png. Replace with Cloud Run screenshots after deploy.
7. Architecture: Browser UI (speech in/out) -> Cloud Run service -> Gemini API (function calling) -> Playwright runner (also exposed as MCP at /mcp) -> synthetic demo shop; GitHub Issues API. Gemini Enterprise Agent Designer can call the same MCP endpoint (upgrade path).
8. Tech stack: Gemini API (Google AI Studio) function calling, Gemini speech via browser speech APIs, Playwright, Node.js, Cloud Run, MCP, GitHub REST.
9. Gemini usage: intent extraction from code-switched speech, step planning, tool selection through function calling, exception handling, deciding when to ask the human. Be honest: Gemini on Google Cloud; Gemini Enterprise via MCP is the upgrade path unless access is confirmed.
10. Guardrails (addresses jury feedback): allow-listed demo target, absolute URLs refused; spoken read-back plus explicit yes enforced in server code; unclear or noisy speech is read back before anything runs; synthetic data only.
11. Cost estimate: Cloud Run usage for a demo is small and the Gemini API runs on the AI Studio free tier (verify real numbers before claiming figures).
12. Demo plan: 90-second flow from docs/DEMO-SCRIPT.md.
