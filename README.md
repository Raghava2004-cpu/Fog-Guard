# FogGuard | Four minutes to spare?

Winter Hacks 2026 · Fog Mode · A two-leg connection simulator for a traveller going home through winter fog.

**Download FogGuard.html and open it in a current desktop Chrome or Edge browser.** No Java, account, API key, server or package installation is required. The React app and AWS Cedar WebAssembly engine are embedded. If your file preview blocks scripts, download the file before opening it. To host a static copy, serve FogGuard.html as index.html.

## A 60-second walkthrough

1. Press Reset. A student changes trains in Delhi. From 18:10 to 19:00 there are 50 minutes. A reported delay of 32 minutes and a 14-minute walk leave four minutes.
2. Under the sample fog assumptions, 6,612 of 10,000 trials miss the original departure. The first whole minute meeting the 85% catch target is 19:15. The 19:35 Intercity meets the target. Select Lowest cost to compare the 20:25 Night Mail.
3. Press Signal lost. The report becomes 45 minutes old. The middle 80% of ready times spreads from 27 to 72 minutes. Even though the estimated miss fraction for the original connection falls, every recommendation is withheld. Inspect Decision log to see the policy and inputs.
4. Choose Dense fog and Earliest. Switch to Logistics. The 19:35 truck can carry only 120 of 180 parcels. Try 120 parcels to see the capacity decision flip. The model assumes an indivisible batch.
5. Return to Passenger. Try Clear or Edit journey. Use the briefing in English or Hindi. Speech depends on browser voice support.

## How the estimate works

The planner runs on the device with a fixed seed for reproducibility. One set of 10,000 trials is shared across all departures. The first leg's arrival and the second leg's departure use local IST. If the departure clock is earlier it is interpreted as next day. Alternatives are offsets in minutes after that departure. Edit sample options when changing the route.

For each trial, let f = max(0, 1 − visibility in metres / 1500). Draw two independent standard normal samples Z and W.

- Delay = max(0, entered delay + 10f + (3 + 6f + 0.45 × report age) × Z).
- Transfer = max(1, entered transfer + max(1, 0.15 × entered transfer) × W).
- Ready time = scheduled arrival + delay + transfer. A miss occurs strictly after departure.
- Sort ready times, take the 8,500th, then round up to the next whole minute for the 85% target. The histogram groups tails into end bins and colors by bin midpoint. Exact counts use individual trials.

This is a sensitivity experiment. Parameters are heuristic, services and fares are illustrative, and a simulated zero means no misses in this sample. The model has no historical validation, seat inventory, live rail data, GPS or booking integration. It holds onward departures fixed. Report age is an input, not a running timer. Verify actual services independently.

## AWS open source

The event lists [Cedar](https://www.wemakedevs.org/aws/winter) among accepted tools. The actual [Cedar SDK](https://github.com/cedar-policy/cedar) executes the policy in engine.ts, via @cedar-policy/cedar-wasm in the browser. Each candidate requires an allow decision for the recommend action. Reports over 20 minutes, more than 1,500 misses, or negative spare capacity prevent a recommendation. The interface ranks only permitted candidates. This is a client-side decision aid, not a security boundary. No AWS cloud account or deployment is involved.

## Optional weather and privacy

The offline inputs drive the demo. For select Indian cities, Use visibility fetches current modelled visibility at approximate city coordinates from [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Rounded to 50 m and capped at 5 km. Current visibility is a scenario input, not a forecast for the transfer time. On failure the previous value stays. Browser network restrictions may block requests. Journey settings use local storage when available. A saved visibility becomes a manual scenario value on reload. No analytics or backend. Speech synthesis uses the browser's selected voice, which may be remote.

## Rebuild and test

Use Node.js 24 with npm. Run from this folder.

    npm ci
    npm test
    npm run build

The included HTML is prebuilt. check.mjs exercises the simulation, fixed seed, time rollover, report uncertainty, and Cedar age, miss and capacity boundaries using the Node.js binding. build.mjs embeds the browser WASM module, scripts, styles and attribution in one HTML file.

## Credits

The [Winter Hacks brief](https://www.wemakedevs.org/aws/winter) inspired the Fog Mode scenario. See NOTICE.txt for packaged components. OpenAI ChatGPT/Codex provided substantial assistance with the concept, implementation, tests, documentation and demo. The video uses actual browser captures, added captions and synthetic narration generated with Piper (en_US-lessac-medium), assembled with FFmpeg. No affiliation with Indian Railways or Amazon is implied.
