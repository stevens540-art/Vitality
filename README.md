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

| Direction | How |
|-----------|-----|
| Out of Vitality | Apple Health page → Download `export.xml` |
| Into Vitality | iPhone Health → profile → Export All Health Data → unzip → upload `export.xml` |

Continuous two-way HealthKit sync needs a native iOS companion; the web app covers file-based sync today.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, localStorage.
