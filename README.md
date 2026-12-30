![VAANI • Team Mars • Visakhapatnam](docs/vaani.svg)

# VAANI | Voice-first civic reporting

**What if reporting a broken streetlight took one short conversation?** VAANI turns a spoken or typed complaint into a mapped work order. Residents review the location, municipal staff assign the repair, and residents have the final say on whether the issue is fixed.

[**Open resident demo**](https://div68143.github.io/VAANI/) · [**Open municipal demo**](https://div68143.github.io/VAANI/municipal.html) · [Download ZIP](https://github.com/Div68143/VAANI/archive/refs/heads/main.zip) · [Run locally](START-HERE.md)

**AGENTRON 2026** · Team Mars · Vignan's Institute of Information Technology

## Take a 90-second tour

1. Open the resident demo. Enter **0000 0000 0000** and then **123456**. These are fictional inputs. No identity check or SMS takes place.
2. Tap the microphone or type **“The whole street is dark.”** When asked where, try **“104 Area, Defence Colony.”**
3. Check the suggested place. Try **“Actually, RK Beach”** to correct it. Approve the location, review the complaint and confirm submission separately.
4. Open the municipal demo in a second tab in the **same browser profile**. Assign a lighting crew, start work and mark the repair complete.
5. Return to **My complaints** in the original tab. Confirm the repair or reopen the ticket.

> **Public sandbox** Use fictional details only. GitHub Pages stores tickets in this browser. The simulated officer view can see all VAANI demo tickets in that browser. No city service is contacted. Keep the original tab open to retain your resident session.

## What VAANI understands

| A resident says | VAANI's next step |
| --- | --- |
| “RK Beach water pipe leakage” | Check the location and suggest Water Supply |
| “MVP Colony lo drainage overflow” | Identify a drainage issue and check the locality |
| “Kal raat se lights kaam nahi kar rahi hain” | Keep the issue while asking for the area |
| “Almost the entire street” | Retain the existing place and record the extent |
| “Check status” | Look up the resident's ticket |

The five issue categories are drainage, waste collection, streetlights, potholes and leaking pipes. VAANI supports English, Hindi, Telugu, Hinglish and Telugu-English speech. Choose a language manually if automatic detection misses a switch. Recognition quality depends on the device, browser and background noise.

## From voice to verified repair

```mermaid
flowchart LR
  A[Speech or text] --> B[Issue and location]
  B --> C{Resident review}
  C -->|Correct| B
  C -->|Confirm| D[Municipal queue]
  D --> E[Assign and repair]
  E --> F{Resident verifies}
  F -->|Still broken| D
  F -->|Fixed| G[Closed]
```

- **Speech** Browser recognition displays interim words. The bundled quantized Whisper Tiny model runs in a Web Worker with Transformers.js and ONNX Runtime Web. Its first load is roughly 65 MB. Browser speech may use an online service.
- **Location** Leaflet renders local map geometry with 9,522 indexed map records. Alias matching and phonetic suggestions help with local names. Unknown addresses can be kept without inventing coordinates.
- **Dispatch** The queue flags related reports, repeated locations and overdue reviews. Workload informs the suggested crew. Staff confirm assignments. Review targets are illustrative.

## Run the project

For the complete local workflow, install **Node.js 24**, extract the ZIP and run the following from the project folder. No package installation is needed for the local presentation server.

```sh
node local-demo.mjs
```

Open [Resident](http://127.0.0.1:4188/resident) and [Municipal](http://127.0.0.1:4188/municipal). Windows users can also open **START-VAANI.bat**. The local SQLite database is separate from browser demo data. Local officer access is simulated. Keep the server on loopback.

| Edition | Storage and access |
| --- | --- |
| GitHub Pages | Static HTML, CSS and JavaScript, browser-local demo |
| Local presentation | Node.js, SQLite and a simulated staff role |
| Server source | TypeScript routes, Worker API, D1 migrations and approved staff access. Requires platform configuration |

Optional Sarvam speech, Gemini classification and photo suggestions, and Google Places search require server-side keys. The public static demo never asks for keys. See [setup and limits](START-HERE.md).

## Code and verification

| Path | Purpose |
| --- | --- |
| [public/civic](public/civic) | Conversation state, local classifier, speech, map and both dashboards |
| [public/asr](public/asr) | Local speech worker, model parts and runtime |
| [lib](lib) · [app](app) · [drizzle](drizzle) | Ticket API, optional integrations, routes and schema |
| [tests](tests) | Location, voice, ticket and mock provider checks |

```sh
node tests/pages.mjs
node tests/location-turn.cjs
node tests/fast-turn.cjs
node tests/workflow.mjs
node tests/v2.mjs
```

To publish the static version, select **Settings → Pages → Deploy from a branch → main → / (root)**. The root entry point is [index.html](index.html).

## Credits

Built for AGENTRON by **Team Mars** — Kurma Iswarya, Maddugaru Sri Hasini, Nammi Karthika and Vechalapu Yogitha.

[OpenStreetMap contributors and data notes](public/civic/DATA.md) · [Leaflet](public/civic/lib/LICENSE.txt) · [Whisper](public/asr/whisper.LICENSE.txt) · [Transformers.js](public/asr/transformers.js.LICENSE.txt) · [ONNX Runtime](public/asr/onnxruntime.LICENSE.txt)
