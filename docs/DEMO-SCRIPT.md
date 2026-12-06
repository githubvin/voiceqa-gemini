# 90-second demo script

Setup before recording: open the hosted app (https://voiceqa-938833176278.us-central1.run.app) in Chrome, mic allowed, audio on. Screen-record the browser tab.

| Time | On screen | Voiceover |
|---|---|---|
| 0:00-0:10 | Title card, then the VoiceQA web page | "Test ideas start as conversations, often in Tanglish. Turning them into automation takes hours. VoiceQA does it from one spoken sentence." |
| 0:10-0:30 | Speak the instruction into the mic; transcript and Gemini's plan appear | "I say: login pannu, invalid OTP kudu, error message varudha nu check pannu. Gemini understands the Tanglish and plans the steps." |
| 0:30-0:55 | The chat shows the plan and each step: navigate /login, fill email, fill OTP, click login, assert error text | "Playwright runs it as a real browser test, step by step. The check for the error message fails." |
| 0:55-1:10 | Result card shows FAILED at the assert step; the voice summary plays (browser speech) | "VoiceQA reads back the result: login with invalid OTP shows no error message. Evidence captured." |
| 1:10-1:20 | Prompt "Shall I file this as a bug?"; say or type yes | "It asks before writing up the bug. Nothing is generated without my yes." |
| 1:20-1:30 | The agent replies with the drafted bug report (title and repro steps) | "Bug report generated after my confirmation, with repro steps. Built on Gemini, for QA engineers who think in their own language." |

Tips: do two dry runs first. If live voice input is flaky, type the sentence and say so in the video. Do not say a real GitHub issue was filed: the hosted demo has no GitHub token, it only generates the bug report after confirmation.
