# Prototype form draft answers (tailor once the real fields are known)

**Project name:** VoiceQA

**One-line description:** Speak a test in English, Tamil or Tanglish; VoiceQA runs it as a real browser and API test with Gemini and Playwright, reports by voice, and files a bug only after you confirm.

**Prototype description (about 150 words):**
VoiceQA turns a spoken test scenario into an executed test. A QA engineer says, in English, Tamil or code-switched Tanglish, what to check. Gemini extracts the intent and plans the steps through function calling. Playwright tools drive a real browser and API calls on the app under test, assert each expected outcome and capture a screenshot on failure. The agent then reads a pass/fail summary aloud and asks for confirmation before filing a structured bug, with repro steps, as a GitHub Issue. The demo runs against a synthetic shop with a seeded login bug: a wrong OTP shows no error. VoiceQA catches it from one Tanglish sentence. It targets the gap where test intent lives in conversations, not code, and makes automation reachable for engineers who think in their own language.

**Problem statement:** PS 02, workflow automation.

**Google tech used:** Gemini API (function calling) via Google AI Studio, deployed on Google Cloud Run. Voice in and out use browser speech APIs.

**What is real in the prototype:** Gemini planning and tool calls, Playwright execution on a running app, voice summary, human-confirmed bug report generation (GitHub Issues API supported in code; the hosted demo has no GitHub token). Demo app and data are synthetic.

**Challenges:** Making Tanglish input reliable, keeping the agent from inventing steps, and keeping a human in the loop for filing bugs.

**What's next:** Point it at a real staging app via a selector map, connect live GitHub/Jira filing, richer API assertions, Jira support.

**Links to fill:** GitHub repo: https://github.com/githubvin/voiceqa-gemini | Live app: https://voiceqa-938833176278.us-central1.run.app | Demo video: <video URL> | Deck: submitted idea deck.

**LinkedIn post (draft, he posts it himself):** Built VoiceQA for #BuildwithGemini: say a test in Tanglish, Gemini plans it, Playwright runs it, and it asks before filing the bug. Thanks @Google Cloud @YourStory @Hack2skill. Repo and demo: <links>
