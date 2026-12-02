# Vitality

Health tracker with camera food logging, AI portion/calorie estimates, daily trackers, and Apple Health import/export.

## Features

- **Food camera** — photograph a meal; AI estimates foods, portions, and macros
- **Trackers** — water, weight, steps/activity, sleep, vitals, daily goals
- **Apple Health** — export Health-compatible XML; import `export.xml` from Apple Health
- **Local persistence** — data stored in the browser (`localStorage`)

## Run locally

```bash
cd vitality
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Live AI food estimates

Set an OpenAI API key so `/api/analyze-food` can call vision:

```bash
export OPENAI_API_KEY=sk-...
npm run dev
```

Without a key, Vitality returns clearly labeled **sample estimates** so you can still demo the flow.

## Apple Health

| Path | How |
|------|-----|
| **Live HealthKit (iOS)** | Native companion in [`ios/`](./ios) — reads/writes Health, camera → `/api/analyze-food` |
| Export from web | Apple Health page → Download `export.xml` |
| Import to web | iPhone Health → Export All Health Data → unzip → upload `export.xml` |

### iOS companion quick start

```bash
# Terminal 1 — web API reachable on your LAN
npm run dev:lan

# Terminal 2 — on a Mac
brew install xcodegen
cd ios && xcodegen generate && open Vitality.xcodeproj
```

On the phone, set the API base URL to `http://<mac-lan-ip>:3000`. Details: [`ios/README.md`](./ios/README.md).

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, localStorage, SwiftUI + HealthKit companion.
