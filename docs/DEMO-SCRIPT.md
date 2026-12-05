# 90-second demo script

Setup before recording: `npm run app` running, terminal + browser side by side (HEADED=1), audio on, .env set, GITHUB_REPO pointing at a throwaway repo.

| Time | On screen | Voiceover |
|---|---|---|
| 0:00-0:10 | Title card, then terminal | "Test ideas start as conversations, often in Tanglish. Turning them into automation takes hours. VoiceQA does it from one spoken sentence." |
| 0:10-0:30 | Speak the instruction into the mic; transcript and Gemini's plan appear | "I say: login pannu, invalid OTP kudu, error message varudha nu check pannu. Gemini understands the Tanglish and plans the steps." |
| 0:30-0:55 | Browser opens, fills email, wrong OTP, clicks login; terminal prints each step | "Playwright runs it as a real browser test, step by step. The check for the error message fails." |
| 0:55-1:10 | Screenshot appears, voice summary plays | "VoiceQA reads back the result: login with invalid OTP shows no error message. Evidence captured." |
| 1:10-1:20 | Prompt "Shall I file this as a bug?"; say or type yes | "It asks before filing. Nothing is created without my yes." |
| 1:20-1:30 | GitHub Issue opens with repro steps | "Bug filed with steps and evidence. Built on Gemini, for QA engineers who think in their own language." |

Tips: do two dry runs first. Keep the terminal font large. If live voice input is flaky, use `--audio` with a pre-recorded clip and say so in the video.
