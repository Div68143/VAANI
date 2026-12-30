# VAANI V2 • Team Mars

## Presentation copy
Install Node.js 24. Extract the full ZIP. On Windows run START-VAANI.bat. On macOS or Linux open a terminal in the extracted folder and run `node local-demo.mjs`. No npm install is needed for this demo. Keep the terminal open. If the browser opened early, refresh once.

- Open http://127.0.0.1:4188/resident and use 000000000000 and 123456. Never enter real identity information. No SMS is sent.
- Open http://127.0.0.1:4188/municipal in another tab. Local staff access is simulated on this machine only. Never expose the demo server publicly. The hosted portal retains staff authentication.
- Allow microphone access. Try Browser speech first. For on-device recognition choose Whisper and wait for Whisper ready. The map is bundled. Browser speech can need internet. A supported device voice helps with dynamic replies.
- Say “The whole street is dark” then “104 Area, Defence Colony” then “since last night”. Check the suggestion, confirm the place and then confirm filing separately. Try a correction before filing.
- In the municipal tab assign the suggested crew, start work, then finish. Verify the repair in the original resident tab. Demo tickets are scoped to the current resident tab, with a fresh identity after sign-out.
- Local data stays in demo.sqlite. It never syncs with the live site. Stop with Ctrl+C.

## Optional provider services
No secrets are included. Set SARVAM_API_KEY for turn-based transcription and speech, GEMINI_API_KEY for unclear messages and optional photo classification, GOOGLE_PLACES_API_KEY for extra search links. Set them as server environment secrets, then restart or redeploy. Use provider-side quotas and billing controls. The demo also caps cloud requests to 60 per session and 300 shared per UTC day. No real citizen data. Enable the relevant consent option in the resident portal. Photos go to Gemini only when the analysis button is pressed. Browser speech may use the browser vendor's online service. Without keys, use local classification, browser interim previews, on-device Whisper, built-in map index and manual Google Maps links.

## Boundaries
This is a prototype. No real work is dispatched. Repeated locations are historical counts, not forecasts. Demo overdue flags are evaluated in the open municipal dashboard. They do not contact supervisors. Crew assignment requires staff approval. Local speech isn't full duplex. Skip reply and listen interrupts playback. The full hosted source requires a Sites project, D1 migrations in drizzle, and VAANI_ADMIN in server configuration. Do not publish the local server.

## Checks
Run node tests/v2.mjs, node tests/location-turn.cjs and node tests/workflow.mjs. Provider tests use mocks. For the hosted framework see README.md.
